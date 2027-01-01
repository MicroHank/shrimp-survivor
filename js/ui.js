// UI controller connecting menus, HUD, keybind settings, modals, and EndingScenePlayer
import {
  ACCESSORIES,
  CHEF_TOOLS,
  DEFAULT_KEYBINDS,
  ENDINGS,
  KEYBIND_LABELS,
  META_UPGRADES,
  ROGUELIKE_UPGRADES,
  SHRIMPS,
  STAGES,
  WASD_PRESET,
  computePlayerStats,
  formatKeyCode,
  getAccessoryById,
  getMetaUpgradeCost,
  getShrimpById,
} from './data.js';
import {
  getSave,
  getTotalMetaLevels,
  persistSave,
  resetAllSave,
  spendCoins,
} from './storage.js';
import { sound } from './audio.js';
import { EndingScenePlayer } from './endings.js';

const $ = (id) => document.getElementById(id);

function formatClock(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export class GameUI {
  constructor(game, net = null) {
    this.game = game;
    this.net = net;
    this.endingPlayer = new EndingScenePlayer($('ending-canvas'));
    this.listeningKeyId = null;

    // Ensure player has a fun default nickname for P2P rooms
    const save = getSave();
    if (!save.playerName) {
      save.playerName = `夜市蝦王${10 + Math.floor(Math.random() * 89)}`;
      persistSave();
    }
    $('mp-nickname-input').value = save.playerName;

    this.applySavedAudio();
    this.renderChefToolbar();
    this.bindEvents();
    this.refreshMenu();
    this.syncKeybindBadges();
    this.applyDpadVisibility();

    // Auto-open multiplayer lobby when joining via ?room=XXXX invite link
    const params = new URLSearchParams(window.location.search);
    const inviteRoom = params.get('room');
    if (inviteRoom && /^[A-Za-z0-9]{4}$/.test(inviteRoom.trim())) {
      $('mp-code-input').value = inviteRoom.trim().toUpperCase();
      this.openModal('mp-lobby-modal');
      this.setMpStatus(`已自動填入邀請房號 ${inviteRoom.trim().toUpperCase()}，點擊「加入房間」即可連線！`);
    }
  }

  applySavedAudio() {
    const s = getSave().settings;
    sound.configure({
      soundEnabled: s.soundEnabled,
      volume: s.volume,
      bgmEnabled: s.bgmEnabled,
      bgmVolume: s.bgmVolume,
    });
    $('setting-bgm-toggle').checked = s.bgmEnabled;
    $('setting-bgm-volume').value = Math.round(s.bgmVolume * 100);
    $('setting-sound-toggle').checked = s.soundEnabled;
    $('setting-volume').value = Math.round(s.volume * 100);
    const anyOn = s.soundEnabled || s.bgmEnabled;
    const icon = anyOn ? '🔊' : '🔇';
    $('menu-sound-btn').textContent = icon;
    $('hud-sound-btn').textContent = icon;
  }

  applyDpadVisibility() {
    if (
      this.game &&
      this.game.mode !== 'menu' &&
      (this.game.runMode === 'chef' ||
        ((this.game.runMode === 'mp_host' || this.game.runMode === 'mp_client') &&
          this.game.mpMyRole === 'chef'))
    ) {
      $('virtual-dpad').classList.add('hidden');
      return;
    }
    const isTouch =
      'ontouchstart' in window ||
      navigator.maxTouchPoints > 0 ||
      (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    const isNarrow = window.innerWidth <= 900;
    const show = getSave().settings.showDpad || isTouch || isNarrow;
    $('setting-dpad-toggle').checked = getSave().settings.showDpad;
    $('virtual-dpad').classList.toggle('hidden', !show);
  }

  renderChefToolbar() {
    const bar = $('chef-toolbar');
    if (!bar) return;
    bar.innerHTML = '';
    CHEF_TOOLS.forEach((tool) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chef-tool-btn';
      btn.dataset.toolId = tool.id;
      btn.title = `${tool.name}：${tool.desc}`;
      btn.innerHTML = `
        <span class="chef-tool-key">${tool.key}</span>
        <span class="chef-tool-icon">${tool.icon}</span>
        <span class="chef-tool-name">${tool.name}</span>
        <span class="chef-tool-cost">🔥 ${tool.cost}</span>
        <span class="chef-tool-cd hidden"></span>
      `;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        e.stopPropagation();
        sound.unlock();
        sound.playClick();
        this.game.selectChefTool(tool.id);
      });
      bar.appendChild(btn);
    });
  }

  bindEvents() {
    // iOS Chrome/Safari (WKWebView) audio unlock: re-attempt whenever audio is not yet running
    const ensureAudioUnlocked = () => {
      if (!sound.isRunning()) sound.unlock();
    };
    window.addEventListener('touchstart', ensureAudioUnlocked, { passive: true });
    window.addEventListener('touchend', ensureAudioUnlocked, { passive: true });
    window.addEventListener('click', ensureAudioUnlocked, { passive: true });
    window.addEventListener('keydown', ensureAudioUnlocked, { passive: true });

    // Start game
    $('start-game-btn').addEventListener('click', () => {
      sound.unlock();
      sound.playClick();
      this.startStage(getSave().selectedStage, getSave().gameMode || 'campaign');
    });

    // Triple Mode Switcher (Campaign vs AI Battle Royale vs Chef Mode)
    const setMode = (mode) => {
      const save = getSave();
      save.gameMode = mode;
      persistSave();
      sound.playClick();
      this.refreshMenu();
    };
    $('mode-campaign-btn').addEventListener('click', () => setMode('campaign'));
    $('mode-battle-btn').addEventListener('click', () => setMode('battle'));
    $('mode-chef-btn').addEventListener('click', () => setMode('chef'));

    // Quick-open shrimp selector when clicking the selected shrimp pill (non-chef modes)
    $('selected-shrimp-pill').addEventListener('click', () => {
      if ((getSave().gameMode || 'campaign') === 'chef') return;
      sound.playClick();
      this.openModal('shrimp-modal');
    });

    // Chef Mode direct 3D canvas aiming & throwing (single-player chef + P2P multiplayer chef)
    const isChefInteractive = () =>
      this.game.mode === 'playing' &&
      (this.game.runMode === 'chef' ||
        ((this.game.runMode === 'mp_host' || this.game.runMode === 'mp_client') &&
          this.game.mpMyRole === 'chef'));
    const canvas = $('game-canvas');
    canvas.addEventListener('pointermove', (e) => {
      if (isChefInteractive()) {
        this.game.handleChefPointerMove(e.clientX, e.clientY);
      }
    });
    canvas.addEventListener('pointerdown', (e) => {
      if (isChefInteractive()) {
        e.preventDefault();
        sound.unlock();
        this.game.handleChefPointerDown(e.clientX, e.clientY);
      }
    });

    // P2P Multiplayer Lobby Controls
    const getMpProfile = () => {
      const save = getSave();
      const nick = $('mp-nickname-input').value.trim().slice(0, 10) || save.playerName || '無名蝦';
      save.playerName = nick;
      persistSave();
      return {
        name: nick,
        speciesId: save.selectedShrimp,
        accessoryId: save.selectedAccessory || 'none',
      };
    };

    $('open-mp-btn').addEventListener('click', () => {
      sound.unlock();
      sound.playClick();
      this.openModal('mp-lobby-modal');
    });
    $('mp-nickname-input').addEventListener('change', () => {
      const prof = getMpProfile();
      if (this.net && this.net.isInRoom()) this.net.updateMyProfile(prof);
    });
    $('mp-create-btn').addEventListener('click', () => {
      if (!this.net) return;
      sound.unlock();
      sound.playClick();
      this.net.createRoom({ ...getMpProfile(), role: 'shrimp' }, getSave().selectedStage);
    });
    $('mp-join-btn').addEventListener('click', () => {
      if (!this.net) return;
      sound.unlock();
      sound.playClick();
      this.net.joinRoom($('mp-code-input').value, { ...getMpProfile(), role: 'shrimp' });
    });
    $('mp-code-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') $('mp-join-btn').click();
    });
    $('mp-copy-link-btn').addEventListener('click', () => {
      if (!this.net || !this.net.roomCode) return;
      const url = `${window.location.origin}${window.location.pathname}?room=${this.net.roomCode}`;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(
          () => this.setMpStatus(`📋 已複製邀請連結！傳給朋友就能直接進房 ${this.net.roomCode}`),
          () => this.setMpStatus(`請手動複製房號：${this.net.roomCode}`)
        );
      } else {
        this.setMpStatus(`請手動複製連結：${url}`);
      }
      sound.playClick();
    });
    $('mp-role-shrimp-btn').addEventListener('click', () => {
      if (!this.net) return;
      sound.playClick();
      this.net.setMyRole('shrimp');
    });
    $('mp-role-chef-btn').addEventListener('click', () => {
      if (!this.net) return;
      sound.playClick();
      this.net.setMyRole('chef');
    });
    $('mp-stage-prev-btn').addEventListener('click', () => {
      if (!this.net || !this.net.isHost()) return;
      const idx = (this.net.stageIdx - 1 + STAGES.length) % STAGES.length;
      sound.playClick();
      this.net.setStageIdx(idx);
    });
    $('mp-stage-next-btn').addEventListener('click', () => {
      if (!this.net || !this.net.isHost()) return;
      const idx = (this.net.stageIdx + 1) % STAGES.length;
      sound.playClick();
      this.net.setStageIdx(idx);
    });
    $('mp-start-btn').addEventListener('click', () => {
      if (!this.net || !this.net.isHost()) return;
      sound.unlock();
      sound.playClick();
      this.net.startMatch(75);
    });
    $('mp-leave-btn').addEventListener('click', () => {
      if (!this.net) return;
      sound.playClick();
      this.net.leaveRoom();
      this.setMpStatus('已離開房間。');
    });
    $('victory-mp-lobby-btn').addEventListener('click', () => {
      this.closeModal('victory-modal');
      if (this.net && this.net.isHost()) {
        this.net.returnAllToLobby();
      } else {
        this.returnToMpLobby();
      }
    });

    // Stage quick prev/next switcher on Main Menu
    $('stage-prev-btn').addEventListener('click', () => {
      const save = getSave();
      const idx = (save.selectedStage - 1 + STAGES.length) % STAGES.length;
      save.selectedStage = idx;
      persistSave();
      sound.playClick();
      this.game.setPreview(save.selectedShrimp, idx);
      this.refreshMenu();
    });
    $('stage-next-btn').addEventListener('click', () => {
      const save = getSave();
      const idx = (save.selectedStage + 1) % STAGES.length;
      save.selectedStage = idx;
      persistSave();
      sound.playClick();
      this.game.setPreview(save.selectedShrimp, idx);
      this.refreshMenu();
    });

    // Quick master mute toggle buttons (toggles both BGM & SFX together)
    const toggleSound = () => {
      sound.unlock();
      const s = getSave().settings;
      const next = !(s.soundEnabled || s.bgmEnabled);
      s.soundEnabled = next;
      s.bgmEnabled = next;
      persistSave();
      this.applySavedAudio();
      if (next) sound.playClick();
    };
    $('menu-sound-btn').addEventListener('click', toggleSound);
    $('hud-sound-btn').addEventListener('click', toggleSound);

    // Menu modal openers
    $('menu-settings-btn').addEventListener('click', () => {
      sound.playClick();
      this.openModal('settings-modal');
    });
    document.querySelectorAll('[data-open-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.openModal(btn.dataset.openModal);
      });
    });
    document.querySelectorAll('[data-close-modal]').forEach((btn) => {
      btn.addEventListener('click', () => {
        sound.playClick();
        this.closeModal(btn.dataset.closeModal);
      });
    });

    // Pause controls
    $('hud-pause-btn').addEventListener('click', () => this.togglePause());
    $('resume-btn').addEventListener('click', () => this.togglePause());
    $('pause-settings-btn').addEventListener('click', () => {
      sound.playClick();
      this.openModal('settings-modal');
    });
    $('pause-restart-btn').addEventListener('click', () => {
      sound.playClick();
      this.closeModal('pause-modal');
      this.startStage(this.game.stageIdx, this.game.runMode);
    });
    $('pause-menu-btn').addEventListener('click', () => {
      sound.playClick();
      this.closeModal('pause-modal');
      this.showMenu();
    });

    // Bottom-right Active Skill & Call Allies buttons
    $('skill-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sound.unlock();
      this.game.triggerSkill();
    });
    $('ally-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      sound.unlock();
      this.game.triggerAllyCall();
    });

    // Capture wiggle buttons
    $('wiggle-left-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.flashWiggleBtn('wiggle-left-btn');
      this.game.handleWiggle('left');
    });
    $('wiggle-right-btn').addEventListener('pointerdown', (e) => {
      e.preventDefault();
      this.flashWiggleBtn('wiggle-right-btn');
      this.game.handleWiggle('right');
    });

    // Re-evaluate D-pad visibility when rotating phone or resizing viewport
    window.addEventListener('resize', () => this.applyDpadVisibility());

    // Prevent mobile long-press context menus on touch controls
    const actionBtns = $('action-buttons');
    const dpad = $('virtual-dpad');
    dpad.addEventListener('contextmenu', (e) => e.preventDefault());
    actionBtns.addEventListener('contextmenu', (e) => e.preventDefault());

    // Bottom-Left Virtual D-Pad with pointer-captured continuous 8-way touch/slide tracking
    const dpadBtns = {
      up: dpad.querySelector('[data-dir="up"]'),
      down: dpad.querySelector('[data-dir="down"]'),
      left: dpad.querySelector('[data-dir="left"]'),
      right: dpad.querySelector('[data-dir="right"]'),
    };
    const dirs = ['up', 'down', 'left', 'right'];
    let activeDpadPointerId = null;
    let lastCaptureHoriz = null;

    const clearDpad = () => {
      dirs.forEach((dir) => {
        this.game.setTouchDir(dir, false);
        if (dpadBtns[dir]) dpadBtns[dir].classList.remove('active');
      });
      lastCaptureHoriz = null;
    };

    const updateDpadFromPoint = (clientX, clientY) => {
      const rect = dpad.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      const dx = clientX - cx;
      const dy = clientY - cy;
      const radius = Math.min(rect.width, rect.height) * 0.5;
      const deadzone = radius * 0.18;
      const dist = Math.hypot(dx, dy);

      const active = { up: false, down: false, left: false, right: false };
      if (dist > deadzone) {
        const nx = dx / dist;
        const ny = dy / dist;
        if (nx < -0.36) active.left = true;
        if (nx > 0.36) active.right = true;
        if (ny < -0.36) active.up = true;
        if (ny > 0.36) active.down = true;
      }

      dirs.forEach((dir) => {
        this.game.setTouchDir(dir, active[dir]);
        if (dpadBtns[dir]) dpadBtns[dir].classList.toggle('active', active[dir]);
      });

      // Allow mobile players to wiggle free directly using the bottom-left D-pad when caught
      const isChefHotkeys =
        this.game.mode === 'playing' &&
        (this.game.runMode === 'chef' ||
          ((this.game.runMode === 'mp_host' || this.game.runMode === 'mp_client') &&
            this.game.mpMyRole === 'chef'));
      if (isChefHotkeys) {
        if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code)) {
          const idx = Number(e.code.replace('Digit', '')) - 1;
          if (CHEF_TOOLS[idx]) {
            sound.playClick();
            this.game.selectChefTool(CHEF_TOOLS[idx].id);
          }
          return;
        }
      }

      if (this.game.mode === 'captured') {
        const horiz = active.left && !active.right ? 'left' : active.right && !active.left ? 'right' : null;
        if (horiz && horiz !== lastCaptureHoriz) {
          lastCaptureHoriz = horiz;
          this.flashWiggleBtn(horiz === 'left' ? 'wiggle-left-btn' : 'wiggle-right-btn');
          this.game.handleWiggle(horiz);
        } else if (!horiz) {
          lastCaptureHoriz = null;
        }
      }
    };

    dpad.addEventListener('pointerdown', (e) => {
      if (activeDpadPointerId !== null) return;
      e.preventDefault();
      sound.unlock();
      activeDpadPointerId = e.pointerId;
      try {
        dpad.setPointerCapture(e.pointerId);
      } catch {
        // Ignore browsers that disallow pointer capture on synthetic events
      }
      updateDpadFromPoint(e.clientX, e.clientY);
    });

    dpad.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activeDpadPointerId) return;
      e.preventDefault();
      updateDpadFromPoint(e.clientX, e.clientY);
    });

    const releaseDpad = (e) => {
      if (e.pointerId !== activeDpadPointerId) return;
      activeDpadPointerId = null;
      clearDpad();
    };
    dpad.addEventListener('pointerup', releaseDpad);
    dpad.addEventListener('pointercancel', releaseDpad);
    dpad.addEventListener('lostpointercapture', releaseDpad);

    // Settings controls
    $('preset-arrows-btn').addEventListener('click', () => {
      getSave().settings.keybinds = { ...DEFAULT_KEYBINDS };
      persistSave();
      this.renderKeybinds();
      this.syncKeybindBadges();
      sound.playClick();
    });
    $('preset-wasd-btn').addEventListener('click', () => {
      getSave().settings.keybinds = { ...WASD_PRESET };
      persistSave();
      this.renderKeybinds();
      this.syncKeybindBadges();
      sound.playClick();
    });
    $('reset-keys-btn').addEventListener('click', () => {
      getSave().settings.keybinds = { ...DEFAULT_KEYBINDS };
      persistSave();
      this.renderKeybinds();
      this.syncKeybindBadges();
      sound.playClick();
    });
    $('setting-bgm-toggle').addEventListener('change', (e) => {
      sound.unlock();
      getSave().settings.bgmEnabled = e.target.checked;
      persistSave();
      this.applySavedAudio();
    });
    $('setting-bgm-volume').addEventListener('input', (e) => {
      sound.unlock();
      getSave().settings.bgmVolume = Number(e.target.value) / 100;
      persistSave();
      this.applySavedAudio();
    });
    $('setting-sound-toggle').addEventListener('change', (e) => {
      sound.unlock();
      getSave().settings.soundEnabled = e.target.checked;
      persistSave();
      this.applySavedAudio();
    });
    $('setting-volume').addEventListener('input', (e) => {
      sound.unlock();
      getSave().settings.volume = Number(e.target.value) / 100;
      persistSave();
      this.applySavedAudio();
    });
    $('setting-dpad-toggle').addEventListener('change', (e) => {
      getSave().settings.showDpad = e.target.checked;
      persistSave();
      this.applyDpadVisibility();
    });
    $('reset-save-btn').addEventListener('click', () => {
      if (!confirm('確定要清除所有金幣、強化、解鎖蝦種與料理圖鑑嗎？')) return;
      resetAllSave();
      this.applySavedAudio();
      this.applyDpadVisibility();
      this.syncKeybindBadges();
      this.renderKeybinds();
      this.refreshMenu();
      this.game.setPreview(getSave().selectedShrimp, getSave().selectedStage);
    });

    // Ending modal buttons
    $('ending-retry-btn').addEventListener('click', () => {
      this.endingPlayer.stop();
      this.closeModal('ending-modal');
      this.startStage(this.game.stageIdx, this.game.runMode);
    });
    $('ending-meta-btn').addEventListener('click', () => {
      this.endingPlayer.stop();
      this.closeModal('ending-modal');
      this.showMenu();
      this.openModal('meta-modal');
    });
    $('ending-menu-btn').addEventListener('click', () => {
      this.endingPlayer.stop();
      this.closeModal('ending-modal');
      this.showMenu();
    });
    $('ending-close-gallery-btn').addEventListener('click', () => {
      this.endingPlayer.stop();
      this.closeModal('ending-modal');
    });

    // Victory modal buttons
    $('victory-next-btn').addEventListener('click', () => {
      this.closeModal('victory-modal');
      const next = Math.min(STAGES.length - 1, this.game.stageIdx + 1);
      this.startStage(next);
    });
    $('victory-replay-btn').addEventListener('click', () => {
      this.closeModal('victory-modal');
      this.startStage(this.game.stageIdx, this.game.runMode);
    });
    $('victory-menu-btn').addEventListener('click', () => {
      this.closeModal('victory-modal');
      this.showMenu();
    });

    // Global Keyboard
    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea') return;
      if (this.listeningKeyId) {
        e.preventDefault();
        if (e.code === 'Escape') {
          this.listeningKeyId = null;
          $('keybind-capture-hint').classList.add('hidden');
          this.renderKeybinds();
          return;
        }
        const binds = getSave().settings.keybinds;
        // Swap cleanly if duplicate key exists
        const existingKey = Object.keys(binds).find((k) => binds[k] === e.code);
        if (existingKey && existingKey !== this.listeningKeyId) {
          binds[existingKey] = binds[this.listeningKeyId];
        }
        binds[this.listeningKeyId] = e.code;
        persistSave();
        this.listeningKeyId = null;
        $('keybind-capture-hint').classList.add('hidden');
        this.renderKeybinds();
        this.syncKeybindBadges();
        sound.playClick();
        return;
      }

      const binds = getSave().settings.keybinds;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === binds.pause) {
        if (!$('settings-modal').classList.contains('hidden')) {
          this.closeModal('settings-modal');
          return;
        }
        if (this.game.mode === 'playing' || this.game.mode === 'captured' || this.game.mode === 'paused') {
          this.togglePause();
          return;
        }
      }

      const isChefHotkeys =
        this.game.mode === 'playing' &&
        (this.game.runMode === 'chef' ||
          ((this.game.runMode === 'mp_host' || this.game.runMode === 'mp_client') &&
            this.game.mpMyRole === 'chef'));
      if (isChefHotkeys) {
        if (['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].includes(e.code)) {
          const idx = Number(e.code.replace('Digit', '')) - 1;
          if (CHEF_TOOLS[idx]) {
            sound.playClick();
            this.game.selectChefTool(CHEF_TOOLS[idx].id);
          }
          return;
        }
      }

      if (this.game.mode === 'captured') {
        if (e.code === binds.left) this.flashWiggleBtn('wiggle-left-btn');
        if (e.code === binds.right) this.flashWiggleBtn('wiggle-right-btn');
      }

      this.game.handleKeyDown(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.game.handleKeyUp(e.code);
    });
  }

  flashWiggleBtn(id) {
    const el = $(id);
    if (!el) return;
    el.classList.add('lit');
    setTimeout(() => el.classList.remove('lit'), 110);
  }

  openModal(id) {
    if (id === 'stage-modal') this.renderStages();
    if (id === 'shrimp-modal') this.renderShrimps();
    if (id === 'cosmetic-modal') this.renderCosmetics();
    if (id === 'meta-modal') this.renderMeta();
    if (id === 'gallery-modal') this.renderGallery();
    if (id === 'settings-modal') this.renderKeybinds();
    if (id === 'mp-lobby-modal' && this.net) this.renderMpLobby(this.net.getLobbyState());
    $(id).classList.remove('hidden');
  }

  closeModal(id) {
    if (id === 'settings-modal') {
      this.listeningKeyId = null;
      $('keybind-capture-hint').classList.add('hidden');
    }
    $(id).classList.add('hidden');
    this.refreshMenu();
  }

  togglePause() {
    const paused = this.game.togglePause();
    $('pause-modal').classList.toggle('hidden', !paused);
  }

  startStage(stageIdx, runMode = getSave().gameMode || 'campaign') {
    sound.unlock();
    const isChef = runMode === 'chef';
    document.body.classList.toggle('chef-mode-active', isChef);
    $('menu-overlay').classList.add('hidden');
    $('hud-overlay').classList.remove('hidden');
    $('capture-overlay').classList.add('hidden');
    $('boss-warning-banner').classList.add('hidden');
    $('kill-feed').innerHTML = '';
    $('chef-taunt-banner').classList.add('hidden');
    $('action-buttons').classList.toggle('hidden', isChef);
    $('chef-toolbar').classList.toggle('hidden', !isChef);
    this.hideTip();
    this.syncKeybindBadges();
    const sh = getShrimpById(getSave().selectedShrimp);
    $('skill-orb-icon').textContent = sh.skill.icon;
    $('skill-orb-name').textContent = sh.skill.name;
    this.game.startRun(stageIdx, runMode);
    this.applyDpadVisibility();
  }

  showMenu() {
    document.body.classList.remove('chef-mode-active');
    $('hud-overlay').classList.add('hidden');
    $('capture-overlay').classList.add('hidden');
    $('action-buttons').classList.remove('hidden');
    $('chef-toolbar').classList.add('hidden');
    $('kill-feed').innerHTML = '';
    $('chef-taunt-banner').classList.add('hidden');
    this.renderRivalTags([]);
    this.hideTip();
    $('menu-overlay').classList.remove('hidden');
    this.game.returnToMenu();
    this.refreshMenu();
    this.applyDpadVisibility();
  }

  syncKeybindBadges() {
    const b = getSave().settings.keybinds;
    $('skill-key-badge').textContent = formatKeyCode(b.skill);
    $('ally-key-badge').textContent = formatKeyCode(b.ally);
    $('wiggle-left-key').textContent = formatKeyCode(b.left);
    $('wiggle-right-key').textContent = formatKeyCode(b.right);
  }

  refreshMenu() {
    const save = getSave();
    const sh = getShrimpById(save.selectedShrimp);
    $('menu-coins').textContent = save.coins;
    $('shrimp-modal-coins').textContent = save.coins;
    $('cosmetic-modal-coins').textContent = save.coins;
    $('meta-modal-coins').textContent = save.coins;

    $('hero-shrimp-icon').textContent = sh.icon;
    $('hero-shrimp-name').textContent = sh.name;
    $('hero-shrimp-skill').textContent = `技能：${sh.skill.name}`;

    $('shrimp-count-badge').textContent = `${save.unlockedShrimps.length}/${SHRIMPS.length}`;
    $('cosmetic-count-badge').textContent = `${save.unlockedAccessories.length}/${ACCESSORIES.length}`;
    $('meta-level-badge').textContent = `Lv.${getTotalMetaLevels()}`;
    $('ending-count-badge').textContent = `${save.unlockedEndings.length}/${ENDINGS.length}`;

    // Triple Mode Switcher UI
    const mode = save.gameMode || 'campaign';
    const isBattle = mode === 'battle';
    const isChef = mode === 'chef';
    $('mode-campaign-btn').classList.toggle('active', mode === 'campaign');
    $('mode-battle-btn').classList.toggle('active', isBattle);
    $('mode-chef-btn').classList.toggle('active', isChef);

    const pill = $('battle-record-pill');
    $('selected-shrimp-pill').classList.toggle('clickable', !isChef);
    pill.classList.remove('hidden');

    if (isChef) {
      $('hero-shrimp-icon').textContent = '🍽️';
      $('hero-shrimp-name').textContent = '流水蝦客人';
      $('hero-shrimp-skill').textContent = '點擊水面下網抓 8 隻 AI 活蝦！';
      $('start-game-btn').innerHTML = '<span>🍽️ 入座開吃！狂撈活蝦</span>';
      const cStats = save.chefStats || { wins: 0, caught: 0, games: 0 };
      pill.textContent = `🍽️ 清缸 ${cStats.wins} 勝 ・ 🦐 料理 ${cStats.caught} 隻`;
    } else if (isBattle) {
      $('start-game-btn').innerHTML = '<span>⚔️ 開戰！成為唯一倖存蝦</span>';
      const bStats = save.battleStats || { wins: 0, kills: 0, games: 0 };
      pill.textContent = `🏆 吃雞 ${bStats.wins} 勝 ・ 😈 陷害 ${bStats.kills} 隻`;
    } else {
      $('start-game-btn').innerHTML = '<span>🚀 開始逃生</span>';
      pill.textContent = `🗺️ 已通關 ${save.clearedStages.length}/${STAGES.length} 關`;
    }

    // Stage switcher summary (clamp safely if save had an old stage index)
    if (save.selectedStage < 0 || save.selectedStage >= STAGES.length) {
      save.selectedStage = 0;
    }
    const st = STAGES[save.selectedStage];
    const clearedMark = save.clearedStages.includes(save.selectedStage) ? ' ✓已通關' : '';
    $('hero-stage-name').textContent = st.shortName;
    $('hero-stage-meta').textContent = `${st.difficulty || ''}${clearedMark}・點我選 ${STAGES.length} 關`;
  }

  renderCosmetics() {
    const save = getSave();
    const grid = $('cosmetic-grid');
    grid.innerHTML = '';
    $('cosmetic-modal-coins').textContent = save.coins;

    ACCESSORIES.forEach((acc) => {
      const unlocked = save.unlockedAccessories.includes(acc.id);
      const selected = save.selectedAccessory === acc.id;
      const card = document.createElement('div');
      card.className = `cosmetic-card ${selected ? 'selected' : ''}`;
      card.innerHTML = `
        <div class="cosmetic-icon">${acc.icon}</div>
        <div class="cosmetic-name">${acc.name}</div>
        <div class="cosmetic-desc">${acc.desc}</div>
      `;

      const btn = document.createElement('button');
      btn.type = 'button';
      if (selected) {
        btn.className = 'btn btn-accent btn-sm btn-block';
        btn.textContent = '✓ 已穿戴';
      } else if (unlocked) {
        btn.className = 'btn btn-secondary btn-sm btn-block';
        btn.textContent = '穿戴造型';
        btn.addEventListener('click', () => {
          save.selectedAccessory = acc.id;
          persistSave();
          sound.playClick();
          this.game.setPreview(save.selectedShrimp, save.selectedStage);
          if (this.net && this.net.isInRoom()) {
            this.net.updateMyProfile({ accessoryId: acc.id });
            this.renderMpLoadout();
          }
          this.renderCosmetics();
          this.refreshMenu();
        });
      } else {
        btn.className = 'btn btn-primary btn-sm btn-block';
        btn.textContent = `🪙 ${acc.cost} 解鎖`;
        btn.disabled = save.coins < acc.cost;
        btn.addEventListener('click', () => {
          if (spendCoins(acc.cost)) {
            save.unlockedAccessories.push(acc.id);
            save.selectedAccessory = acc.id;
            persistSave();
            sound.playLevelUp();
            this.game.setPreview(save.selectedShrimp, save.selectedStage);
            if (this.net && this.net.isInRoom()) {
              this.net.updateMyProfile({ accessoryId: acc.id });
              this.renderMpLoadout();
            }
            this.renderCosmetics();
            this.refreshMenu();
          }
        });
      }
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  renderStages() {
    const save = getSave();
    const grid = $('stage-grid');
    grid.innerHTML = '';
    $('stage-progress-text').textContent = `已通關 ${save.clearedStages.length} / ${STAGES.length} 關`;

    STAGES.forEach((st, idx) => {
      const active = save.selectedStage === idx;
      const cleared = save.clearedStages.includes(idx);
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `stage-card ${active ? 'active' : ''} ${cleared ? 'cleared' : ''}`;
      card.innerHTML = `
        <div class="stage-card-top">
          <span class="stage-num-pill">STAGE ${idx + 1}</span>
          <span class="stage-diff-pill">${st.difficulty || ''}</span>
        </div>
        <div class="stage-card-name">${st.name}</div>
        <div class="stage-card-boss">👹 Boss：${st.boss.name}（${st.boss.maxHp} HP）</div>
        <div class="stage-card-meta">
          <span>⏱️ ${formatClock(st.duration)}</span>
          <span>🪙 獎金 +${st.boss.reward}</span>
          ${cleared ? '<span class="stage-cleared-tag">✓ 已通關</span>' : ''}
        </div>
      `;
      card.addEventListener('click', () => {
        save.selectedStage = idx;
        persistSave();
        sound.playClick();
        this.game.setPreview(save.selectedShrimp, idx);
        this.closeModal('stage-modal');
      });
      grid.appendChild(card);
    });
  }

  renderShrimps() {
    const save = getSave();
    const grid = $('shrimp-grid');
    grid.innerHTML = '';
    $('shrimp-modal-coins').textContent = save.coins;

    SHRIMPS.forEach((s) => {
      const unlocked = save.unlockedShrimps.includes(s.id);
      const selected = save.selectedShrimp === s.id;
      const calc = computePlayerStats(s, save.metaLevels);
      const card = document.createElement('div');
      card.className = `shrimp-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;

      card.innerHTML = `
        <div class="shrimp-card-top">
          <div class="shrimp-avatar" style="background: linear-gradient(135deg, ${s.colorHex}, ${s.accentHex});">${s.icon}</div>
          <div class="shrimp-card-title">
            <strong>${s.name}</strong>
            <span>${s.title}</span>
          </div>
        </div>
        <div class="stat-lines">
          <div class="stat-line">
            <span class="stat-line-label">生命</span>
            <div class="stat-bar"><div style="width:${Math.min(100, (calc.maxHp / 220) * 100)}%;background:#4df0a0"></div></div>
            <span class="stat-val">${calc.maxHp}</span>
          </div>
          <div class="stat-line">
            <span class="stat-line-label">防禦力</span>
            <div class="stat-bar"><div style="width:${Math.min(100, (calc.def / 55) * 100)}%;background:#56d6ff"></div></div>
            <span class="stat-val">${calc.def}%</span>
          </div>
          <div class="stat-line">
            <span class="stat-line-label">掙脫力</span>
            <div class="stat-bar"><div style="width:${Math.min(100, (calc.escape / 32) * 100)}%;background:#ffd447"></div></div>
            <span class="stat-val">${Math.round(calc.escape)}</span>
          </div>
          <div class="stat-line">
            <span class="stat-line-label">游速</span>
            <div class="stat-bar"><div style="width:${Math.min(100, (calc.speed / 13) * 100)}%;background:#ff8f73"></div></div>
            <span class="stat-val">${calc.speed.toFixed(1)}</span>
          </div>
        </div>
        <div class="shrimp-skill-box">
          <strong>${s.skill.icon} ${s.skill.name}（CD ${calc.skillCooldown}s）</strong>：${s.skill.desc}
          <span class="shrimp-passive-tag">被動：${s.passiveDesc}</span>
        </div>
      `;

      const actionBtn = document.createElement('button');
      if (selected) {
        actionBtn.className = 'btn btn-accent btn-sm btn-block';
        actionBtn.textContent = '✓ 已出戰';
      } else if (unlocked) {
        actionBtn.className = 'btn btn-secondary btn-sm btn-block';
        actionBtn.textContent = '選擇出戰';
        actionBtn.addEventListener('click', () => {
          save.selectedShrimp = s.id;
          persistSave();
          sound.playClick();
          this.game.setPreview(s.id, save.selectedStage);
          if (this.net && this.net.isInRoom()) {
            this.net.updateMyProfile({ speciesId: s.id });
            this.renderMpLoadout();
          }
          this.renderShrimps();
          this.refreshMenu();
        });
      } else {
        actionBtn.className = 'btn btn-primary btn-sm btn-block';
        actionBtn.textContent = `🪙 ${s.cost} 解鎖`;
        actionBtn.disabled = save.coins < s.cost;
        actionBtn.addEventListener('click', () => {
          if (spendCoins(s.cost)) {
            save.unlockedShrimps.push(s.id);
            save.selectedShrimp = s.id;
            persistSave();
            sound.playLevelUp();
            this.game.setPreview(s.id, save.selectedStage);
            if (this.net && this.net.isInRoom()) {
              this.net.updateMyProfile({ speciesId: s.id });
              this.renderMpLoadout();
            }
            this.renderShrimps();
            this.refreshMenu();
          }
        });
      }
      card.appendChild(actionBtn);
      grid.appendChild(card);
    });
  }

  renderMeta() {
    const save = getSave();
    const grid = $('meta-grid');
    grid.innerHTML = '';
    $('meta-modal-coins').textContent = save.coins;

    META_UPGRADES.forEach((u) => {
      const lv = Number(save.metaLevels[u.id] || 0);
      const maxed = lv >= u.maxLv;
      const cost = getMetaUpgradeCost(u, lv);
      const card = document.createElement('div');
      card.className = 'meta-card';

      const pips = Array.from({ length: u.maxLv }, (_, i) => `<span class="pip ${i < lv ? 'filled' : ''}"></span>`).join('');
      card.innerHTML = `
        <div class="meta-top">
          <span class="meta-icon">${u.icon}</span>
          <div>
            <div class="meta-name">${u.name}</div>
            <div class="meta-lv">Lv.${lv} / ${u.maxLv}</div>
          </div>
        </div>
        <div class="meta-pips">${pips}</div>
        <div class="meta-desc">${u.descPerLv}</div>
      `;

      const btn = document.createElement('button');
      if (maxed) {
        btn.className = 'btn btn-ghost btn-sm btn-block';
        btn.textContent = '已滿級 MAX';
        btn.disabled = true;
      } else {
        btn.className = 'btn btn-accent btn-sm btn-block';
        btn.textContent = `升級 🪙 ${cost}`;
        btn.disabled = save.coins < cost;
        btn.addEventListener('click', () => {
          if (spendCoins(cost)) {
            save.metaLevels[u.id] = lv + 1;
            persistSave();
            sound.playCoin();
            this.renderMeta();
            this.refreshMenu();
          }
        });
      }
      card.appendChild(btn);
      grid.appendChild(card);
    });
  }

  renderGallery() {
    const save = getSave();
    const grid = $('gallery-grid');
    grid.innerHTML = '';
    $('gallery-progress-text').textContent = `已解鎖 ${save.unlockedEndings.length} / ${ENDINGS.length} 道`;

    ENDINGS.forEach((end) => {
      const unlocked = save.unlockedEndings.includes(end.id);
      const card = document.createElement('div');
      card.className = `gallery-card ${unlocked ? 'unlocked' : 'locked'}`;
      card.innerHTML = `
        <div class="gallery-emoji">${unlocked ? end.icon : '❓'}</div>
        <strong>${unlocked ? end.title : '神秘料理'}</strong>
        <p>${unlocked ? end.subtitle : end.hint}</p>
      `;
      if (unlocked) {
        card.addEventListener('click', () => {
          sound.playEndingSfx(end.id);
          this.showEndingModal({ ending: end, isNew: false, stats: null, fromGallery: true });
        });
      }
      grid.appendChild(card);
    });
  }

  renderKeybinds() {
    const binds = getSave().settings.keybinds;
    const list = $('keybind-list');
    list.innerHTML = '';

    KEYBIND_LABELS.forEach((item) => {
      const row = document.createElement('div');
      row.className = 'keybind-row';
      const label = document.createElement('span');
      label.textContent = item.label;

      const btn = document.createElement('button');
      btn.className = 'keybind-btn';
      if (this.listeningKeyId === item.id) {
        btn.classList.add('listening');
        btn.textContent = '請按鍵...';
      } else {
        btn.textContent = formatKeyCode(binds[item.id]);
      }
      btn.addEventListener('click', () => {
        this.listeningKeyId = item.id;
        $('keybind-capture-hint').classList.remove('hidden');
        this.renderKeybinds();
      });

      row.appendChild(label);
      row.appendChild(btn);
      list.appendChild(row);
    });
  }

  // --- Callbacks from 3D Engine ---
  updateHud(data) {
    if (data.runMode === 'chef') {
      $('hud-shrimp-icon').textContent = '🍽️';
      $('hud-shrimp-name').textContent = '流水蝦客人';
      $('hud-level').textContent = `上桌 ${data.chefCaught}/${data.chefTotal}`;
      const ePct = Math.max(0, Math.min(100, (data.chefEnergy / Math.max(1, data.chefMaxEnergy)) * 100));
      $('hud-hp-fill').style.width = `${ePct}%`;
      $('hud-hp-text').textContent = `🔥 灶火 ${Math.floor(data.chefEnergy)}/${data.chefMaxEnergy}`;
      const pPct = Math.max(0, Math.min(100, (data.chefCaught / Math.max(1, data.chefTotal)) * 100));
      $('hud-xp-fill').style.width = `${pPct}%`;
      $('hud-xp-text').textContent = `🍽️ 進度 ${data.chefCaught}/${data.chefTotal}`;
      $('hud-stage-name').textContent = `🍽️ 流水蝦客人・剩餘 ${data.aliveCount}/${data.chefTotal} 隻`;
      $('hud-timer').textContent = formatClock(data.timeLeft);
      $('hud-distance').textContent = `${data.chefCaught}/${data.chefTotal}`;
      $('hud-coins').textContent = data.coins;
      const comboEl = $('hud-combo');
      if (data.chefCombo >= 2) {
        comboEl.textContent = `🔥 連單 x${data.chefCombo}`;
        comboEl.classList.remove('hidden');
      } else {
        comboEl.classList.add('hidden');
      }
      $('hud-buffs').innerHTML = '';
      $('event-banner').classList.add('hidden');
      $('stage-timer-box').classList.remove('hidden');
      $('boss-bar-box').classList.add('hidden');

      const bar = $('chef-toolbar');
      if (bar) {
        for (const btn of bar.children) {
          const id = btn.dataset.toolId;
          const tool = CHEF_TOOLS.find((t) => t.id === id);
          if (!tool) continue;
          const cd = (data.chefToolCds && data.chefToolCds[id]) || 0;
          btn.classList.toggle('active', data.chefSelectedTool === id);
          btn.classList.toggle('no-energy', data.chefEnergy < tool.cost);
          const cdEl = btn.querySelector('.chef-tool-cd');
          if (cdEl) {
            if (cd > 0.05) {
              cdEl.textContent = cd.toFixed(1);
              cdEl.classList.remove('hidden');
            } else {
              cdEl.classList.add('hidden');
            }
          }
        }
      }
      return;
    }

    $('hud-shrimp-icon').textContent = data.shrimp.icon;
    $('hud-shrimp-name').textContent = data.shrimp.name;
    $('hud-level').textContent = data.level;
    $('hud-hp-fill').style.width = `${Math.max(0, (data.hp / data.maxHp) * 100)}%`;
    $('hud-hp-text').textContent = `${data.hp}/${data.maxHp}`;
    $('hud-xp-fill').style.width = `${Math.min(100, (data.xp / data.xpNeed) * 100)}%`;
    $('hud-xp-text').textContent = `${data.xp}/${data.xpNeed}`;

    if (data.runMode === 'battle') {
      $('hud-stage-name').textContent = `⚔️ AI 大逃殺・剩餘 ${data.aliveCount}/${data.battleTotal} 隻`;
      $('hud-timer').textContent = formatClock(data.timeLeft);
      $('hud-distance').textContent = data.distance;
      $('hud-coins').textContent = data.coins;
      const comboEl = $('hud-combo');
      if (data.battleKills > 0) {
        comboEl.textContent = `😈 陷害 x${data.battleKills}`;
        comboEl.classList.remove('hidden');
      } else {
        comboEl.classList.add('hidden');
      }
    } else {
      $('hud-stage-name').textContent = data.stageName;
      $('hud-timer').textContent = formatClock(data.timeLeft);
      $('hud-distance').textContent = data.distance;
      $('hud-coins').textContent = data.coins;

      const comboEl = $('hud-combo');
      if (data.combo >= 2) {
        comboEl.textContent = `閃避 x${data.combo}`;
        comboEl.classList.remove('hidden');
      } else {
        comboEl.classList.add('hidden');
      }
    }

    // Active buffs chips (Roguelike upgrades + live field power-up / debuff timers)
    const buffsEl = $('hud-buffs');
    const upgChips = Object.keys(data.upgrades)
      .map((id) => {
        const u = ROGUELIKE_UPGRADES.find((x) => x.id === id);
        if (!u) return '';
        return `<span class="buff-chip">${u.icon} ${data.upgrades[id]}</span>`;
      })
      .join('');
    const powerChips = (data.activeBuffs || [])
      .map((b) => `<span class="buff-chip power">${b.icon} ${b.label}</span>`)
      .join('');
    buffsEl.innerHTML = powerChips + upgChips;

    // Tank random event banner
    const evEl = $('event-banner');
    if (data.activeEvent) {
      evEl.textContent = `${data.activeEvent.title}（${data.activeEvent.timeLeft}s）`;
      evEl.classList.remove('hidden');
    } else {
      evEl.classList.add('hidden');
    }

    // Boss bar
    if (data.boss) {
      $('stage-timer-box').classList.add('hidden');
      $('boss-bar-box').classList.remove('hidden');
      $('hud-boss-name').textContent = data.boss.name;
      $('hud-boss-hp-fill').style.width = `${Math.max(0, (data.boss.hp / data.boss.maxHp) * 100)}%`;
      $('hud-boss-hp-text').textContent = `${Math.ceil(data.boss.hp)}/${data.boss.maxHp}`;
    } else {
      $('stage-timer-box').classList.remove('hidden');
      $('boss-bar-box').classList.add('hidden');
    }

    // Bottom-right Skill & Ally radial cooldowns
    this.updateOrb($('skill-btn'), $('skill-cd-mask'), $('skill-cd-text'), data.skillCd, data.skillCdMax, data.isCaptured);
    this.updateOrb($('ally-btn'), $('ally-cd-mask'), $('ally-cd-text'), data.allyCd, data.allyCdMax, data.isCaptured);
  }

  updateOrb(btn, mask, textEl, cd, maxCd, isCaptured) {
    if (cd > 0.05) {
      const pct = Math.min(100, (cd / Math.max(0.1, maxCd)) * 100);
      mask.style.background = `conic-gradient(rgba(0, 12, 22, 0.78) ${pct * 3.6}deg, transparent 0deg)`;
      textEl.textContent = cd.toFixed(1);
      btn.classList.add('on-cooldown');
      btn.classList.remove('ready-glow', 'capture-urgent');
    } else {
      mask.style.background = 'transparent';
      textEl.textContent = '';
      btn.classList.remove('on-cooldown');
      btn.classList.add('ready-glow');
      btn.classList.toggle('capture-urgent', Boolean(isCaptured));
    }
  }

  showLevelUp(choices, currentUpgrades) {
    const box = $('levelup-choices');
    box.innerHTML = '';
    choices.forEach((u) => {
      const curLv = currentUpgrades[u.id] || 0;
      const card = document.createElement('button');
      card.type = 'button';
      card.className = `upgrade-card rarity-${u.rarity}`;
      const rLabel = u.rarity === 'legend' ? '傳說' : u.rarity === 'rare' ? '稀有' : '普通';
      card.innerHTML = `
        <span class="rarity-pill">${rLabel}</span>
        <span class="upgrade-icon">${u.icon}</span>
        <span class="upgrade-name">${u.name}</span>
        <span class="upgrade-lv">${curLv > 0 ? `Lv.${curLv} → Lv.${curLv + 1}` : 'NEW 獲得'}</span>
        <span class="upgrade-desc">${u.desc}</span>
      `;
      card.addEventListener('click', () => {
        sound.playClick();
        $('levelup-modal').classList.add('hidden');
        this.game.applyUpgrade(u.id);
      });
      box.appendChild(card);
    });
    $('levelup-modal').classList.remove('hidden');
  }

  updateCapture(captureState) {
    const el = $('capture-overlay');
    if (!captureState) {
      el.classList.add('hidden');
      return;
    }
    el.classList.remove('hidden');
    $('capture-tool-label').textContent = captureState.toolLabel;
    const escPct = Math.round(captureState.escapeProgress);
    const hoistPct = Math.round(captureState.hoistProgress);
    $('escape-fill').style.width = `${escPct}%`;
    $('escape-text').textContent = `${escPct}%`;
    $('hoist-fill').style.width = `${hoistPct}%`;
    $('hoist-text').textContent = `${hoistPct}%`;
  }

  showEndingModal({ ending, isNew, stats, accessoryId = null, battleMeta = null, fromGallery = false }) {
    $('ending-new-badge').classList.toggle('hidden', !isNew);
    $('ending-title').textContent = ending.title;
    $('ending-subtitle').textContent = battleMeta
      ? `⚔️ AI 大逃殺第 ${battleMeta.rank} 名 / ${battleMeta.total}（陷害 ${battleMeta.kills} 隻）`
      : ending.subtitle;
    $('ending-quote').textContent = ending.quote;
    $('ending-review').textContent = ending.review;

    const statsEl = $('ending-stats');
    if (stats) {
      statsEl.classList.remove('hidden');
      const rankChip = battleMeta
        ? `<div class="stat-chip">名次<strong>第 ${battleMeta.rank} 名</strong></div><div class="stat-chip">陷害<strong>${battleMeta.kills} 隻</strong></div>`
        : '';
      statsEl.innerHTML = `
        ${rankChip}
        <div class="stat-chip">存活<strong>${formatClock(stats.time)}</strong></div>
        <div class="stat-chip">游動距離<strong>${stats.distance}m</strong></div>
        <div class="stat-chip">成功閃避<strong>${stats.dodges}</strong></div>
        <div class="stat-chip">掙脫次數<strong>${stats.escapes}</strong></div>
        <div class="stat-chip">帶回金幣<strong>+${stats.coins} 🪙</strong></div>
      `;
    } else {
      statsEl.classList.add('hidden');
    }

    $('ending-run-actions').classList.toggle('hidden', fromGallery);
    $('ending-gallery-actions').classList.toggle('hidden', !fromGallery);

    $('ending-modal').classList.remove('hidden');
    this.endingPlayer.start(ending.id, accessoryId || getSave().selectedAccessory || 'none');
  }

  showVictoryModal({
    stageName,
    hasNextStage,
    isBattleWin = false,
    battleKills = 0,
    isChefResult = false,
    isChefWin = false,
    chefCaught = 0,
    chefTotal = 8,
    isMpResult = false,
    mpWinner = '',
    mpMyRole = 'shrimp',
    mpScoreboard = [],
    isHost = false,
    stats,
  }) {
    const sbEl = $('mp-scoreboard');
    const mpLobbyBtn = $('victory-mp-lobby-btn');
    if (isMpResult) {
      const won =
        (mpWinner === 'chef' && mpMyRole === 'chef') ||
        ((mpWinner === 'shrimp' || mpWinner === 'shrimp_br') && mpMyRole === 'shrimp');
      $('victory-title').textContent = won
        ? '🏆 連線對戰勝利！'
        : '😂 本局落敗！再揪一場報仇！';
      $('victory-subtitle').textContent =
        mpWinner === 'chef'
          ? '🍽️ 流水蝦客人陣營勝出，魚缸清空大豐收！'
          : mpWinner === 'shrimp_br'
            ? '🦐 活蝦大逃殺結束，恭喜最後的倖存蝦！'
            : `🦐 活蝦陣營撐過時限，共有 ${stats.alive}/${stats.total} 隻成功活下來！`;
      $('victory-next-btn').classList.add('hidden');
      $('victory-replay-btn').classList.add('hidden');
      mpLobbyBtn.classList.remove('hidden');
      mpLobbyBtn.textContent = isHost ? '🔄 帶大家回房間' : '🔄 回到連線房間';

      sbEl.classList.remove('hidden');
      sbEl.innerHTML = mpScoreboard
        .map(
          (row) => `<div class="mp-score-row is-${row.role}"><span>${row.role === 'chef' ? '👨‍🍳' : '🦐'} ${row.name}</span><span>${row.detail}・${row.score} 分</span></div>`
        )
        .join('');

      $('victory-stats').innerHTML = `
        <div class="stat-chip">對局耗時<strong>${formatClock(stats.time)}</strong></div>
        <div class="stat-chip">存活活蝦<strong>${stats.alive}/${stats.total}</strong></div>
        <div class="stat-chip">帶回金幣<strong>+${stats.coins} 🪙</strong></div>
      `;
      $('victory-modal').classList.remove('hidden');
      return;
    }

    sbEl.classList.add('hidden');
    mpLobbyBtn.classList.add('hidden');
    $('victory-replay-btn').classList.remove('hidden');

    if (isChefResult) {
      const escaped = Math.max(0, chefTotal - chefCaught);
      $('victory-title').textContent = isChefWin
        ? '🏆 清缸吃飽！滿漢全席大豐收！'
        : '😭 用餐時間到！被活蝦戲耍的餓肚客人...';
      $('victory-subtitle').textContent = isChefWin
        ? `你成功把 ${chefCaught} 隻活蝦全部端上桌啦！剩餘 ${stats.timeLeft} 秒！`
        : `還有 ${escaped} 隻滑溜活蝦在魚缸裡嘲笑你…下次記得先用電棒麻痺或猛拉！`;
      $('victory-next-btn').classList.add('hidden');
      $('victory-stats').innerHTML = `
        <div class="stat-chip">用餐耗時<strong>${formatClock(stats.time)}</strong></div>
        <div class="stat-chip">料理隻數<strong>${chefCaught}/${chefTotal} 隻</strong></div>
        <div class="stat-chip">清缸獎金<strong>+${stats.bonusCoins} 🪙</strong></div>
        <div class="stat-chip">本局獎勵<strong>+${stats.coins} 🪙</strong></div>
      `;
      $('victory-modal').classList.remove('hidden');
      return;
    }

    $('victory-title').textContent = isBattleWin
      ? '🏆 大逃殺吃雞！水箱唯一倖存蝦！'
      : `🏆 通關：${stageName}`;
    $('victory-subtitle').textContent = isBattleWin
      ? `你擊敗了 7 隻 AI 對手與智慧主廚（陷害 ${battleKills} 隻）！`
      : hasNextStage
        ? '你擊敗了關卡 Boss！準備好迎接更殘酷的料理台了嗎？'
        : '恭喜全數通關！你就是全台灣最強的傳說倖存蝦！';
    $('victory-next-btn').classList.toggle('hidden', !hasNextStage);
    $('victory-stats').innerHTML = `
      <div class="stat-chip">${isBattleWin ? '存活時間' : '通關時間'}<strong>${formatClock(stats.time)}</strong></div>
      <div class="stat-chip">游動距離<strong>${stats.distance}m</strong></div>
      ${isBattleWin ? `<div class="stat-chip">陷害淘汰<strong>${battleKills} 隻</strong></div>` : `<div class="stat-chip">閃避次數<strong>${stats.dodges}</strong></div>`}
      <div class="stat-chip">${isBattleWin ? '冠軍獎金' : 'Boss 獎金'}<strong>+${stats.bonusCoins} 🪙</strong></div>
      <div class="stat-chip">本局總金幣<strong>+${stats.coins} 🪙</strong></div>
    `;
    $('victory-modal').classList.remove('hidden');
  }

  addKillFeed(text, isSabotage = false) {
    const feed = $('kill-feed');
    if (!feed) return;
    const item = document.createElement('div');
    item.className = `kill-feed-item ${isSabotage ? 'sabotage' : ''}`;
    item.textContent = text;
    feed.prepend(item);
    while (feed.childElementCount > 4) feed.lastElementChild.remove();
    setTimeout(() => item.remove(), 4600);
  }

  showChefTaunt(text) {
    const el = $('chef-taunt-banner');
    if (!el) return;
    if (this.tauntTimer) clearTimeout(this.tauntTimer);
    el.textContent = text;
    el.classList.remove('hidden');
    this.tauntTimer = setTimeout(() => {
      el.classList.add('hidden');
      this.tauntTimer = null;
    }, 3000);
  }

  renderRivalTags(tags) {
    const box = $('rival-tags');
    if (!box) return;
    if (!tags || tags.length === 0) {
      box.innerHTML = '';
      return;
    }
    const existing = new Map();
    for (const child of box.children) {
      existing.set(child.dataset.id, child);
    }
    const keep = new Set();
    tags.forEach((t) => {
      keep.add(t.id);
      let el = existing.get(t.id);
      if (!el) {
        el = document.createElement('div');
        el.dataset.id = t.id;
        el.innerHTML = `<div class="rival-name"></div><div class="rival-hp-bar"><div class="rival-hp-fill"></div></div>`;
        box.appendChild(el);
      }
      if (t.isPlayer) {
        el.className = `rival-tag is-player ${t.state === 'captured' ? 'caught' : ''}`;
        el.firstElementChild.textContent = t.name;
      } else {
        el.className = `rival-tag ${t.personality} ${t.state === 'captured' ? 'caught' : ''}`;
        el.firstElementChild.textContent = t.state === 'captured' ? `🆘 ${t.name}` : t.name;
      }
      el.style.left = `${t.x}px`;
      el.style.top = `${t.y}px`;
      el.lastElementChild.firstElementChild.style.width = `${t.hpPct}%`;
    });
    for (const [id, el] of existing.entries()) {
      if (!keep.has(id)) el.remove();
    }
  }

  showBossWarning(bossName) {
    const el = $('boss-warning-banner');
    $('boss-warning-name').textContent = bossName;
    el.classList.remove('hidden');
    setTimeout(() => el.classList.add('hidden'), 3600);
  }

  showTip(text, durationMs = 4500) {
    const el = $('game-tip-banner');
    if (!el) return;
    if (this.tipTimer) clearTimeout(this.tipTimer);
    el.textContent = text;
    el.classList.remove('hidden');
    this.tipTimer = setTimeout(() => {
      el.classList.add('hidden');
      this.tipTimer = null;
    }, durationMs);
  }

  hideTip() {
    const el = $('game-tip-banner');
    if (this.tipTimer) {
      clearTimeout(this.tipTimer);
      this.tipTimer = null;
    }
    if (el) el.classList.add('hidden');
  }

  spawnFloatText(x, y, text, cls) {
    const container = $('floating-texts');
    if (container.childElementCount > 24) container.firstElementChild.remove();
    const div = document.createElement('div');
    div.className = `float-text ${cls}`;
    div.textContent = text;
    div.style.left = `${x}px`;
    div.style.top = `${y}px`;
    container.appendChild(div);
    setTimeout(() => div.remove(), 1080);
  }

  setScreenFx(cls) {
    $('screen-fx').className = cls || '';
  }

  // --- P2P Multiplayer UI ---
  setMpStatus(msg, isError = false) {
    const el = $('mp-status-text');
    if (!el) return;
    el.textContent = msg;
    el.classList.toggle('error', Boolean(isError));
  }

  renderMpLoadout() {
    const save = getSave();
    const sBox = $('mp-shrimp-picker');
    const aBox = $('mp-accessory-picker');
    if (!sBox || !aBox) return;

    sBox.innerHTML = '';
    SHRIMPS.forEach((s) => {
      const unlocked = save.unlockedShrimps.includes(s.id);
      const active = save.selectedShrimp === s.id;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `mp-pick-chip ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      chip.textContent = unlocked ? `${s.icon} ${s.name}` : `🔒 ${s.name}`;
      chip.title = unlocked ? s.title : `需要 🪙 ${s.cost} 解鎖（點擊前往選擇蝦種）`;
      chip.addEventListener('click', () => {
        sound.playClick();
        if (!unlocked) {
          this.openModal('shrimp-modal');
          return;
        }
        save.selectedShrimp = s.id;
        persistSave();
        this.game.setPreview(s.id, save.selectedStage);
        if (this.net && this.net.isInRoom()) this.net.updateMyProfile({ speciesId: s.id });
        this.renderMpLoadout();
        this.refreshMenu();
      });
      sBox.appendChild(chip);
    });

    aBox.innerHTML = '';
    ACCESSORIES.forEach((acc) => {
      const unlocked = save.unlockedAccessories.includes(acc.id);
      const active = (save.selectedAccessory || 'none') === acc.id;
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = `mp-pick-chip ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
      chip.textContent = unlocked ? `${acc.icon} ${acc.name}` : `🔒 ${acc.name}`;
      chip.title = unlocked ? acc.desc : `需要 🪙 ${acc.cost} 解鎖（點擊前往搞笑造型）`;
      chip.addEventListener('click', () => {
        sound.playClick();
        if (!unlocked) {
          this.openModal('cosmetic-modal');
          return;
        }
        save.selectedAccessory = acc.id;
        persistSave();
        this.game.setPreview(save.selectedShrimp, save.selectedStage);
        if (this.net && this.net.isInRoom()) this.net.updateMyProfile({ accessoryId: acc.id });
        this.renderMpLoadout();
        this.refreshMenu();
      });
      aBox.appendChild(chip);
    });
  }

  renderMpLobby(state) {
    const inRoom = state && (state.mode === 'host' || state.mode === 'client');
    $('mp-entry-view').classList.toggle('hidden', inRoom);
    $('mp-room-view').classList.toggle('hidden', !inRoom);
    if (!inRoom) return;

    $('mp-room-code-display').textContent = state.roomCode || '----';
    const chefCount = state.players.filter((p) => p.role === 'chef').length;
    const shrimpCount = state.players.filter((p) => p.role !== 'chef').length;
    const me = state.players.find((p) => p.id === state.myId);
    const myRole = me ? me.role : 'shrimp';

    $('mp-chef-count').textContent = chefCount;
    $('mp-role-shrimp-btn').classList.toggle('active', myRole === 'shrimp');
    $('mp-role-chef-btn').classList.toggle('active', myRole === 'chef');
    $('mp-role-chef-btn').disabled = myRole !== 'chef' && chefCount >= (state.maxChefs || 2);

    const loadoutBox = $('mp-loadout-box');
    if (loadoutBox) {
      loadoutBox.classList.toggle('hidden', myRole === 'chef');
      if (myRole !== 'chef') this.renderMpLoadout();
    }

    const st = STAGES[state.stageIdx] || STAGES[0];
    $('mp-stage-label').textContent = st.shortName;
    $('mp-stage-prev-btn').disabled = !state.isHost;
    $('mp-stage-next-btn').disabled = !state.isHost;

    const listEl = $('mp-player-list');
    listEl.innerHTML = state.players
      .map((p) => {
        const isMe = p.id === state.myId;
        let badge = '🍽️ 客人';
        if (p.role !== 'chef') {
          const sh = getShrimpById(p.speciesId || 'white');
          const acc = getAccessoryById(p.accessoryId || 'none');
          const accIcon = acc && acc.id !== 'none' ? ` ${acc.icon}` : '';
          badge = `${sh.icon} ${sh.name}${accIcon}`;
        }
        const crown = p.isHost ? '👑 ' : '';
        return `<div class="mp-player-row ${p.role === 'chef' ? 'is-chef' : ''} ${isMe ? 'is-me' : ''}">
          <span>${crown}${p.name}${isMe ? '（你）' : ''}</span>
          <span class="mp-role-pill">${badge}</span>
        </div>`;
      })
      .join('');

    const aiFill = Math.max(0, 8 - shrimpCount);
    $('mp-fill-hint').textContent =
      chefCount === 0
        ? `🤖 無真人客人，將由 AI 餓肚客人上場＋自動補 ${aiFill} 隻 AI 活蝦！`
        : `🤖 ${chefCount} 位客人 vs ${shrimpCount} 位真人活蝦＋自動補 ${aiFill} 隻 AI 活蝦（共 8 隻）`;

    const startBtn = $('mp-start-btn');
    startBtn.disabled = !state.isHost;
    startBtn.textContent = state.isHost ? '🚀 開始連線對戰！' : '⏳ 等待房主開始...';
  }

  startMpMatch({ isHost, stageIdx, players, duration }) {
    sound.unlock();
    const myId = this.net ? this.net.myId : '';
    const me = players.find((p) => p.id === myId);
    const myRole = me && me.role === 'chef' ? 'chef' : 'shrimp';
    const isChef = myRole === 'chef';

    $('mp-lobby-modal').classList.add('hidden');
    $('victory-modal').classList.add('hidden');
    $('menu-overlay').classList.add('hidden');
    $('hud-overlay').classList.remove('hidden');
    $('capture-overlay').classList.add('hidden');
    $('boss-warning-banner').classList.add('hidden');
    $('kill-feed').innerHTML = '';
    $('chef-taunt-banner').classList.add('hidden');

    document.body.classList.toggle('chef-mode-active', isChef);
    $('action-buttons').classList.toggle('hidden', isChef);
    $('chef-toolbar').classList.toggle('hidden', !isChef);
    this.hideTip();
    this.syncKeybindBadges();

    const sh = getShrimpById(getSave().selectedShrimp);
    $('skill-orb-icon').textContent = sh.skill.icon;
    $('skill-orb-name').textContent = sh.skill.name;

    if (isHost) {
      this.game.startMpHost({ stageIdx, players, duration });
    } else {
      this.game.startMpClient({ stageIdx, players, duration });
    }
    this.applyDpadVisibility();
  }

  returnToMpLobby() {
    this.showMenu();
    this.openModal('mp-lobby-modal');
    if (this.net) this.renderMpLobby(this.net.getLobbyState());
  }

  handleMpDisconnected(msg) {
    this.showMenu();
    this.openModal('mp-lobby-modal');
    this.setMpStatus(msg || '連線已中斷。', true);
    if (this.net) this.renderMpLobby(this.net.getLobbyState());
  }
}
