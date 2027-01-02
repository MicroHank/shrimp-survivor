// Core 3D game engine for 我是一隻倖存蝦
import * as THREE from 'three';
import {
  AI_RIVAL_PROFILES,
  CHEF_TAUNTS,
  CHEF_TOOLS,
  ENDINGS,
  HAZARD_NAMES,
  POWERUPS,
  ROGUELIKE_UPGRADES,
  SHRIMP_TAUNTS,
  STAGES,
  TANK_EVENTS,
  computePlayerStats,
  getEndingById,
  getShrimpById,
  getStageByIndex,
} from './data.js';
import {
  animateShrimp,
  createAllyShrimpMesh,
  createBossMesh,
  createBubbleSphere,
  createCollectibleMesh,
  createHazardMesh,
  createShrimpMesh,
  createWarningRing,
} from './models.js';
import { TankEnvironment } from './environment.js';
import { sound } from './audio.js';
import { addCoins, getSave, markStageCleared, recordBattleResult, recordChefResult, recordRunStats, unlockEnding } from './storage.js';

const BOUNDS = { minX: -5.4, maxX: 5.4, minY: 0.85, maxY: 5.05 };

export class ShrimpSurvivorGame {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.cb = callbacks; // { onHud, onLevelUp, onCapture, onEnding, onVictory, onFloatText, onScreenFx, onBossWarning }

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.1, 140);
    this.camera.position.set(0, 3.6, 8.6);
    this.camera.lookAt(0, 2.2, -5.5);

    this.env = new TankEnvironment(this.scene);
    this.playCamZ = 8.4;
    this.overviewCamZ = 8.95;
    this.isPortraitView = false;
    this.updateResponsiveCameraProjection(window.innerWidth, window.innerHeight);

    // Dynamic entity containers
    this.worldGroup = new THREE.Group();
    this.scene.add(this.worldGroup);

    // Player shadow disc for crisp 3D depth perception
    this.shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.92, 24),
      new THREE.MeshBasicMaterial({
        color: 0x000d14,
        transparent: true,
        opacity: 0.48,
      })
    );
    this.shadowDisc.rotation.x = -Math.PI * 0.5;
    this.shadowDisc.position.y = 0.05;
    this.scene.add(this.shadowDisc);

    // Player mesh holder
    this.playerMesh = null;
    this.shieldGroup = new THREE.Group();
    this.scene.add(this.shieldGroup);

    // Unmistakable 3D player marker for AI Battle Royale mode
    this.playerMarkerGroup = new THREE.Group();
    this.playerMarkerGroup.visible = false;

    this.playerMarkerInnerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.14, 32),
      new THREE.MeshBasicMaterial({
        color: 0x38ffea,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.playerMarkerInnerRing.rotation.x = -Math.PI * 0.5;
    this.playerMarkerInnerRing.position.y = -0.35;
    this.playerMarkerGroup.add(this.playerMarkerInnerRing);

    this.playerMarkerOuterRing = new THREE.Mesh(
      new THREE.RingGeometry(1.18, 1.30, 32),
      new THREE.MeshBasicMaterial({
        color: 0xffdf59,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.playerMarkerOuterRing.rotation.x = -Math.PI * 0.5;
    this.playerMarkerOuterRing.position.y = -0.34;
    this.playerMarkerGroup.add(this.playerMarkerOuterRing);

    this.playerMarkerArrow = new THREE.Mesh(
      new THREE.ConeGeometry(0.24, 0.44, 6),
      new THREE.MeshBasicMaterial({ color: 0xffe45e })
    );
    this.playerMarkerArrow.rotation.x = Math.PI;
    this.playerMarkerArrow.position.y = 1.25;
    this.playerMarkerGroup.add(this.playerMarkerArrow);

    this.scene.add(this.playerMarkerGroup);

    // Chef Mode raycaster & 3D aiming reticle
    this.raycaster = new THREE.Raycaster();
    this.tankPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    this.chefReticle = new THREE.Group();
    this.chefReticle.visible = false;
    this.chefReticleRing = new THREE.Mesh(
      new THREE.RingGeometry(1.05, 1.22, 32),
      new THREE.MeshBasicMaterial({
        color: 0xff5a4a,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.chefReticleDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.14, 16),
      new THREE.MeshBasicMaterial({
        color: 0xffe45e,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.chefReticleDot.position.z = 0.01;
    this.chefReticle.add(this.chefReticleRing);
    this.chefReticle.add(this.chefReticleDot);
    this.chefReticle.position.set(0, 2.7, 0.08);
    this.scene.add(this.chefReticle);

    // Secondary reticle for a 2nd human chef in P2P multiplayer
    this.chefReticleAlly = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.12, 24),
      new THREE.MeshBasicMaterial({
        color: 0x38ffea,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.chefReticleAlly.visible = false;
    this.chefReticleAlly.position.set(0, 2.7, 0.06);
    this.scene.add(this.chefReticleAlly);

    // P2P Multiplayer state
    this.net = null;
    this.mpMyRole = 'shrimp';
    this.mpShrimps = [];
    this.mpChefs = [];
    this.mpSnapTimer = 0;
    this.mpInputTimer = 0;
    this.mpHoverSentAt = 0;
    this.mpAutoChefTimer = 2.4;
    this.mpHazardSeq = 0;
    this.mpColSeq = 0;
    this.mpLatestSnap = null;
    this.mpClientMeshes = {
      shrimps: new Map(),
      hazards: new Map(),
      cols: new Map(),
    };

    // State
    this.mode = 'menu'; // menu | playing | paused | levelup | captured | ending | victory
    this.time = 0;
    this.lastFrame = 0;
    this.rafId = 0;

    // Input state
    this.keysDown = new Set();
    this.touchDirs = new Set();

    // Run state
    this.resetRunState();
    this.setPreview(getSave().selectedShrimp, getSave().selectedStage);
    sound.setBgmTrack('menu');

    window.addEventListener('resize', this.handleResize);
    this.startLoop();
  }

  updateResponsiveCameraProjection(w = window.innerWidth, h = window.innerHeight) {
    const aspect = w / Math.max(1, h);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 1.0
      ? THREE.MathUtils.clamp(56 + (1.0 - aspect) * 40, 56, 78)
      : 56;
    this.camera.updateProjectionMatrix();

    // Ensure full playable horizontal bounds [-5.4, +5.4] stay visible on narrow portrait phones
    const halfW = 5.95;
    const tanHalfV = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5));
    const neededZ = halfW / Math.max(0.18, tanHalfV * aspect);

    this.playCamZ = Math.max(8.4, Math.min(20.5, neededZ));
    this.overviewCamZ = Math.max(8.95, Math.min(21.5, neededZ));
    this.isPortraitView = aspect < 0.9;
    if (this.env && this.env.setPortraitFog) {
      this.env.setPortraitFog(this.isPortraitView);
    }
  }

  handleResize = () => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.updateResponsiveCameraProjection(w, h);
    this.renderer.setSize(w, h);
  };

  resetRunState() {
    this.shrimp = getShrimpById(getSave().selectedShrimp);
    this.stageIdx = getSave().selectedStage;
    this.stage = getStageByIndex(this.stageIdx);
    this.baseStats = computePlayerStats(this.shrimp, getSave().metaLevels);

    this.pos = new THREE.Vector3(0, 2.2, 0);
    this.vel = new THREE.Vector2(0, 0);
    this.hp = this.baseStats.maxHp;
    this.maxHp = this.baseStats.maxHp;
    this.def = this.baseStats.def;
    this.speed = this.baseStats.speed;
    this.escapePower = this.baseStats.escape;
    this.skillCdMax = this.baseStats.skillCooldown;
    this.allyCdMax = this.baseStats.allyCooldown;
    this.skillCd = 0;
    this.allyCd = 0;
    this.coinMult = this.baseStats.coinMult;
    this.xpMult = this.baseStats.xpMult;
    this.allyCount = this.baseStats.allyCount;
    this.allyPower = this.baseStats.allyPower;
    this.hitboxScale = this.shrimp.hitboxScale;

    this.level = 1;
    this.xp = 0;
    this.xpNeed = 40;
    this.pendingLevelUps = this.baseStats.startLevel > 1 ? 1 : 0;
    this.upgrades = {};

    this.runTime = 0;
    this.timeLeft = this.stage.duration;
    this.distance = 0;
    this.runCoins = 0;
    this.dodges = 0;
    this.nearMisses = 0;
    this.combo = 0;
    this.comboTimer = 0;
    this.escapesCount = 0;

    this.invulnTimer = 0;
    this.dashTimer = 0;
    this.stealthTimer = 0;
    this.speedBoostTimer = 0;
    this.slowTimer = 0;
    this.burnTimer = 0;
    this.burnTick = 0;
    this.stunTimer = 0;
    this.lastDamageCause = null;
    this.chiliTimer = 2.0;
    this.decoyCd = 0;
    this.shieldCharges = 0;
    this.shieldRegenTimer = 0;

    // Chef mode state
    this.chefEnergy = 100;
    this.chefMaxEnergy = 100;
    this.chefSelectedTool = CHEF_TOOLS[0].id;
    this.chefToolCds = {};
    this.chefCaught = 0;
    this.chefTotal = 8;
    this.chefCombo = 0;
    this.chefComboTimer = 0;
    this.chefRushTriggered = false;
    this.shakeAmt = 0;

    this.spawnTimer = 1.1;
    this.collectibleTimer = 0.6;
    this.healTimer = 18;
    this.powerupTimer = 11;
    this.starTimer = 0;
    this.freezeTimer = 0;
    this.garlicTimer = 0;
    this.garlicTick = 0;
    this.magnetBoostTimer = 0;
    this.eventCooldown = 15;
    this.activeEvent = null;
    this.eventCoinTimer = 0;
    this.eventActionTimer = 0;
    this.goldenPrawn = null;
    this.geysers = [];
    this.glassSlaps = [];
    this.chefGoldenSpawned = false;
    this.bossAttackTimer = 1.8;
    this.counterOrbTimer = 2.6;
    this.shownCaptureTip = false;
    this.shownCounterTip = false;
    this.shownEnrageTip = false;

    this.boss = null;
    this.captureState = null;

    // Battle Royale (AI vs AI + Smart Chef AI) state
    this.runMode = 'campaign';
    this.aiRivals = [];
    this.battleTotal = 8;
    this.battleKills = 0;
    this.suddenDeath = false;
    this.chefAiTimer = 3.8;
    this.chefPunishCd = 0;
    this.chefPunishDelay = 0;

    this.hazards = [];
    this.collectibles = [];
    this.allies = [];
    this.npcShrimps = [];
    this.bgCaptures = [];
    this.bgCaptureTimer = 4.2;
    this.fxRings = [];
    this.beams = [];
    this.decoys = [];
  }

  attachNetwork(net) {
    this.net = net;
  }

  clearWorld() {
    while (this.worldGroup.children.length > 0) {
      this.worldGroup.remove(this.worldGroup.children[0]);
    }
    while (this.shieldGroup.children.length > 0) {
      this.shieldGroup.remove(this.shieldGroup.children[0]);
    }
    this.hazards = [];
    this.collectibles = [];
    this.allies = [];
    this.npcShrimps = [];
    this.aiRivals = [];
    this.bgCaptures = [];
    this.fxRings = [];
    this.beams = [];
    this.decoys = [];
    this.goldenPrawn = null;
    this.geysers = [];
    this.glassSlaps = [];
    this.mpShrimps = [];
    this.mpChefs = [];
    this.mpLatestSnap = null;
    this.mpClientMeshes.shrimps.clear();
    this.mpClientMeshes.hazards.clear();
    this.mpClientMeshes.cols.clear();
    this.chefReticleAlly.visible = false;
    this.boss = null;
    if (this.cb.onRivalTags) this.cb.onRivalTags([]);
  }

  initNpcShrimps(count = 8) {
    this.npcShrimps.forEach((n) => this.worldGroup.remove(n.mesh));
    this.npcShrimps = [];
    for (let i = 0; i < count; i++) {
      this.spawnNpcShrimp(-24 + Math.random() * 26);
    }
  }

  spawnNpcShrimp(zPos = -26) {
    const speciesPool = ['white', 'white', 'thai', 'tiger', 'crystal'];
    const speciesId = speciesPool[Math.floor(Math.random() * speciesPool.length)];
    const baseScale = 0.66 + Math.random() * 0.2;
    const mesh = createShrimpMesh(speciesId, baseScale);
    const x = BOUNDS.minX + 0.6 + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 1.2);
    const y = BOUNDS.minY + 0.35 + Math.random() * (BOUNDS.maxY - BOUNDS.minY - 0.8);
    mesh.position.set(x, y, zPos);
    this.worldGroup.add(mesh);

    this.npcShrimps.push({
      mesh,
      speciesId,
      baseScale,
      vx: 0,
      vy: 0,
      vz: 0,
      swimPhase: Math.random() * Math.PI * 2,
      state: 'swimming', // swimming | panic | caught
      targetX: x,
      targetY: y,
      wanderTimer: 0.8 + Math.random() * 2.0,
      caughtBy: null,
      screamDone: false,
    });
  }

  startBackgroundCapture() {
    const candidates = this.npcShrimps.filter(
      (n) => n.state !== 'caught' && n.mesh.position.z < -2.8 && n.mesh.position.z > -18
    );
    if (!candidates.length) return;
    const npc = candidates[Math.floor(Math.random() * candidates.length)];
    const toolPool = ['scoop_net', 'hand', 'tongs', 'hook'];
    const kind = toolPool[Math.floor(Math.random() * toolPool.length)];
    const toolMesh = createHazardMesh(kind);
    const tx = npc.mesh.position.x;
    const ty = npc.mesh.position.y;
    const tz = npc.mesh.position.z;
    toolMesh.position.set(tx, 9.6, tz);
    this.worldGroup.add(toolMesh);

    this.env.triggerHumanAction(tx, tz, 'scoop', 2.0);
    this.env.spawnSurfaceRipple(tx, tz, 0xcff8ff);

    this.bgCaptures.push({
      kind,
      mesh: toolMesh,
      targetNpc: npc,
      tx,
      ty,
      tz,
      state: 'plunge', // plunge | grab | hoist
      holdTimer: 0.22,
    });
  }

  rebuildPlayerMesh(speciesId) {
    if (this.playerMesh) {
      this.scene.remove(this.playerMesh);
    }
    this.playerMesh = createShrimpMesh(speciesId, 1.0, getSave().selectedAccessory || 'none');
    this.scene.add(this.playerMesh);
  }

  rebuildShieldBubbles() {
    while (this.shieldGroup.children.length > 0) {
      this.shieldGroup.remove(this.shieldGroup.children[0]);
    }
    const maxShields = this.upgrades.bubble_shield || 0;
    for (let i = 0; i < this.shieldCharges; i++) {
      const b = createBubbleSphere(0.32);
      b.scale.setScalar(0.34);
      b.userData = { angle: (i / Math.max(1, maxShields)) * Math.PI * 2 };
      this.shieldGroup.add(b);
    }
  }

  updatePlayerMarker() {
    const show = this.runMode === 'battle' && (this.mode === 'playing' || this.mode === 'captured');
    this.playerMarkerGroup.visible = show;
    if (!show) return;
    this.playerMarkerGroup.position.copy(this.pos);
    const pulse = 1 + Math.sin(this.time * 5.2) * 0.07;
    this.playerMarkerInnerRing.scale.setScalar(pulse);
    this.playerMarkerOuterRing.scale.setScalar(1 + Math.sin(this.time * 5.2 + 0.9) * 0.09);
    this.playerMarkerArrow.position.y = 1.22 + Math.sin(this.time * 6.5) * 0.14;
    this.playerMarkerArrow.rotation.y = this.time * 2.6;
  }

  resetPlayerVisuals() {
    this.playerMarkerGroup.visible = false;
    this.chefReticle.visible = false;
    this.chefReticleAlly.visible = false;
    this.shadowDisc.material.color.setHex(0x000d14);
    this.shadowDisc.material.opacity = 0.48;
    if (this.playerMesh) {
      this.playerMesh.scale.setScalar(1.0);
      this.playerMesh.visible = true;
    }
    this.shieldGroup.visible = true;
    if (this.cb.onRivalTags) this.cb.onRivalTags([]);
  }

  selectChefTool(toolId) {
    const tool = CHEF_TOOLS.find((t) => t.id === toolId);
    if (!tool) return;
    this.chefSelectedTool = tool.id;
    const colorMap = {
      scoop_net: 0xff5a4a,
      tongs: 0xff9f43,
      chili_oil: 0xff3b1f,
      heater_rod: 0xffe44d,
      crab_sweep: 0xff3b9a,
    };
    const scaleMap = {
      scoop_net: 1.08,
      tongs: 0.78,
      chili_oil: 1.12,
      heater_rod: 1.32,
      crab_sweep: 1.5,
    };
    this.chefReticleRing.material.color.setHex(colorMap[tool.id] || 0xff5a4a);
    this.chefReticleRing.scale.setScalar(scaleMap[tool.id] || 1.0);

    if (this.runMode === 'mp_host') {
      const me = this.getMyMpChef();
      if (me) me.selectedTool = tool.id;
    } else if (this.runMode === 'mp_client' && this.mpMyRole === 'chef' && this.net) {
      this.net.sendToHost({ type: 'chef_tool', toolId: tool.id });
    }
    this.pushHud();
  }

  screenToTankPlane(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    const hit = new THREE.Vector3();
    if (!this.raycaster.ray.intersectPlane(this.tankPlane, hit)) {
      return { x: 0, y: 2.7 };
    }
    return {
      x: THREE.MathUtils.clamp(hit.x, BOUNDS.minX + 0.25, BOUNDS.maxX - 0.25),
      y: THREE.MathUtils.clamp(hit.y, BOUNDS.minY + 0.15, BOUNDS.maxY - 0.15),
    };
  }

  handleChefPointerMove(clientX, clientY) {
    const isChefActive =
      this.runMode === 'chef' ||
      ((this.runMode === 'mp_host' || this.runMode === 'mp_client') && this.mpMyRole === 'chef');
    if (!isChefActive || this.mode !== 'playing') return;
    const pt = this.screenToTankPlane(clientX, clientY);
    this.chefReticle.position.set(pt.x, pt.y, 0.08);
    if (this.runMode === 'mp_host') {
      const me = this.getMyMpChef();
      if (me) {
        me.reticleX = pt.x;
        me.reticleY = pt.y;
      }
    } else if (this.runMode === 'mp_client' && this.net) {
      const now = performance.now();
      if (now - this.mpHoverSentAt > 60) {
        this.mpHoverSentAt = now;
        this.net.sendToHost({ type: 'chef_hover', x: +pt.x.toFixed(2), y: +pt.y.toFixed(2) });
      }
    }
  }

  handleChefPointerDown(clientX, clientY) {
    if (this.mode !== 'playing') return;
    if (this.runMode === 'mp_host' && this.mpMyRole === 'chef') {
      const pt = this.screenToTankPlane(clientX, clientY);
      this.chefReticle.position.set(pt.x, pt.y, 0.08);
      const me = this.getMyMpChef();
      if (me) this.executeMpChefClick(me, pt.x, pt.y);
      return;
    }
    if (this.runMode === 'mp_client' && this.mpMyRole === 'chef' && this.net) {
      const pt = this.screenToTankPlane(clientX, clientY);
      this.chefReticle.position.set(pt.x, pt.y, 0.08);
      this.net.sendToHost({ type: 'chef_click', x: +pt.x.toFixed(2), y: +pt.y.toFixed(2) });
      return;
    }
    if (this.runMode !== 'chef') return;
    const pt = this.screenToTankPlane(clientX, clientY);
    this.chefReticle.position.set(pt.x, pt.y, 0.08);
    const clickPos = new THREE.Vector3(pt.x, pt.y, 0);

    // Priority: click a captured struggling shrimp to yank it up faster for free!
    for (const ai of this.aiRivals) {
      if (ai.state === 'captured' && ai.capture) {
        const d = Math.hypot(ai.pos.x - pt.x, ai.pos.y - pt.y);
        if (d < 1.65) {
          ai.capture.hoistProgress = Math.min(100, ai.capture.hoistProgress + 18);
          sound.playWiggle();
          this.spawnRingFX(ai.pos, 0xffe45e, 2.8, 0.28);
          this.floatText(ai.pos, '⬆️ 猛拉!', 'boss');
          return;
        }
      }
    }

    const tool = CHEF_TOOLS.find((t) => t.id === this.chefSelectedTool) || CHEF_TOOLS[0];
    const cd = this.chefToolCds[tool.id] || 0;
    if (cd > 0.01) {
      this.floatText(clickPos, `⏳ 冷卻中 ${cd.toFixed(1)}s`, 'npc');
      return;
    }
    if (this.chefEnergy < tool.cost) {
      this.floatText(clickPos, '🔥 能量不足', 'damage');
      return;
    }

    this.chefEnergy = Math.max(0, this.chefEnergy - tool.cost);
    this.chefToolCds[tool.id] = tool.cd;

    if (tool.id === 'crab_sweep') {
      this.spawnHazardAt('sweeping_net', pt.x, pt.y, tool.telegraph);
      this.spawnHazardAt('crab_ambush', THREE.MathUtils.clamp(pt.x - 1.7, BOUNDS.minX + 0.6, BOUNDS.maxX - 0.6), pt.y, tool.telegraph);
      this.spawnHazardAt('crab_ambush', THREE.MathUtils.clamp(pt.x + 1.7, BOUNDS.minX + 0.6, BOUNDS.maxX - 0.6), pt.y, tool.telegraph);
      this.shakeAmt = Math.max(this.shakeAmt, 0.25);
      this.spawnRingFX(clickPos, 0xff3b9a, 5.2, 0.42);
    } else {
      this.spawnHazardAt(tool.kind, pt.x, pt.y, tool.telegraph);
    }
    this.pushHud();
  }

  setPreview(speciesId, stageIdx) {
    this.stageIdx = stageIdx;
    this.stage = getStageByIndex(stageIdx);
    this.env.applyStagePalette(this.stage.palette, stageIdx);
    this.rebuildPlayerMesh(speciesId);
    if (this.mode === 'menu') {
      this.pos.set(0, 2.35, 0);
      this.playerMesh.position.copy(this.pos);
      this.initNpcShrimps(7);
      this.bgCaptureTimer = 3.2;
    }
  }

  startRun(stageIdx = getSave().selectedStage, runMode = getSave().gameMode || 'campaign') {
    getSave().selectedStage = stageIdx;
    this.clearWorld();
    this.resetRunState();
    this.runMode = ['battle', 'chef'].includes(runMode) ? runMode : 'campaign';
    this.env.applyStagePalette(this.stage.palette, this.stageIdx);
    this.env.setBossMood(false);
    this.rebuildPlayerMesh(this.shrimp.id);

    if (this.runMode === 'chef') {
      this.npcShrimps = [];
      this.playerMesh.visible = false;
      this.shadowDisc.visible = false;
      this.playerMarkerGroup.visible = false;
      this.shieldGroup.visible = false;
      this.chefReticle.visible = true;
      this.chefReticle.position.set(0, 2.7, 0.08);
      this.initAiRivals(8);
      this.chefTotal = this.aiRivals.length;
      this.chefCaught = 0;
      this.chefCombo = 0;
      this.chefComboTimer = 0;
      this.chefEnergy = this.chefMaxEnergy;
      this.chefToolCds = {};
      this.chefRushTriggered = false;
      this.timeLeft = 75;
      this.powerupTimer = 11;
      this.healTimer = 9;
      this.selectChefTool(CHEF_TOOLS[0].id);
    } else if (this.runMode === 'battle') {
      this.npcShrimps = [];
      this.initAiRivals(7);
      this.battleTotal = this.aiRivals.length + 1;
      this.battleKills = 0;
      this.suddenDeath = false;
      this.chefAiTimer = 2.2;
      this.chefPunishCd = 0;
      this.chefPunishDelay = 0;
      this.timeLeft = 0;
      this.playerMesh.visible = true;
      this.shieldGroup.visible = true;
      this.chefReticle.visible = false;
      this.playerMesh.scale.setScalar(1.08);
      this.shadowDisc.material.color.setHex(0x38ffea);
      this.shadowDisc.material.opacity = 0.58;
    } else {
      this.initNpcShrimps(8);
      this.resetPlayerVisuals();
    }

    this.bgCaptureTimer = 4.5;
    this.mode = 'playing';
    this.shadowDisc.visible = this.runMode !== 'chef';
    this.updatePlayerMarker();
    this.invulnTimer = 1.6;
    sound.setBgmDuck(false);
    sound.setBgmTrack('play', { stageIdx: this.stageIdx, enraged: false });
    this.cb.onScreenFx('');
    if (this.cb.onTip) {
      const tipMsg = this.runMode === 'chef'
        ? '🍽️ 流水蝦入座！點擊水面下網抓光 8 隻活蝦；點正在掙扎的蝦可猛拉加速上鍋！（數字鍵 1~5 換工具）'
        : this.runMode === 'battle'
          ? '⚔️ 8蝦大逃殺開戰！撞飛對手推進紅圈，小心智慧主廚預判包夾，活到最後吃雞！'
          : '💡 躲開紅圈與捕具拿經驗升級，撐到倒數歸零擊敗 Boss 過關！';
      this.cb.onTip(tipMsg, this.runMode === 'chef' ? 6000 : 5400);
    }
    this.pushHud();

    // If meta headstart gives instant level-up
    if (this.runMode !== 'chef' && this.pendingLevelUps > 0) {
      setTimeout(() => {
        if (this.mode === 'playing') this.triggerLevelUp();
      }, 450);
    }
  }

  returnToMenu() {
    this.clearWorld();
    this.captureState = null;
    this.activeEvent = null;
    this.env.setBossMood(false);
    this.env.setEventMood(null);
    this.mode = 'menu';
    this.runMode = 'campaign';
    this.resetPlayerVisuals();
    this.setPreview(getSave().selectedShrimp, getSave().selectedStage);
    sound.setBgmDuck(false);
    sound.setBgmTrack('menu');
    this.cb.onScreenFx('');
    this.cb.onCapture(null);
  }

  togglePause() {
    if (this.mode === 'playing' || this.mode === 'captured') {
      this.prevMode = this.mode;
      this.mode = 'paused';
      sound.setBgmDuck(true);
      return true;
    } else if (this.mode === 'paused') {
      this.mode = this.prevMode || 'playing';
      this.lastFrame = performance.now();
      sound.setBgmDuck(false);
      return false;
    }
    return false;
  }

  setTouchDir(dir, active) {
    if (active) this.touchDirs.add(dir);
    else this.touchDirs.delete(dir);
  }

  isLocalPlayerCaptured() {
    if (this.mode === 'captured') return true;
    if (this.runMode === 'mp_host' && this.mpMyRole === 'shrimp') {
      const me = this.getMyMpShrimp();
      return Boolean(me && me.state === 'captured');
    }
    if (this.runMode === 'mp_client' && this.mpMyRole === 'shrimp') {
      const myId = this.net ? this.net.myId : '';
      const snap = this.mpLatestSnap;
      if (!snap || !Array.isArray(snap.shrimps)) return false;
      const me = snap.shrimps.find((s) => s.p === myId);
      return Boolean(me && me.st === 'captured');
    }
    return false;
  }

  handleKeyDown(code) {
    const binds = getSave().settings.keybinds;
    this.keysDown.add(code);

    if (this.isLocalPlayerCaptured()) {
      if (code === binds.left || code === 'KeyA' || code === 'ArrowLeft') this.handleWiggle('left');
      else if (code === binds.right || code === 'KeyD' || code === 'ArrowRight') this.handleWiggle('right');
      else if (code === binds.skill) this.triggerSkill();
      else if (code === binds.ally) this.triggerAllyCall();
      return;
    }

    if (this.mode === 'playing') {
      if (code === binds.skill) this.triggerSkill();
      else if (code === binds.ally) this.triggerAllyCall();
    }
  }

  handleKeyUp(code) {
    this.keysDown.delete(code);
  }

  isDirPressed(dir) {
    const binds = getSave().settings.keybinds;
    return this.keysDown.has(binds[dir]) || this.touchDirs.has(dir);
  }

  // Convert 3D world position to screen pixel coords for floating text
  projectToScreen(vec) {
    const v = vec.clone().project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * window.innerWidth,
      y: (-v.y * 0.5 + 0.5) * window.innerHeight,
    };
  }

  floatText(worldPos, text, cls = 'xp') {
    const p = this.projectToScreen(worldPos);
    this.cb.onFloatText(p.x, p.y, text, cls);
  }

  spawnRingFX(pos, colorHex, maxScale = 4.5, dur = 0.45) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.72, 26),
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
      })
    );
    ring.position.copy(pos);
    this.worldGroup.add(ring);
    this.fxRings.push({ mesh: ring, age: 0, dur, maxScale });
  }

  spawnBeamFX(from, to, colorHex = 0xffe566) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const len = dir.length();
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.14, len, 8),
      new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.9 })
    );
    beam.position.copy(from).addScaledVector(dir, 0.5);
    beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    this.worldGroup.add(beam);
    this.beams.push({ mesh: beam, age: 0, dur: 0.3 });
  }

  // --- Combat / Progression ---
  gainXP(amount, srcPos = this.pos) {
    const evMult = this.activeEvent && this.activeEvent.id === 'blackout' ? 1.5 : 1.0;
    const gain = Math.round(amount * this.xpMult * evMult * (1 + (this.upgrades.feast || 0) * 0.25));
    this.xp += gain;
    if (this.xp >= this.xpNeed && this.mode === 'playing') {
      this.triggerLevelUp();
    }
    return gain;
  }

  gainCoins(amount, srcPos = this.pos) {
    const evMult = this.activeEvent && (this.activeEvent.id === 'tour_group' || this.activeEvent.id === 'beer_spill') ? 2.0 : 1.0;
    const gain = Math.max(1, Math.round(amount * this.coinMult * evMult * (1 + (this.upgrades.feast || 0) * 0.25)));
    this.runCoins += gain;
    this.floatText(srcPos, `+${gain} 🪙`, 'coin');
    sound.playCoin();
    return gain;
  }

  triggerLevelUp() {
    this.xp = Math.max(0, this.xp - this.xpNeed);
    this.level += 1;
    this.xpNeed = Math.round(this.xpNeed * 1.28 + 22);
    this.pendingLevelUps = Math.max(0, this.pendingLevelUps - 1);
    sound.playLevelUp();

    // Pick 3 random available upgrades
    const pool = ROGUELIKE_UPGRADES.filter((u) => (this.upgrades[u.id] || 0) < u.maxLv);
    const choices = [];
    const copy = [...pool];
    while (choices.length < 3 && copy.length > 0) {
      const idx = Math.floor(Math.random() * copy.length);
      choices.push(copy.splice(idx, 1)[0]);
    }
    if (choices.length === 0) {
      // Fallback heal & coins
      this.hp = Math.min(this.maxHp, this.hp + 25);
      this.gainCoins(20, this.pos);
      return;
    }
    this.mode = 'levelup';
    this.cb.onLevelUp(choices, this.upgrades);
  }

  applyUpgrade(upgradeId) {
    const cur = (this.upgrades[upgradeId] || 0) + 1;
    this.upgrades[upgradeId] = cur;

    if (upgradeId === 'slippery') {
      this.speed *= 1.15;
      this.hitboxScale *= 0.92;
    } else if (upgradeId === 'carapace') {
      this.maxHp += 25;
      this.hp = Math.min(this.maxHp, this.hp + 25);
      this.def = Math.min(72, this.def + 12);
    } else if (upgradeId === 'frenzy_tail') {
      this.escapePower *= 1.25;
    } else if (upgradeId === 'bubble_shield') {
      this.shieldCharges = Math.min(cur, this.shieldCharges + 1);
      this.rebuildShieldBubbles();
    } else if (upgradeId === 'ally_boost') {
      this.allyCount += 2;
      this.allyCdMax = Math.max(4.0, this.allyCdMax * 0.8);
    } else if (upgradeId === 'skill_haste') {
      this.skillCdMax = Math.max(3.2, this.skillCdMax * 0.82);
    } else if (upgradeId === 'feast') {
      this.hp = Math.min(this.maxHp, this.hp + Math.round(this.maxHp * 0.35));
      sound.playHeal();
    } else if (upgradeId === 'decoy_shed') {
      this.decoyCd = 0;
    }

    this.mode = 'playing';
    this.lastFrame = performance.now();
    this.floatText(this.pos, '強化完成！', 'heal');
    this.pushHud();
  }

  // --- Active Skill (Bottom-Right Button) ---
  triggerSkill() {
    if (this.runMode === 'mp_host' && this.mpMyRole === 'shrimp') {
      if (this.net) this.executeMpShrimpSkill(this.net.myId);
      return;
    }
    if (this.runMode === 'mp_client' && this.mpMyRole === 'shrimp') {
      if (this.net) this.net.sendToHost({ type: 'input_action', action: 'skill' });
      return;
    }
    if ((this.mode !== 'playing' && this.mode !== 'captured') || this.skillCd > 0) return;
    this.skillCd = this.skillCdMax;
    const id = this.shrimp.id;
    const powerMult = 1 + (this.upgrades.skill_haste || 0) * 0.25;
    sound.playSkill(id);

    if (id === 'white') {
      this.dashTimer = 0.55;
      this.invulnTimer = Math.max(this.invulnTimer, 1.35);
      this.spawnRingFX(this.pos, 0x62f2ff, 4.0, 0.38);
      this.pushRivals(this.pos, 3.6, 8.5, 8);
      this.floatText(this.pos, '尾扇噴射！', 'dodge');
      if (this.mode === 'captured') {
        this.captureState.hoistSlowTimer = Math.max(this.captureState.hoistSlowTimer, 1.0);
        this.addEscapeProgress(38 * powerMult);
      }
    } else if (id === 'thai') {
      this.spawnRingFX(this.pos, 0x2e9dff, 6.2, 0.48);
      this.shakeAmt = 0.45;
      this.repelHazards(6.2);
      this.pushRivals(this.pos, 6.2, 13.5, 20);
      if (this.boss) this.damageBoss(160 * powerMult);
      this.floatText(this.pos, '雙螯反夾！', 'boss');
      if (this.mode === 'captured') {
        this.completeEscape(2.0);
      }
    } else if (id === 'tiger') {
      this.stealthTimer = 3.0;
      this.speedBoostTimer = Math.max(this.speedBoostTimer, 3.0);
      this.invulnTimer = Math.max(this.invulnTimer, 1.8);
      this.spawnRingFX(this.pos, 0x6ef08f, 5.2, 0.55);
      this.floatText(this.pos, '墨藻煙幕！', 'dodge');
      if (this.mode === 'captured') {
        this.captureState.hoistSlowTimer = 2.2;
        this.addEscapeProgress(42 * powerMult);
      }
    } else if (id === 'mantis') {
      this.spawnRingFX(this.pos, 0x36f5c9, 7.5, 0.5);
      this.shakeAmt = 0.72;
      this.repelHazards(8.0);
      this.pushRivals(this.pos, 7.8, 16.5, 28);
      if (this.boss) this.damageBoss(240 * powerMult);
      this.floatText(this.pos, '空蝕音爆拳！', 'boss');
      if (this.mode === 'captured') {
        this.completeEscape(2.4);
      }
    } else if (id === 'crystal') {
      this.spawnAllies(8, true);
      this.magnetizeAllCollectibles();
      this.pushRivals(this.pos, 5.4, 11.0, 12);
      this.floatText(this.pos, '百蝦大暴走！', 'ally');
      if (this.mode === 'captured') {
        this.captureState.hoistSlowTimer = Math.max(this.captureState.hoistSlowTimer, 2.2);
        this.addEscapeProgress(72 * powerMult);
      }
    }

    // Smart Chef AI punishes skill cooldown window in Battle Mode!
    if (this.runMode === 'battle' && this.mode === 'playing' && this.chefPunishCd <= 0) {
      this.chefPunishCd = 6.8;
      this.chefPunishDelay = 0.42;
    }

    // Static shock synergy
    if (this.upgrades.static_shock) {
      this.triggerStaticShock();
    }
    this.pushHud();
  }

  // --- Call Allies (Bottom-Right Button) ---
  triggerAllyCall() {
    if ((this.mode !== 'playing' && this.mode !== 'captured') || this.allyCd > 0) return;
    this.allyCd = this.allyCdMax;
    sound.playAllyCall();
    this.spawnAllies(this.allyCount, false);
    this.floatText(this.pos, `蝦友來救駕 x${this.allyCount}！`, 'ally');
    if (this.mode === 'captured') {
      this.addEscapeProgress(28 * this.allyPower);
      this.captureState.hoistProgress = Math.max(0, this.captureState.hoistProgress - 10);
      this.captureState.hoistSlowTimer = Math.max(this.captureState.hoistSlowTimer, 2.0);
    }
    this.pushHud();
  }

  spawnAllies(count, isStampede) {
    const shouts = ['咬他!', '放開老大!', '蝦幫衝啊!', '剪斷它!', '別烤我大哥!'];
    for (let i = 0; i < count; i++) {
      const mesh = createAllyShrimpMesh();
      const startX = (Math.random() - 0.5) * 10;
      const startY = 0.8 + Math.random() * 4.2;
      mesh.position.set(startX, startY, 6 + Math.random() * 3.5);
      this.worldGroup.add(mesh);
      this.allies.push({
        mesh,
        life: isStampede ? 4.4 : 3.6,
        speed: 14 + Math.random() * 4,
        hitBossDone: false,
        shouted: false,
        shoutText: shouts[i % shouts.length],
        offsetX: (Math.random() - 0.5) * 2.2,
        offsetY: (Math.random() - 0.5) * 1.4,
      });
    }
  }

  repelHazards(radius) {
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.state === 'captured_tool') continue;
      const dist = Math.hypot(h.targetX - this.pos.x, h.targetY - this.pos.y);
      const zDist = Math.abs((h.mesh ? h.mesh.position.z : 0) - this.pos.z);
      if (dist <= radius && zDist < 5.5) {
        this.destroyHazard(i, true);
      }
    }
  }

  triggerStaticShock() {
    const lv = this.upgrades.static_shock || 0;
    this.spawnRingFX(this.pos, 0xffe566, 6.4, 0.36);
    this.repelHazards(5.2 + lv * 0.8);
    this.pushRivals(this.pos, 5.5 + lv * 0.7, 12.0, 14 + lv * 5);
    if (this.boss) this.damageBoss(75 + lv * 55);
    this.floatText(this.pos, '⚡ 海鮮電擊！', 'dodge');
  }

  magnetizeAllCollectibles() {
    for (const c of this.collectibles) {
      c.magnetized = true;
    }
  }

  // --- Capture & Struggle ---
  triggerCapture(hazardIndex) {
    if (this.invulnTimer > 0 || this.mode !== 'playing') return;

    // 1. Check Bubble Shield
    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.shieldRegenTimer = 12;
      this.rebuildShieldBubbles();
      this.invulnTimer = 1.6;
      sound.playShieldBlock();
      this.spawnRingFX(this.pos, 0x8be9ff, 3.8, 0.4);
      this.floatText(this.pos, '🫧 泡泡盾擋下！', 'shield');
      if (hazardIndex >= 0) this.destroyHazard(hazardIndex, false);
      return;
    }

    // 2. Check Decoy Shed (Auto shell escape)
    if (this.upgrades.decoy_shed && this.decoyCd <= 0) {
      const lv = this.upgrades.decoy_shed;
      this.decoyCd = Math.max(9, 24 - lv * 5);
      this.invulnTimer = 2.1;
      const decoy = createShrimpMesh(this.shrimp.id, 0.92);
      decoy.position.copy(this.pos);
      this.worldGroup.add(decoy);
      this.decoys.push({ mesh: decoy, age: 0, dur: 1.8 });
      sound.playEscapeSuccess();
      this.floatText(this.pos, '✨ 蛻殼金蟬脫殼！', 'escape');
      if (hazardIndex >= 0) this.destroyHazard(hazardIndex, false);
      return;
    }

    // 3. Apply impact damage (reduced by DEF)
    const rawDmg = Math.round((this.boss ? 24 : 16) + this.stageIdx * 2.4);
    const dmg = Math.max(6, Math.round(rawDmg * (1 - this.def / 100)));
    this.hp = Math.max(0, this.hp - dmg);
    this.shakeAmt = 0.65;
    sound.playCaptureSnap();
    this.floatText(this.pos, `-${dmg} HP`, 'damage');

    if (this.hp <= 0) {
      this.triggerEnding();
      return;
    }

    // Enter capture struggle state
    const h = hazardIndex >= 0 ? this.hazards[hazardIndex] : null;
    if (h) {
      h.state = 'captured_tool';
      if (h.ring) {
        this.worldGroup.remove(h.ring);
        h.ring = null;
      }
    }

    const toolKind = h ? h.kind : 'boss';
    const isNet = toolKind === 'scoop_net' || toolKind === 'sweeping_net';
    const netMult = isNet ? 1.30 : 1.0;
    const fatigue = Math.min(11, this.escapesCount * 2.2);
    const battleHoistMult = this.runMode === 'battle' ? (this.suddenDeath ? 1.28 : 1.16) : 1.0;
    this.captureState = {
      toolKind,
      isNet,
      toolLabel: `被「${HAZARD_NAMES[toolKind] || '人類大撈網'}」抓住了！`,
      hazardRef: h,
      escapeProgress: 0,
      hoistProgress: 0,
      lastDir: null,
      hoistSpeed: (21.5 + this.stageIdx * 2.1 + fatigue) * netMult * battleHoistMult * this.shrimp.hoistResist,
      hoistSlowTimer: 0,
      squeezeTick: 0,
      startPos: this.pos.clone(),
    };
    this.mode = 'captured';
    sound.setBgmTrack('capture');
    this.env.triggerHumanAction(this.pos.x, 0, 'cheer', 2.0);
    this.env.spawnSurfaceRipple(this.pos.x, 0, 0xff9999);
    if (!this.shownCaptureTip && this.cb.onTip) {
      this.shownCaptureTip = true;
      this.cb.onTip('💪 連按左右搖動掙脫，或按右下角「特殊技能 / 呼叫同伴」火速脫身！', 4600);
    }
    this.cb.onScreenFx('fx-danger');
    this.cb.onCapture(this.captureState);
  }

  takeDirectDamage(rawDmg, causeKind, opts = {}) {
    if (this.invulnTimer > 0 || this.mode !== 'playing') return;

    if (this.shieldCharges > 0) {
      this.shieldCharges -= 1;
      this.shieldRegenTimer = 12;
      this.rebuildShieldBubbles();
      this.invulnTimer = 1.1;
      sound.playShieldBlock();
      this.spawnRingFX(this.pos, 0x8be9ff, 3.6, 0.38);
      this.floatText(this.pos, '🫧 泡泡盾擋下！', 'shield');
      return;
    }

    const dmg = Math.max(4, Math.round(rawDmg * (1 - this.def / 100)));
    this.hp = Math.max(0, this.hp - dmg);
    this.lastDamageCause = causeKind;
    this.invulnTimer = 0.78;
    this.shakeAmt = Math.max(this.shakeAmt, 0.45);
    sound.playTrapHit(causeKind);

    if (opts.slow) this.slowTimer = Math.max(this.slowTimer, opts.slow);
    if (opts.burn) {
      this.burnTimer = Math.max(this.burnTimer, opts.burn);
      this.burnTick = 0.55;
    }
    if (opts.stun) this.stunTimer = Math.max(this.stunTimer, opts.stun);
    if (opts.knockX) {
      this.pos.x = THREE.MathUtils.clamp(this.pos.x + opts.knockX, BOUNDS.minX, BOUNDS.maxX);
    }

    this.spawnRingFX(this.pos, opts.fxColor || 0xff6b4a, 3.4, 0.36);
    this.floatText(this.pos, opts.label ? `${opts.label} -${dmg}` : `-${dmg} HP`, 'damage');

    if (this.hp <= 0) {
      this.triggerEnding(causeKind);
    }
  }

  handleWiggle(dir) {
    if (this.runMode === 'mp_host' && this.mpMyRole === 'shrimp') {
      if (this.net) this.executeMpShrimpWiggle(this.net.myId, dir);
      return;
    }
    if (this.runMode === 'mp_client' && this.mpMyRole === 'shrimp') {
      if (this.net) this.net.sendToHost({ type: 'input_action', action: dir === 'left' ? 'wiggle_left' : 'wiggle_right' });
      return;
    }
    if (this.mode !== 'captured' || !this.captureState) return;
    const isAlternate = this.captureState.lastDir !== dir;
    this.captureState.lastDir = dir;
    const mult = isAlternate ? 0.48 : 0.14;
    const netResist = this.captureState.isNet ? 0.84 : 1.0;
    const gain = this.escapePower * mult * netResist;
    this.addEscapeProgress(gain);
    this.shakeAmt = Math.max(this.shakeAmt, 0.28);
    this.pos.x += dir === 'left' ? -0.18 : 0.18;
    sound.playWiggle();
    this.cb.onCapture(this.captureState);
  }

  addEscapeProgress(amount) {
    if (!this.captureState) return;
    this.captureState.escapeProgress = Math.min(100, this.captureState.escapeProgress + amount);
    if (this.captureState.escapeProgress >= 100) {
      this.completeEscape(this.shrimp.escapeBurst ? 3.0 : 2.2);
    }
  }

  completeEscape(invulnSec = 2.2) {
    if (this.captureState && this.captureState.hazardRef) {
      const idx = this.hazards.indexOf(this.captureState.hazardRef);
      if (idx >= 0) this.destroyHazard(idx, false);
    }
    this.captureState = null;
    this.mode = 'playing';
    sound.setBgmTrack(this.boss ? 'boss' : 'play', {
      stageIdx: this.stageIdx,
      enraged: this.boss ? this.boss.hp < this.boss.maxHp * 0.55 : false,
    });
    this.invulnTimer = Math.max(this.invulnTimer, invulnSec);
    if (this.shrimp.escapeBurst) this.speedBoostTimer = Math.max(this.speedBoostTimer, 3.0);
    this.escapesCount += 1;
    this.pos.y = Math.min(this.pos.y, 3.6);
    sound.playEscapeSuccess();
    this.spawnRingFX(this.pos, 0x67ff9a, 5.2, 0.45);
    this.floatText(this.pos, '掙脫成功！+25 XP', 'escape');
    this.gainXP(25, this.pos);
    this.cb.onScreenFx('fx-heal');
    setTimeout(() => {
      if (this.mode === 'playing') this.cb.onScreenFx('');
    }, 450);
    this.cb.onCapture(null);
    if (this.upgrades.static_shock) {
      this.triggerStaticShock();
    }
  }

  // --- Ending & Victory ---
  triggerEnding(causeKind = null) {
    this.mode = 'ending';
    this.resetPlayerVisuals();
    this.cb.onScreenFx('');
    this.cb.onCapture(null);

    const causeMap = {
      salt_bomb: ['salt_baked'],
      chili_oil: ['thai_sauce', 'three_cup'],
      soy_cloud: ['sushi', 'garlic_steam'],
      heater_rod: ['grilled', 'tempura'],
    };
    const cause = causeKind || this.lastDamageCause;
    const themed = causeMap[cause];

    // Choose ending: strongly favor matching trap dish, else stage preference & un-unlocked ones!
    const save = getSave();
    const preferred = this.stage.preferredEndings || [];
    const uncollectedPref = preferred.filter((id) => !save.unlockedEndings.includes(id));
    let endingId;
    if (themed && Math.random() < 0.72) {
      endingId = themed[Math.floor(Math.random() * themed.length)];
    } else if (uncollectedPref.length > 0 && Math.random() < 0.72) {
      endingId = uncollectedPref[Math.floor(Math.random() * uncollectedPref.length)];
    } else if (Math.random() < 0.65) {
      endingId = preferred[Math.floor(Math.random() * preferred.length)];
    } else {
      const allIds = ['grilled', 'salt_baked', 'thai_sauce', 'garlic_steam', 'beer_drunk', 'tempura', 'three_cup', 'sushi'];
      endingId = allIds[Math.floor(Math.random() * allIds.length)];
    }

    const ending = getEndingById(endingId);
    const isNew = unlockEnding(endingId);
    const totalCoins = addCoins(this.runCoins);
    recordRunStats({ distance: this.distance, time: this.runTime, escapes: this.escapesCount });

    let battleMeta = null;
    if (this.runMode === 'battle') {
      const aliveRivals = this.aiRivals.filter((a) => a.state !== 'eliminated').length;
      const rank = aliveRivals + 1;
      recordBattleResult({ won: false, kills: this.battleKills });
      battleMeta = { rank, total: this.battleTotal, kills: this.battleKills };
      if (this.cb.onRivalTags) this.cb.onRivalTags([]);
    }

    sound.setBgmTrack('none');
    sound.playEndingJingle();
    sound.playEndingSfx(endingId);

    this.cb.onEnding({
      ending,
      isNew,
      accessoryId: getSave().selectedAccessory || 'none',
      battleMeta,
      stats: {
        time: Math.floor(this.runTime),
        distance: Math.floor(this.distance),
        dodges: this.dodges,
        escapes: this.escapesCount,
        coins: this.runCoins,
        totalCoins,
      },
    });
  }

  triggerBattleVictory() {
    this.mode = 'victory';
    this.resetPlayerVisuals();
    this.env.setBossMood(false);
    this.env.setEventMood(null);
    this.cb.onScreenFx('');
    this.cb.onCapture(null);

    const bonusCoins = Math.round((250 + this.stageIdx * 60 + this.battleKills * 35) * this.coinMult);
    this.runCoins += bonusCoins;
    addCoins(this.runCoins);
    recordBattleResult({ won: true, kills: this.battleKills });
    recordRunStats({ distance: this.distance, time: this.runTime, escapes: this.escapesCount });
    sound.setBgmTrack('none');
    sound.playVictory();
    this.cb.onVictory({
      stageName: `${this.stage.name}（AI 大逃殺）`,
      hasNextStage: false,
      isBattleWin: true,
      battleKills: this.battleKills,
      stats: {
        time: Math.floor(this.runTime),
        distance: Math.floor(this.distance),
        dodges: this.dodges,
        escapes: this.escapesCount,
        bonusCoins,
        coins: this.runCoins,
      },
    });
  }

  triggerVictory() {
    this.mode = 'victory';
    this.resetPlayerVisuals();
    this.env.setBossMood(false);
    this.cb.onScreenFx('');
    this.cb.onCapture(null);
    const bonusCoins = Math.round(this.stage.boss.reward * this.coinMult);
    this.runCoins += bonusCoins;
    addCoins(this.runCoins);
    markStageCleared(this.stageIdx);
    recordRunStats({ distance: this.distance, time: this.runTime, escapes: this.escapesCount });
    sound.setBgmTrack('none');
    sound.playVictory();
    this.cb.onVictory({
      stageName: this.stage.name,
      hasNextStage: this.stageIdx < STAGES.length - 1,
      stats: {
        time: Math.floor(this.runTime),
        distance: Math.floor(this.distance),
        dodges: this.dodges,
        escapes: this.escapesCount,
        bonusCoins,
        coins: this.runCoins,
      },
    });
  }

  // --- Boss ---
  spawnBoss() {
    const bCfg = this.stage.boss;
    const mesh = createBossMesh(this.stageIdx, bCfg);
    mesh.position.set(0, 4.4, -7.2);
    this.worldGroup.add(mesh);

    this.boss = {
      name: bCfg.name,
      hp: bCfg.maxHp,
      maxHp: bCfg.maxHp,
      attackInterval: bCfg.attackInterval,
      mesh,
      phaseTime: 0,
      hitFlash: 0,
    };
    this.activeEvent = null;
    this.env.setEventMood(null);
    this.counterOrbTimer = 2.0;
    this.shownCounterTip = false;
    this.shownEnrageTip = false;
    this.env.setBossMood(true);
    sound.playBossWarning();
    sound.setBgmTrack('boss', { stageIdx: this.stageIdx, enraged: false });
    this.cb.onBossWarning(bCfg.name);
    if (this.cb.onTip) {
      this.cb.onTip('⚔️ Boss 現身！吃「🌟金色反擊泡泡」、呼叫同伴或施放技能把 Boss 血條歸零！', 6000);
    }
    this.shakeAmt = 0.5;
  }

  damageBoss(amount) {
    if (!this.boss || this.mode === 'victory') return;
    const dmg = Math.round(amount);
    this.boss.hp = Math.max(0, this.boss.hp - dmg);
    this.boss.hitFlash = 0.22;
    this.shakeAmt = Math.max(this.shakeAmt, 0.22);
    sound.playBossHit();
    this.floatText(this.boss.mesh.position, `-${dmg} BOSS`, 'boss');
    if (this.boss.hp <= 0) {
      this.worldGroup.remove(this.boss.mesh);
      this.spawnRingFX(this.boss.mesh.position, 0xffd447, 10, 0.7);
      this.boss = null;
      this.triggerVictory();
    }
  }

  // --- Hazards & Collectibles ---
  spawnHazardAt(kind, tx, ty, telegraphOverride = null) {
    const isOncoming =
      kind === 'sweeping_net' ||
      kind === 'ice_cube' ||
      kind === 'vortex' ||
      kind === 'soy_cloud' ||
      kind === 'crab_ambush';
    const isDamageBomb = kind === 'salt_bomb' || kind === 'chili_oil' || kind === 'heater_rod';
    const cx = THREE.MathUtils.clamp(tx, BOUNDS.minX + 0.5, BOUNDS.maxX - 0.5);
    const cy = THREE.MathUtils.clamp(ty, BOUNDS.minY + 0.25, BOUNDS.maxY - 0.25);

    const mesh = createHazardMesh(kind);
    const radius = mesh.userData.radius || 1.1;
    const dangerSenseBonus = (this.upgrades.danger_sense || 0) * 0.35;

    if (isOncoming) {
      mesh.position.set(cx, cy, -36);
      this.worldGroup.add(mesh);
      const spdMult =
        kind === 'ice_cube' ? 0.92 :
        kind === 'soy_cloud' ? 0.78 :
        kind === 'crab_ambush' ? 1.05 :
        1.15;
      const hObj = {
        hid: ++this.mpHazardSeq,
        ownerPeerId: null,
        kind,
        mesh,
        ring: null,
        isOncoming: true,
        targetX: cx,
        targetY: cy,
        baseX: cx,
        phase: Math.random() * Math.PI * 2,
        radius,
        speed: this.stage.forwardSpeed * spdMult,
        state: 'moving',
        dodged: false,
      };
      this.hazards.push(hObj);
      return hObj;
    } else {
      const ring = createWarningRing(radius, isDamageBomb ? 0xffaa22 : 0xff3b47);
      ring.position.set(cx, cy, 0);
      this.worldGroup.add(ring);

      mesh.position.set(cx, 9.5, 0);
      this.worldGroup.add(mesh);
      sound.playDangerPing();
      if (!isDamageBomb) {
        this.env.triggerHumanAction(cx, 0, 'scoop', 1.5);
        this.env.spawnSurfaceRipple(cx, 0, 0xffd1d6);
      } else {
        this.env.spawnSurfaceRipple(cx, 0, 0xffe08a);
      }

      const t = telegraphOverride !== null
        ? telegraphOverride
        : Math.max(0.46, 1.14 - this.stageIdx * 0.068) + dangerSenseBonus;
      const hObj = {
        hid: ++this.mpHazardSeq,
        ownerPeerId: null,
        kind,
        mesh,
        ring,
        isOncoming: false,
        isDamageBomb,
        targetX: cx,
        targetY: cy,
        radius,
        state: 'telegraph',
        timer: t,
        maxTimer: t,
        holdTimer: 0.36,
        dodged: false,
      };
      this.hazards.push(hObj);
      return hObj;
    }
  }

  spawnHazard(forcedKind = null) {
    const list = this.stage.hazards;
    let kind = forcedKind || list[Math.floor(Math.random() * list.length)];
    if (!forcedKind && kind === 'scoop_net' && Math.random() < 0.28) {
      kind = 'sweeping_net';
    }

    const aimPlayer = this.stealthTimer <= 0 && Math.random() < 0.62;
    const tx = aimPlayer
      ? THREE.MathUtils.clamp(this.pos.x + (Math.random() - 0.5) * 1.9, BOUNDS.minX + 0.6, BOUNDS.maxX - 0.6)
      : BOUNDS.minX + 0.7 + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 1.4);
    const ty = aimPlayer
      ? THREE.MathUtils.clamp(this.pos.y + (Math.random() - 0.5) * 1.5, BOUNDS.minY + 0.3, BOUNDS.maxY - 0.3)
      : BOUNDS.minY + 0.4 + Math.random() * (BOUNDS.maxY - BOUNDS.minY - 0.8);

    this.spawnHazardAt(kind, tx, ty);
  }

  destroyHazard(index, reward = false) {
    const h = this.hazards[index];
    if (!h) return;
    if (h.mesh) this.worldGroup.remove(h.mesh);
    if (h.ring) this.worldGroup.remove(h.ring);
    if (reward) {
      this.spawnRingFX(new THREE.Vector3(h.targetX, h.targetY, 0), 0x38e8ff, 3.0, 0.32);
      this.gainXP(10, new THREE.Vector3(h.targetX, h.targetY, 0));
    }
    this.hazards.splice(index, 1);
  }

  spawnCollectible(type) {
    const mesh = createCollectibleMesh(type);
    const x = BOUNDS.minX + 0.6 + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 1.2);
    const y = BOUNDS.minY + 0.35 + Math.random() * (BOUNDS.maxY - BOUNDS.minY - 0.7);
    mesh.position.set(x, y, -32);
    this.worldGroup.add(mesh);
    const cObj = {
      cid: ++this.mpColSeq,
      type,
      mesh,
      magnetized: false,
      bobPhase: Math.random() * Math.PI * 2,
    };
    this.collectibles.push(cObj);
    return cObj;
  }

  // --- Main Loop ---
  startLoop() {
    this.lastFrame = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastFrame) / 1000));
      this.lastFrame = now;
      this.time += dt;
      this.update(dt);
      this.renderer.render(this.scene, this.camera);
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  update(dt) {
    if (this.mode === 'menu') {
      this.env.update(dt, this.time, 6.2);
      if (this.playerMesh) {
        this.playerMesh.position.set(
          Math.sin(this.time * 0.9) * 0.9,
          2.35 + Math.sin(this.time * 1.6) * 0.32,
          0
        );
        this.playerMesh.rotation.y = Math.sin(this.time * 0.9) * 0.28 + Math.PI * 0.14;
        this.playerMesh.rotation.x = Math.cos(this.time * 1.6) * 0.08;
        animateShrimp(this.playerMesh, this.time, 1.0, 0);
        this.shadowDisc.position.set(this.playerMesh.position.x, 0.05, this.playerMesh.position.z);
      }
      this.camera.position.set(Math.sin(this.time * 0.32) * (this.isPortraitView ? 1.1 : 2.2), 3.35, Math.max(7.2, this.playCamZ * 0.62));
      this.camera.lookAt(0, 2.85, -3.2);
      this.bgCaptureTimer -= dt;
      if (this.bgCaptureTimer <= 0) {
        this.bgCaptureTimer = 5.0 + Math.random() * 3.0;
        this.startBackgroundCapture();
      }
      this.updateNpcShrimps(dt, 4.0);
      this.updateBackgroundCaptures(dt);
      return;
    }

    if (this.mode === 'paused' || this.mode === 'levelup' || this.mode === 'ending' || this.mode === 'victory') {
      return;
    }

    // Active timers
    this.skillCd = Math.max(0, this.skillCd - dt);
    this.allyCd = Math.max(0, this.allyCd - dt);
    this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    this.dashTimer = Math.max(0, this.dashTimer - dt);
    this.stealthTimer = Math.max(0, this.stealthTimer - dt);
    this.speedBoostTimer = Math.max(0, this.speedBoostTimer - dt);
    this.slowTimer = Math.max(0, this.slowTimer - dt);
    this.stunTimer = Math.max(0, this.stunTimer - dt);
    this.starTimer = Math.max(0, this.starTimer - dt);
    this.freezeTimer = Math.max(0, this.freezeTimer - dt);
    this.garlicTimer = Math.max(0, this.garlicTimer - dt);
    this.magnetBoostTimer = Math.max(0, this.magnetBoostTimer - dt);
    this.decoyCd = Math.max(0, this.decoyCd - dt);
    this.shakeAmt = Math.max(0, this.shakeAmt - dt * 1.9);

    if (this.starTimer > 0) {
      this.invulnTimer = Math.max(this.invulnTimer, 0.25);
    }

    // Garlic aura repels hazards & hurts Boss
    if (this.mode === 'playing' && this.garlicTimer > 0) {
      this.garlicTick -= dt;
      if (this.garlicTick <= 0) {
        this.garlicTick = 0.78;
        this.spawnRingFX(this.pos, 0x4df0a0, 5.4, 0.42);
        this.repelHazards(4.4);
        this.pushRivals(this.pos, 4.8, 10.5, 10);
        if (this.boss) this.damageBoss(55);
      }
    }

    // Chili oil burn damage-over-time
    if (this.mode === 'playing' && this.burnTimer > 0) {
      this.burnTimer = Math.max(0, this.burnTimer - dt);
      this.burnTick -= dt;
      if (this.burnTick <= 0) {
        this.burnTick = 0.65;
        const bDmg = Math.max(3, Math.round((5 + this.stageIdx * 0.6) * (1 - this.def / 100)));
        this.hp = Math.max(0, this.hp - bDmg);
        this.floatText(this.pos, `🔥 灼燒 -${bDmg}`, 'damage');
        if (this.hp <= 0) {
          this.triggerEnding('chili_oil');
          return;
        }
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 0;
    }

    // Bubble shield regen
    const maxShields = this.upgrades.bubble_shield || 0;
    if (maxShields > 0 && this.shieldCharges < maxShields) {
      this.shieldRegenTimer -= dt;
      if (this.shieldRegenTimer <= 0) {
        this.shieldCharges += 1;
        this.shieldRegenTimer = 12;
        this.rebuildShieldBubbles();
        this.floatText(this.pos, '🫧 泡泡盾重生！', 'shield');
      }
    }

    // Forward speed & stage clock
    const evWaterMult = this.activeEvent && this.activeEvent.id === 'water_change' ? 1.55 : 1.0;
    const fwdSpeed = this.stage.forwardSpeed * evWaterMult * (this.dashTimer > 0 ? 1.55 : 1.0);
    if (this.runMode === 'mp_host' && (this.mode === 'playing' || this.mode === 'captured')) {
      this.updateMpHost(dt);
      return;
    }
    if (this.runMode === 'mp_client' && (this.mode === 'playing' || this.mode === 'captured')) {
      this.updateMpClient(dt);
      return;
    }

    if (this.mode === 'playing' && this.runMode === 'chef') {
      this.runTime += dt;
      this.timeLeft = Math.max(0, this.timeLeft - dt);
      this.env.update(dt, this.time, 5.2);

      if (!this.chefRushTriggered && this.timeLeft <= 20) {
        this.chefRushTriggered = true;
        this.env.setBossMood(true);
        sound.setBgmTrack('boss', { stageIdx: this.stageIdx, enraged: true });
        if (this.cb.onChefTaunt) {
          this.cb.onChefTaunt('🔥 最後 20 秒！夜市搶客尖峰，灶火能量回復加速！');
        }
      }

      const regen = this.chefRushTriggered ? 34 : 24;
      this.chefEnergy = Math.min(this.chefMaxEnergy, this.chefEnergy + regen * dt);

      for (const k of Object.keys(this.chefToolCds)) {
        this.chefToolCds[k] = Math.max(0, this.chefToolCds[k] - dt);
      }
      if (this.chefComboTimer > 0) {
        this.chefComboTimer -= dt;
        if (this.chefComboTimer <= 0) this.chefCombo = 0;
      }

      if (this.timeLeft <= 0) {
        this.triggerChefResult(false);
        return;
      }

      // Drop bait collectibles to lure AI shrimps into fighting for them
      this.healTimer -= dt;
      if (this.healTimer <= 0) {
        this.healTimer = 10;
        this.spawnCollectible('heal');
      }
      this.powerupTimer -= dt;
      if (this.powerupTimer <= 0) {
        this.powerupTimer = 14;
        this.spawnCollectible('power_star');
      }

      // Golden Prawn cameo during Chef Mode!
      if (!this.chefGoldenSpawned && this.timeLeft <= 42) {
        this.chefGoldenSpawned = true;
        this.spawnGoldenPrawn();
        if (this.cb.onTip) {
          this.cb.onTip('✨ 黃金明蝦亂入！撈到／炸到牠直接 +150 🪙！', 4800);
        }
      }

      this.chefReticle.visible = true;
      this.chefReticle.rotation.z = this.time * 1.4;
      this.chefReticleDot.scale.setScalar(1 + Math.sin(this.time * 8) * 0.16);

      this.updateHazards(dt);
      this.updateCollectibles(dt, 9.5);
      this.updateAiRivals(dt);
      this.updateTankEventEntities(dt);
      this.updateEffects(dt);

      this.camera.position.set(
        (Math.random() - 0.5) * this.shakeAmt,
        3.35 + (Math.random() - 0.5) * this.shakeAmt,
        this.overviewCamZ
      );
      this.camera.lookAt(0, 2.7, 0);
      this.pushHud();
      return;
    }

    if (this.mode === 'playing') {
      this.runTime += dt;
      this.distance += fwdSpeed * dt * 0.65;
      if (this.runMode === 'battle') {
        this.updateSmartChefAI(dt);
        this.updateTankEvents(dt);
      } else if (!this.boss) {
        this.timeLeft = Math.max(0, this.timeLeft - dt);
        this.updateTankEvents(dt);
        if (this.timeLeft <= 0) {
          this.spawnBoss();
        }
      }
    }

    this.env.update(dt, this.time, this.mode === 'captured' ? 3.0 : fwdSpeed);
    if (this.activeEvent && this.activeEvent.id === 'blackout') {
      this.env.setPlayerLightPos(this.pos);
    }

    // Update Capture Mode
    if (this.mode === 'captured' && this.captureState) {
      const cs = this.captureState;
      const slow = cs.hoistSlowTimer > 0 ? 0.35 : 1.0;
      if (cs.hoistSlowTimer > 0) cs.hoistSlowTimer -= dt;

      cs.hoistProgress = Math.min(100, cs.hoistProgress + cs.hoistSpeed * slow * dt);
      const decay = Math.max(5.2, (cs.isNet ? 15.5 : 12.5) - (this.upgrades.frenzy_tail || 0) * 1.6);
      cs.escapeProgress = Math.max(0, cs.escapeProgress - decay * dt);

      // Continuous squeeze damage while trapped inside the net / hand / tongs
      cs.squeezeTick = (cs.squeezeTick || 0) + dt;
      if (cs.squeezeTick >= 0.8) {
        cs.squeezeTick -= 0.8;
        const sqDmg = Math.max(2, Math.round((3.5 + this.stageIdx * 0.45) * (1 - this.def / 100)));
        this.hp = Math.max(0, this.hp - sqDmg);
        this.floatText(this.pos, `-${sqDmg} 勒緊`, 'damage');
        if (this.hp <= 0) {
          this.triggerEnding(cs.toolKind);
          return;
        }
      }

      // Lift shrimp visually toward surface
      this.pos.y = THREE.MathUtils.lerp(cs.startPos.y, 5.8, cs.hoistProgress / 100);
      this.pos.x = THREE.MathUtils.lerp(this.pos.x, cs.startPos.x, dt * 4);
      if (cs.hazardRef && cs.hazardRef.mesh) {
        cs.hazardRef.mesh.position.set(this.pos.x, this.pos.y + 0.1, 0);
      }

      if (this.playerMesh) {
        this.playerMesh.position.copy(this.pos);
        this.playerMesh.rotation.z = Math.sin(this.time * 28) * 0.35;
        animateShrimp(this.playerMesh, this.time, 2.2, 1);
      }

      this.updateAllies(dt);
      this.updatePlayerMarker();
      if (this.runMode === 'battle') {
        this.pushBattleTags();
      } else {
        this.updateNpcShrimps(dt, 2.5);
        this.updateBackgroundCaptures(dt);
      }
      this.updateEffects(dt);
      this.cb.onCapture(cs);

      if (cs.hoistProgress >= 100) {
        this.triggerEnding();
        return;
      }

      // Tension zoom camera
      this.camera.position.set(
        this.pos.x * (this.isPortraitView ? 0.14 : 0.45) + (Math.random() - 0.5) * this.shakeAmt,
        3.2 + (Math.random() - 0.5) * this.shakeAmt,
        Math.max(6.2, this.playCamZ * 0.76)
      );
      this.camera.lookAt(this.pos.x * (this.isPortraitView ? 0.18 : 0.5), this.pos.y, 0);
      this.pushHud();
      return;
    }

    // --- Playing Mode Movement ---
    let ix = 0;
    let iy = 0;
    if (this.isDirPressed('left')) ix -= 1;
    if (this.isDirPressed('right')) ix += 1;
    if (this.isDirPressed('up')) iy += 1;
    if (this.isDirPressed('down')) iy -= 1;
    const mag = Math.hypot(ix, iy);
    if (mag > 0) {
      ix /= mag;
      iy /= mag;
    }
    if (this.activeEvent && this.activeEvent.id === 'beer_spill') {
      ix = -ix;
    }

    const moveSpd =
      this.speed *
      (this.dashTimer > 0 ? 1.85 : 1.0) *
      (this.speedBoostTimer > 0 ? 1.38 : 1.0) *
      (this.starTimer > 0 ? 1.42 : 1.0) *
      (this.activeEvent && this.activeEvent.id === 'aerator_surge' ? 1.15 : 1.0) *
      (this.slowTimer > 0 ? 0.52 : 1.0) *
      (this.stunTimer > 0 ? 0.18 : 1.0);
    if (this.stunTimer > 0) {
      this.pos.x = THREE.MathUtils.clamp(this.pos.x + Math.sin(this.time * 55) * 0.04, BOUNDS.minX, BOUNDS.maxX);
    }
    this.vel.x = THREE.MathUtils.lerp(this.vel.x, ix * moveSpd, Math.min(1, dt * 13));
    this.vel.y = THREE.MathUtils.lerp(this.vel.y, iy * moveSpd, Math.min(1, dt * 13));

    const aeratorPush = this.activeEvent && this.activeEvent.id === 'aerator_surge' ? 2.35 * dt : 0;
    this.pos.x = THREE.MathUtils.clamp(this.pos.x + this.vel.x * dt, BOUNDS.minX, BOUNDS.maxX);
    this.pos.y = THREE.MathUtils.clamp(this.pos.y + this.vel.y * dt + aeratorPush, BOUNDS.minY, BOUNDS.maxY);

    // Animate player shrimp
    if (this.playerMesh) {
      this.playerMesh.position.copy(this.pos);
      this.playerMesh.rotation.z = THREE.MathUtils.lerp(this.playerMesh.rotation.z, -this.vel.x * 0.055, dt * 10);
      this.playerMesh.rotation.x = THREE.MathUtils.lerp(this.playerMesh.rotation.x, this.vel.y * 0.055, dt * 10);
      this.playerMesh.rotation.y = THREE.MathUtils.lerp(this.playerMesh.rotation.y, -this.vel.x * 0.035, dt * 10);
      const blink = this.invulnTimer > 0 && Math.floor(this.time * 16) % 2 === 0;
      this.playerMesh.visible = !blink;
      this.playerMesh.traverse((o) => {
        if (o.material && o.material.opacity !== undefined && this.stealthTimer > 0) {
          o.material.transparent = true;
          o.material.opacity = 0.48;
        } else if (o.material && o.material.opacity !== undefined && o.material.color.getHex() !== 0xffffff) {
          o.material.opacity = 1.0;
        }
      });
      animateShrimp(this.playerMesh, this.time, this.dashTimer > 0 ? 2.2 : 1.15, 0);
    }

    // Shadow disc scales subtly with height
    this.shadowDisc.position.set(this.pos.x, 0.05, this.pos.z);
    const shScale = Math.max(0.45, 1.15 - this.pos.y * 0.12);
    this.shadowDisc.scale.setScalar(shScale);
    this.updatePlayerMarker();

    // Orbiting bubble shields
    this.shieldGroup.position.copy(this.pos);
    this.shieldGroup.children.forEach((b, i) => {
      const a = this.time * 3.0 + (i / Math.max(1, this.shieldGroup.children.length)) * Math.PI * 2;
      b.position.set(Math.cos(a) * 1.15, Math.sin(a) * 0.35, Math.sin(a) * 0.9);
    });

    // Chili spray passive ring
    if (this.upgrades.chili_spray) {
      this.chiliTimer -= dt;
      if (this.chiliTimer <= 0) {
        const lv = this.upgrades.chili_spray;
        this.chiliTimer = Math.max(2.6, 5.2 - lv * 0.55);
        this.spawnRingFX(this.pos, 0xff4757, 4.8 + lv * 0.6, 0.45);
        this.repelHazards(3.8 + lv * 0.65);
        this.pushRivals(this.pos, 4.5 + lv * 0.6, 10.5, 10 + lv * 4);
        if (this.boss) this.damageBoss(55 + lv * 35);
      }
    }

    // Spawners
    if (!this.boss) {
      const tourMult = this.activeEvent && this.activeEvent.id === 'tour_group' ? 1.45 : 1.0;
      const battlePaceMult = this.runMode === 'battle' ? (this.suddenDeath ? 1.48 : 1.2) : 1.0;
      if (this.freezeTimer <= 0) this.spawnTimer -= dt * tourMult * battlePaceMult;
      if (this.spawnTimer <= 0) {
        const progress = 1 - this.timeLeft / this.stage.duration;
        const [startInt, endInt] = this.stage.spawnInterval;
        this.spawnTimer = THREE.MathUtils.lerp(startInt, endInt, progress);
        this.spawnHazard();
        const multiChance = Math.min(0.85, (this.stage.multiSpawnChance || 0.28) + progress * 0.16);
        if (progress > 0.32 && Math.random() < multiChance) {
          this.spawnHazard();
        }
      }
    } else {
      // Boss AI
      this.boss.phaseTime += dt;
      const swaySpd = 1.1 + this.stageIdx * 0.08;
      this.boss.mesh.position.x = Math.sin(this.boss.phaseTime * swaySpd) * 3.4;
      this.boss.mesh.position.y = 4.35 + Math.cos(this.boss.phaseTime * 2.1) * 0.45;
      if (this.boss.hitFlash > 0) {
        this.boss.hitFlash -= dt;
        this.boss.mesh.scale.setScalar(1.0 + this.boss.hitFlash * 0.35);
      } else {
        this.boss.mesh.scale.setScalar(1.0);
      }

      const enraged = this.boss.hp < this.boss.maxHp * 0.55;
      if (enraged && !this.shownEnrageTip) {
        this.shownEnrageTip = true;
        sound.setBossEnraged(true);
        if (this.cb.onTip) {
          this.cb.onTip('🔥 Boss 暴怒啦！攻擊變猛了，小心閃避並繼續反擊！', 4200);
        }
      }

      if (this.freezeTimer <= 0) this.bossAttackTimer -= dt;
      if (this.bossAttackTimer <= 0) {
        this.bossAttackTimer = this.boss.attackInterval;
        const picks = this.stage.hazards;
        this.spawnHazard(picks[Math.floor(Math.random() * picks.length)]);
        if (enraged) {
          this.spawnHazard(picks[Math.floor(Math.random() * picks.length)]);
          if (this.stageIdx >= 6 && Math.random() < 0.42) {
            this.spawnHazard(picks[Math.floor(Math.random() * picks.length)]);
          }
        }
      }

      this.counterOrbTimer -= dt;
      if (this.counterOrbTimer <= 0) {
        this.counterOrbTimer = 3.2;
        this.spawnCollectible('counter');
        if (!this.shownCounterTip) {
          this.shownCounterTip = true;
          const newest = this.collectibles[this.collectibles.length - 1];
          if (newest) this.floatText(newest.mesh.position, '🌟 吃我打Boss!', 'dodge');
          if (this.cb.onTip) {
            this.cb.onTip('🌟 金色反擊泡泡出現了！游過去撞它就能射出光束攻擊 Boss！', 4800);
          }
        }
      }
    }

    const floodMult = this.activeEvent && this.activeEvent.id === 'water_change' ? 2.6 : 1.0;
    this.collectibleTimer -= dt * floodMult;
    if (this.collectibleTimer <= 0) {
      this.collectibleTimer = 0.72 + Math.random() * 0.45;
      this.spawnCollectible(Math.random() < 0.68 ? 'xp' : 'coin');
    }

    this.powerupTimer -= dt;
    if (this.powerupTimer <= 0) {
      this.powerupTimer = 13 + Math.random() * 5;
      const pu = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
      this.spawnCollectible(pu.id);
    }

    this.healTimer -= dt;
    if (this.healTimer <= 0) {
      this.healTimer = 18 + Math.random() * 8;
      this.spawnCollectible('heal');
    }

    this.bgCaptureTimer -= dt;
    if (this.bgCaptureTimer <= 0 && this.runMode !== 'battle') {
      this.bgCaptureTimer = 4.5 + Math.random() * 3.0;
      this.startBackgroundCapture();
    }

    this.updateHazards(dt);
    this.updateCollectibles(dt, fwdSpeed);
    this.updateAllies(dt);
    if (this.runMode === 'battle') {
      this.updateAiRivals(dt);
    } else {
      this.updateNpcShrimps(dt, fwdSpeed);
      this.updateBackgroundCaptures(dt);
    }
    this.updateTankEventEntities(dt);
    this.updateEffects(dt);

    // Camera follows subtly (elevated lookAt so humans above the water surface stay in view)
    const followX = this.isPortraitView ? 0.06 : 0.35;
    const lookFollowX = this.isPortraitView ? 0.04 : 0.2;
    this.camera.position.x = THREE.MathUtils.lerp(this.camera.position.x, this.pos.x * followX, dt * 4) + (Math.random() - 0.5) * this.shakeAmt;
    this.camera.position.y = THREE.MathUtils.lerp(this.camera.position.y, 2.75 + this.pos.y * 0.25, dt * 4) + (Math.random() - 0.5) * this.shakeAmt;
    this.camera.position.z = this.playCamZ;
    this.camera.lookAt(this.pos.x * lookFollowX, 2.55 + this.pos.y * 0.16, -5.2);

    this.pushHud();
  }

  updateHazards(dt) {
    const playerR = 0.52 * this.hitboxScale;
    const frozen = this.freezeTimer > 0;

    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.state === 'captured_tool') continue;

      // Time-freeze powerup freezes all hazards, and star powerup smashes them on contact!
      if (this.runMode !== 'chef' && this.starTimer > 0 && Math.abs((h.mesh ? h.mesh.position.z : 0) - this.pos.z) < 1.8) {
        const sd = Math.hypot((h.isOncoming ? h.mesh.position.x : h.targetX) - this.pos.x, (h.isOncoming ? h.mesh.position.y : h.targetY) - this.pos.y);
        if (sd < h.radius + playerR + 0.35) {
          this.destroyHazard(i, true);
          this.floatText(this.pos, '⚡ 撞碎! +10XP', 'dodge');
          if (this.boss) this.damageBoss(25);
          continue;
        }
      }
      if (frozen) continue;

      if (h.isOncoming) {
        h.mesh.position.z += h.speed * dt;
        if (h.kind === 'ice_cube') {
          h.mesh.rotation.x += dt * 1.4;
          h.mesh.rotation.y += dt * 1.1;
        } else if (h.kind === 'vortex') {
          h.mesh.rotation.z += dt * 5.6;
          if (this.runMode !== 'chef') {
            const dxy = Math.hypot(h.mesh.position.x - this.pos.x, h.mesh.position.y - this.pos.y);
            if (Math.abs(h.mesh.position.z) < 4.5 && dxy < 4.2) {
              this.pos.x += (h.mesh.position.x - this.pos.x) * dt * 2.25;
              this.pos.y += (h.mesh.position.y - this.pos.y) * dt * 2.25;
            }
          }
        } else if (h.kind === 'soy_cloud') {
          h.mesh.rotation.y += dt * 1.4;
          h.mesh.rotation.z += dt * 0.9;
        } else if (h.kind === 'crab_ambush') {
          const sx = h.baseX + Math.sin(this.time * 3.2 + h.phase) * 2.1;
          h.mesh.position.x = THREE.MathUtils.clamp(sx, BOUNDS.minX + 0.4, BOUNDS.maxX - 0.4);
          h.targetX = h.mesh.position.x;
          if (h.mesh.userData.pincers) {
            h.mesh.userData.pincers.forEach((p, idx) => {
              p.rotation.x = Math.sin(this.time * 9 + idx * Math.PI) * 0.25;
            });
          }
        }

        if (this.runMode !== 'chef' && Math.abs(h.mesh.position.z) < 1.05) {
          const dist = Math.hypot(h.mesh.position.x - this.pos.x, h.mesh.position.y - this.pos.y);
          if (dist < h.radius * 0.72 + playerR) {
            if (h.kind === 'sweeping_net') {
              this.triggerCapture(i);
              return;
            }
            if (!h.hitPlayer) {
              h.hitPlayer = true;
              if (h.kind === 'crab_ambush') {
                const knockDir = this.pos.x >= h.mesh.position.x ? 1 : -1;
                this.takeDirectDamage(22 + this.stageIdx * 2.5, 'crab_ambush', {
                  knockX: knockDir * 1.25,
                  label: '🦀 被紅蟳夾到!',
                  fxColor: 0xff3b30,
                });
              } else if (h.kind === 'soy_cloud') {
                this.takeDirectDamage(13 + this.stageIdx * 1.8, 'soy_cloud', {
                  slow: 2.4,
                  label: '🧴 沾滿醬油!',
                  fxColor: 0x8d5524,
                });
              } else if (h.kind === 'ice_cube') {
                this.takeDirectDamage(14 + this.stageIdx * 2.0, 'ice_cube', {
                  slow: 2.8,
                  label: '🧊 急凍結冰!',
                  fxColor: 0x70e5ff,
                });
              } else if (h.kind === 'vortex') {
                this.takeDirectDamage(15 + this.stageIdx * 2.0, 'vortex', {
                  label: '🌀 漩渦捲傷!',
                  fxColor: 0x38e8ff,
                });
              }
            }
          } else if (!h.dodged && dist < h.radius + 1.35) {
            h.dodged = true;
            this.rewardDodge(true, h.mesh.position);
          }
        }

        // Check if oncoming trap hits AI Rivals (Battle & Chef Mode)
        if (this.runMode === 'battle' || this.runMode === 'chef') {
          for (const ai of this.aiRivals) {
            if (ai.state === 'eliminated' || ai.state === 'captured' || ai.invulnTimer > 0) continue;
            if (Math.abs(h.mesh.position.z - ai.pos.z) < 1.15) {
              const ad = Math.hypot(h.mesh.position.x - ai.pos.x, h.mesh.position.y - ai.pos.y);
              if (ad < h.radius * 0.8 + 0.55) {
                if (h.kind === 'sweeping_net') {
                  this.captureAiRival(ai, h);
                } else if (!h.hitRivals || !h.hitRivals.has(ai.id)) {
                  if (!h.hitRivals) h.hitRivals = new Set();
                  h.hitRivals.add(ai.id);
                  const dmg = this.runMode === 'chef'
                    ? (h.kind === 'crab_ambush' ? 38 : 26)
                    : (h.kind === 'crab_ambush' ? 28 : 18);
                  this.damageAiRival(ai, dmg, h.kind);
                }
              }
            }
          }
        }

        // Check if oncoming net/tongs accidentally scoop an NPC shrimp
        if (!h.caughtNpc && (h.kind === 'sweeping_net' || h.kind === 'tongs')) {
          for (const npc of this.npcShrimps) {
            if (npc.state === 'caught') continue;
            const dxy = Math.hypot(npc.mesh.position.x - h.mesh.position.x, npc.mesh.position.y - h.mesh.position.y);
            const dz = Math.abs(npc.mesh.position.z - h.mesh.position.z);
            if (dxy < h.radius * 1.15 && dz < 2.2) {
              this.catchNpcWithHazard(npc, h);
              break;
            }
          }
        }

        if (h.mesh.position.z > 8.5) {
          if (this.runMode !== 'chef' && !h.dodged) this.rewardDodge(false, this.pos);
          if (h.caughtNpc) this.releaseCaughtNpc(h.caughtNpc, h.mesh.position.x, h.mesh.position.z);
          this.destroyHazard(i, false);
        }
      } else if (h.state === 'telegraph') {
        h.timer -= dt;
        const pct = Math.max(0, 1 - h.timer / h.maxTimer);
        if (h.ring) {
          const pulse = 1 + Math.sin(this.time * 22) * 0.08;
          h.ring.scale.setScalar(pulse * (1.25 - pct * 0.25));
          h.ring.userData.inner.material.opacity = 0.16 + pct * 0.42;
        }
        if (h.timer <= 0) {
          h.state = 'plunge';
        }
      } else if (h.state === 'plunge') {
        h.mesh.position.y = Math.max(h.targetY, h.mesh.position.y - 36 * dt);
        if (h.mesh.position.y <= h.targetY + 0.08) {
          h.state = 'strike';
          if (h.kind === 'tongs' && h.mesh.userData.leftArm) {
            h.mesh.userData.leftArm.rotation.z = -0.05;
            h.mesh.userData.rightArm.rotation.z = 0.05;
          } else if (h.kind === 'chopsticks' && h.mesh.userData.leftStick) {
            h.mesh.userData.leftStick.rotation.z = -0.04;
            h.mesh.userData.rightStick.rotation.z = 0.04;
          }
          if (h.isDamageBomb) {
            const dx = Math.abs(this.pos.x - h.targetX);
            const dy = Math.abs(this.pos.y - h.targetY);
            const dist = Math.hypot(dx, dy);
            const hit = h.kind === 'heater_rod'
              ? dx < 2.2 + playerR * 0.5 && dy < 0.75 + playerR
              : dist < h.radius * 0.85 + playerR;

            const fxCol = h.kind === 'heater_rod' ? 0xfff04d : h.kind === 'chili_oil' ? 0xff471a : 0xffffff;
            this.spawnRingFX(new THREE.Vector3(h.targetX, h.targetY, 0), fxCol, 4.2, 0.42);
            if (this.runMode !== 'chef') {
              if (hit) {
                if (h.kind === 'salt_bomb') {
                  this.takeDirectDamage(16 + this.stageIdx * 2.0, 'salt_bomb', {
                    slow: 2.2,
                    label: '🧂 粗鹽好刺痛!',
                    fxColor: 0xffffff,
                  });
                } else if (h.kind === 'chili_oil') {
                  this.takeDirectDamage(18 + this.stageIdx * 2.2, 'chili_oil', {
                    burn: 3.0,
                    label: '🌶️ 辣油燙傷!',
                    fxColor: 0xff471a,
                  });
                } else if (h.kind === 'heater_rod') {
                  this.takeDirectDamage(17 + this.stageIdx * 2.2, 'heater_rod', {
                    stun: 0.9,
                    label: '⚡ 漏電麻痺!',
                    fxColor: 0xfff04d,
                  });
                }
              } else if (dist < h.radius + 1.5) {
                this.rewardDodge(true, new THREE.Vector3(h.targetX, h.targetY, 0));
              } else {
                this.rewardDodge(false, new THREE.Vector3(h.targetX, h.targetY, 0));
              }
            }
            // Chef Mode bonus hit on Golden Prawn!
            if (this.runMode === 'chef' && this.goldenPrawn) {
              const gd = Math.hypot(this.goldenPrawn.pos.x - h.targetX, this.goldenPrawn.pos.y - h.targetY);
              if (gd < h.radius + 1.05) {
                this.gainCoins(150, this.goldenPrawn.pos);
                this.chefEnergy = this.chefMaxEnergy;
                this.spawnRingFX(this.goldenPrawn.pos, 0xffdf40, 6.2, 0.52);
                this.floatText(this.goldenPrawn.pos, '✨ 抓到黃金明蝦! +150🪙', 'escape');
                sound.playVictory();
                this.worldGroup.remove(this.goldenPrawn.mesh);
                this.goldenPrawn = null;
              }
            }
            // Damage bomb hits AI rivals in Battle & Chef Mode
            if (this.runMode === 'battle' || this.runMode === 'chef') {
              for (const ai of this.aiRivals) {
                if (ai.state === 'eliminated' || ai.state === 'captured' || ai.invulnTimer > 0) continue;
                const adx = Math.abs(ai.pos.x - h.targetX);
                const ady = Math.abs(ai.pos.y - h.targetY);
                const ad = Math.hypot(adx, ady);
                const ahit = h.kind === 'heater_rod'
                  ? adx < 2.25 && ady < 0.85
                  : ad < h.radius * 0.92 + 0.5;
                if (ahit) {
                  const bombDmg = this.runMode === 'chef'
                    ? (h.kind === 'chili_oil' ? 44 : h.kind === 'heater_rod' ? 34 : 30 + this.stageIdx * 2)
                    : 24 + this.stageIdx * 2;
                  this.damageAiRival(ai, bombDmg, h.kind);
                  ai.slowTimer = Math.max(ai.slowTimer, this.runMode === 'chef' && h.kind === 'heater_rod' ? 3.2 : 2.0);
                }
              }
            }
          } else {
            if (this.runMode !== 'chef') {
              const dist = Math.hypot(h.targetX - this.pos.x, h.targetY - this.pos.y);
              if (dist < h.radius * 0.78 + playerR) {
                this.triggerCapture(i);
                return;
              } else if (dist < h.radius + 1.45) {
                this.rewardDodge(true, new THREE.Vector3(h.targetX, h.targetY, 0));
              } else {
                this.rewardDodge(false, new THREE.Vector3(h.targetX, h.targetY, 0));
              }
            }

            // Chef Mode bonus catch on Golden Prawn!
            if (this.runMode === 'chef' && this.goldenPrawn) {
              const gd = Math.hypot(this.goldenPrawn.pos.x - h.targetX, this.goldenPrawn.pos.y - h.targetY);
              if (gd < h.radius + 1.1) {
                this.gainCoins(150, this.goldenPrawn.pos);
                this.chefEnergy = this.chefMaxEnergy;
                this.spawnRingFX(this.goldenPrawn.pos, 0xffdf40, 6.2, 0.52);
                this.floatText(this.goldenPrawn.pos, '✨ 撈到黃金明蝦! +150🪙', 'escape');
                sound.playVictory();
                this.worldGroup.remove(this.goldenPrawn.mesh);
                this.goldenPrawn = null;
              }
            }

            // Did the plunging capture hazard catch an AI Rival?
            if (this.runMode === 'battle' || this.runMode === 'chef') {
              let caughtCount = 0;
              const maxCatch = this.runMode === 'chef' && h.kind === 'scoop_net' ? 2 : 1;
              for (const ai of this.aiRivals) {
                if (ai.state === 'eliminated' || ai.state === 'captured' || ai.invulnTimer > 0) continue;
                const ad = Math.hypot(ai.pos.x - h.targetX, ai.pos.y - h.targetY);
                if (ad < h.radius * 0.88 + 0.55) {
                  this.captureAiRival(ai, h);
                  caughtCount += 1;
                  if (caughtCount >= maxCatch) break;
                }
              }
            }

            // Did the plunging hazard catch another shrimp instead of the player?
            if (!h.caughtNpc) {
              for (const npc of this.npcShrimps) {
                if (npc.state === 'caught') continue;
                const ndxy = Math.hypot(npc.mesh.position.x - h.targetX, npc.mesh.position.y - h.targetY);
                const ndz = Math.abs(npc.mesh.position.z - h.mesh.position.z);
                if (ndxy < h.radius * 1.15 && ndz < 2.2) {
                  this.catchNpcWithHazard(npc, h);
                  break;
                }
              }
            }
          }
        }
      } else if (h.state === 'strike') {
        h.holdTimer -= dt;
        if (h.holdTimer <= 0) {
          h.state = 'retract';
          if (h.ring) {
            this.worldGroup.remove(h.ring);
            h.ring = null;
          }
        }
      } else if (h.state === 'retract') {
        h.mesh.position.y += 18 * dt;
        if (h.mesh.position.y > 10.5) {
          if (h.caughtNpc) {
            this.releaseCaughtNpc(h.caughtNpc, h.mesh.position.x, h.mesh.position.z);
            h.caughtNpc = null;
          }
          this.destroyHazard(i, false);
        }
      }
    }
  }

  catchNpcWithHazard(npc, hazard) {
    npc.state = 'caught';
    npc.caughtBy = hazard.mesh;
    npc.screamDone = false;
    hazard.caughtNpc = npc;
    if (!hazard.isOncoming) {
      hazard.state = 'retract';
      hazard.holdTimer = 0;
      if (hazard.ring) {
        this.worldGroup.remove(hazard.ring);
        hazard.ring = null;
      }
    }
    this.env.spawnSurfaceRipple(hazard.mesh.position.x, hazard.mesh.position.z, 0xffe4b8);
    this.env.triggerHumanAction(hazard.mesh.position.x, hazard.mesh.position.z, 'cheer', 1.8);

    // 45% chance a panicked shrimp drops a coin or XP orb!
    if (this.mode === 'playing' && Math.random() < 0.45) {
      const dropType = Math.random() < 0.55 ? 'coin' : 'xp';
      const dropMesh = createCollectibleMesh(dropType);
      dropMesh.position.set(npc.mesh.position.x, npc.mesh.position.y, npc.mesh.position.z);
      this.worldGroup.add(dropMesh);
      this.collectibles.push({
        type: dropType,
        mesh: dropMesh,
        magnetized: false,
        bobPhase: Math.random() * Math.PI * 2,
      });
    }
  }

  releaseCaughtNpc(npc, x, z) {
    this.env.spawnSurfaceRipple(x, z, 0xe8fbff);
    this.worldGroup.remove(npc.mesh);
    const idx = this.npcShrimps.indexOf(npc);
    if (idx >= 0) this.npcShrimps.splice(idx, 1);
    this.spawnNpcShrimp(-26 - Math.random() * 6);
  }

  updateNpcShrimps(dt, fwdSpeed) {
    const screams = ['救命啊!!', '不要烤我!!', '抓旁邊那隻啦!!', '老闆我不新鮮!!', '啊～升天啦!!', '我還沒吃飽!!'];

    for (let i = this.npcShrimps.length - 1; i >= 0; i--) {
      const npc = this.npcShrimps[i];
      if (npc.state === 'caught') {
        if (npc.caughtBy) {
          npc.mesh.position.set(
            npc.caughtBy.position.x + Math.sin(this.time * 24 + i) * 0.14,
            npc.caughtBy.position.y + 0.08,
            npc.caughtBy.position.z
          );
          npc.mesh.rotation.z = Math.sin(this.time * 26 + i) * 0.6;
          npc.mesh.rotation.y += dt * 7.5;
        }
        animateShrimp(npc.mesh, this.time + i, 2.4, 1);

        if (!npc.screamDone) {
          npc.screamDone = true;
          const line = screams[Math.floor(Math.random() * screams.length)];
          this.floatText(npc.mesh.position, line, 'npc');
        }

        if (npc.mesh.position.y > 8.6 || !npc.caughtBy) {
          const rx = npc.mesh.position.x;
          const rz = npc.mesh.position.z;
          this.env.triggerHumanAction(rx, rz, 'cheer', 1.6);
          this.releaseCaughtNpc(npc, rx, rz);
        }
        continue;
      }

      // Swimming / panicking AI
      npc.wanderTimer -= dt;
      let scared = false;
      for (const h of this.hazards) {
        if (h.state === 'telegraph' || h.state === 'plunge') {
          const dx = npc.mesh.position.x - h.targetX;
          const dy = npc.mesh.position.y - h.targetY;
          const dz = npc.mesh.position.z;
          if (Math.hypot(dx, dy) < h.radius + 2.5 && Math.abs(dz) < 3.5) {
            scared = true;
            npc.targetX = THREE.MathUtils.clamp(npc.mesh.position.x + Math.sign(dx || 1) * 3.0, BOUNDS.minX, BOUNDS.maxX);
            npc.targetY = THREE.MathUtils.clamp(npc.mesh.position.y + Math.sign(dy || 1) * 1.5, BOUNDS.minY, BOUNDS.maxY);
            break;
          }
        }
      }
      npc.state = scared ? 'panic' : 'swimming';

      if (!scared && npc.wanderTimer <= 0) {
        npc.wanderTimer = 1.6 + Math.random() * 2.4;
        npc.targetX = BOUNDS.minX + 0.5 + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 1.0);
        npc.targetY = BOUNDS.minY + 0.35 + Math.random() * (BOUNDS.maxY - BOUNDS.minY - 0.7);
      }

      const steerSpd = scared ? 5.6 : 2.1;
      npc.vx = THREE.MathUtils.lerp(npc.vx, THREE.MathUtils.clamp((npc.targetX - npc.mesh.position.x) * 1.6, -steerSpd, steerSpd), dt * 4.5);
      npc.vy = THREE.MathUtils.lerp(npc.vy, THREE.MathUtils.clamp((npc.targetY - npc.mesh.position.y) * 1.6, -steerSpd, steerSpd), dt * 4.5);

      npc.mesh.position.x = THREE.MathUtils.clamp(npc.mesh.position.x + npc.vx * dt, BOUNDS.minX, BOUNDS.maxX);
      npc.mesh.position.y = THREE.MathUtils.clamp(npc.mesh.position.y + npc.vy * dt + Math.sin(this.time * 2.4 + npc.swimPhase) * 0.2 * dt, BOUNDS.minY, BOUNDS.maxY);
      npc.mesh.position.z += fwdSpeed * 0.22 * dt;

      npc.mesh.rotation.z = THREE.MathUtils.lerp(npc.mesh.rotation.z, -npc.vx * 0.08, dt * 8);
      npc.mesh.rotation.y = THREE.MathUtils.lerp(npc.mesh.rotation.y, -npc.vx * 0.07, dt * 8);
      animateShrimp(npc.mesh, this.time + npc.swimPhase, scared ? 2.1 : 1.0, 0);

      if (npc.mesh.position.z > 6.5) {
        npc.mesh.position.z = -28 - Math.random() * 5;
        npc.mesh.position.x = BOUNDS.minX + 0.6 + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 1.2);
      }
    }
  }

  updateBackgroundCaptures(dt) {
    for (let i = this.bgCaptures.length - 1; i >= 0; i--) {
      const bc = this.bgCaptures[i];
      if (!bc.targetNpc || (bc.state === 'plunge' && bc.targetNpc.state === 'caught')) {
        this.worldGroup.remove(bc.mesh);
        this.bgCaptures.splice(i, 1);
        continue;
      }

      if (bc.state === 'plunge') {
        bc.tx = bc.targetNpc.mesh.position.x;
        bc.ty = bc.targetNpc.mesh.position.y;
        bc.tz = bc.targetNpc.mesh.position.z;
        bc.mesh.position.x = THREE.MathUtils.lerp(bc.mesh.position.x, bc.tx, Math.min(1, dt * 8));
        bc.mesh.position.z = bc.tz;
        bc.mesh.position.y = Math.max(bc.ty, bc.mesh.position.y - 16 * dt);
        if (bc.mesh.position.y <= bc.ty + 0.12) {
          bc.state = 'grab';
          bc.holdTimer = 0.2;
          bc.targetNpc.state = 'caught';
          bc.targetNpc.caughtBy = bc.mesh;
          bc.targetNpc.screamDone = false;
          this.env.spawnSurfaceRipple(bc.tx, bc.tz, 0xe0f8ff);
        }
      } else if (bc.state === 'grab') {
        bc.holdTimer -= dt;
        if (bc.holdTimer <= 0) {
          bc.state = 'hoist';
          this.env.triggerHumanAction(bc.tx, bc.tz, 'cheer', 1.8);
        }
      } else if (bc.state === 'hoist') {
        bc.mesh.position.y += 8.5 * dt;
        if (bc.mesh.position.y > 9.5) {
          if (bc.targetNpc && this.npcShrimps.includes(bc.targetNpc)) {
            this.releaseCaughtNpc(bc.targetNpc, bc.mesh.position.x, bc.mesh.position.z);
          }
          this.worldGroup.remove(bc.mesh);
          this.bgCaptures.splice(i, 1);
        }
      }
    }
  }

  rewardDodge(isNearMiss, pos) {
    this.dodges += 1;
    this.combo += 1;
    this.comboTimer = 4.2;

    if (isNearMiss) {
      this.nearMisses += 1;
      const bonus = this.shrimp.nearMissBonus * (1 + (this.upgrades.danger_sense || 0) * 0.6);
      const xpGain = Math.round(18 * bonus);
      this.gainXP(xpGain, pos);
      this.gainCoins(Math.round(3 * bonus), pos);
      sound.playNearMiss();
      this.floatText(this.pos, `極限閃避! +${xpGain}XP`, 'dodge');
      this.cb.onScreenFx('fx-dodge');
      setTimeout(() => {
        if (this.mode === 'playing') this.cb.onScreenFx('');
      }, 220);
      if (this.boss) this.damageBoss(18);
    } else {
      this.gainXP(7, pos);
    }
  }

  updateCollectibles(dt, fwdSpeed) {
    const magnetR = 2.6 * (1 + (this.upgrades.magnet || 0) * 0.45) * (this.magnetBoostTimer > 0 ? 3.5 : 1.0);
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.mesh.rotation.y += dt * 3.0;
      if (c.magnetized && this.runMode !== 'chef') {
        c.mesh.position.lerp(this.pos, Math.min(1, dt * 11));
      } else {
        c.mesh.position.z += fwdSpeed * dt;
        c.mesh.position.y += Math.sin(this.time * 3.5 + c.bobPhase) * 0.35 * dt;
        if (this.runMode !== 'chef' && c.mesh.position.distanceTo(this.pos) < magnetR) {
          c.magnetized = true;
        }
      }

      if (this.runMode !== 'chef' && c.mesh.position.distanceTo(this.pos) < 1.05) {
        if (c.type === 'xp') {
          const g = this.gainXP(12, c.mesh.position);
          this.floatText(c.mesh.position, `+${g} XP`, 'xp');
          sound.playXP();
        } else if (c.type === 'coin') {
          this.gainCoins(5, c.mesh.position);
        } else if (c.type === 'heal') {
          const heal = Math.round(this.maxHp * 0.24);
          this.hp = Math.min(this.maxHp, this.hp + heal);
          this.floatText(c.mesh.position, `+${heal} HP`, 'heal');
          sound.playHeal();
        } else if (c.type === 'counter' && this.boss) {
          this.spawnBeamFX(this.pos, this.boss.mesh.position, 0xffea55);
          this.damageBoss(115 + (this.level - 1) * 14);
        } else if (c.type === 'power_star') {
          this.starTimer = 4.5;
          this.invulnTimer = Math.max(this.invulnTimer, 4.5);
          sound.playPowerup('power_star');
          this.spawnRingFX(this.pos, 0xffe033, 5.2, 0.48);
          this.floatText(this.pos, '⚡ 狂暴無敵 4.5s!', 'dodge');
        } else if (c.type === 'power_freeze') {
          this.freezeTimer = 3.8;
          sound.playPowerup('power_freeze');
          this.spawnRingFX(this.pos, 0x8ef6ff, 6.2, 0.55);
          this.floatText(this.pos, '❄️ 全場凍結 3.8s!', 'shield');
        } else if (c.type === 'power_magnet') {
          this.magnetBoostTimer = 6.0;
          this.magnetizeAllCollectibles();
          sound.playPowerup('power_magnet');
          this.spawnRingFX(this.pos, 0x38e8ff, 5.5, 0.45);
          this.floatText(this.pos, '🧲 全場磁吸 6s!', 'xp');
        } else if (c.type === 'power_garlic') {
          this.garlicTimer = 6.0;
          this.garlicTick = 0.1;
          sound.playPowerup('power_garlic');
          this.spawnRingFX(this.pos, 0x4df0a0, 5.2, 0.45);
          this.floatText(this.pos, '🧄 蒜泥護身 6s!', 'heal');
        }
        this.worldGroup.remove(c.mesh);
        this.collectibles.splice(i, 1);
        continue;
      }

      if (c.mesh.position.z > 8.5) {
        this.worldGroup.remove(c.mesh);
        this.collectibles.splice(i, 1);
      }
    }
  }

  updateAllies(dt) {
    for (let i = this.allies.length - 1; i >= 0; i--) {
      const a = this.allies[i];
      a.life -= dt;
      animateShrimp(a.mesh, this.time + i, 2.0, 0);

      let target = null;
      if (this.mode === 'captured') {
        target = this.pos.clone();
      } else if (this.boss) {
        target = this.boss.mesh.position.clone();
      } else if (this.hazards.length > 0) {
        target = new THREE.Vector3(this.hazards[0].targetX, this.hazards[0].targetY, 0);
      } else {
        target = new THREE.Vector3(this.pos.x + a.offsetX, this.pos.y + a.offsetY, -12);
      }

      const dir = target.clone().sub(a.mesh.position);
      const dist = dir.length();
      if (dist > 0.35) {
        dir.normalize();
        a.mesh.position.addScaledVector(dir, a.speed * dt);
        a.mesh.lookAt(target);
        a.mesh.rotateY(Math.PI);
      }

      if (!a.shouted && dist < 4.5) {
        a.shouted = true;
        this.floatText(a.mesh.position, a.shoutText, 'ally');
      }

      if (this.boss && !a.hitBossDone && dist < 2.2) {
        a.hitBossDone = true;
        this.damageBoss(38 * this.allyPower);
        a.life = Math.min(a.life, 0.25);
      }

      // Allies break nearby threats
      for (let hi = this.hazards.length - 1; hi >= 0; hi--) {
        const h = this.hazards[hi];
        if (h.state === 'captured_tool') continue;
        const hd = Math.hypot(h.targetX - a.mesh.position.x, h.targetY - a.mesh.position.y);
        if (hd < 1.25 && Math.abs((h.mesh ? h.mesh.position.z : 0) - a.mesh.position.z) < 2.2) {
          this.destroyHazard(hi, true);
          break;
        }
      }

      if (a.life <= 0) {
        this.worldGroup.remove(a.mesh);
        this.allies.splice(i, 1);
      }
    }
  }

  updateEffects(dt) {
    for (let i = this.fxRings.length - 1; i >= 0; i--) {
      const r = this.fxRings[i];
      r.age += dt;
      const pct = r.age / r.dur;
      r.mesh.scale.setScalar(0.5 + pct * r.maxScale);
      r.mesh.material.opacity = Math.max(0, 1 - pct);
      if (pct >= 1) {
        this.worldGroup.remove(r.mesh);
        this.fxRings.splice(i, 1);
      }
    }
    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.age += dt;
      b.mesh.material.opacity = Math.max(0, 1 - b.age / b.dur);
      if (b.age >= b.dur) {
        this.worldGroup.remove(b.mesh);
        this.beams.splice(i, 1);
      }
    }
    for (let i = this.decoys.length - 1; i >= 0; i--) {
      const d = this.decoys[i];
      d.age += dt;
      d.mesh.position.y += dt * 1.4;
      d.mesh.rotation.y += dt * 5;
      if (d.age >= d.dur) {
        this.worldGroup.remove(d.mesh);
        this.decoys.splice(i, 1);
      }
    }
  }

  // --- AI Battle Royale (7 Rival Shrimps) & Smart Chef AI ---
  initAiRivals(count = 7) {
    this.aiRivals = [];
    const pool = [...AI_RIVAL_PROFILES].sort(() => Math.random() - 0.5);
    const chosen = pool.slice(0, count);

    chosen.forEach((prof, idx) => {
      const sh = getShrimpById(prof.speciesId);
      const isChef = this.runMode === 'chef';
      const isBattle = this.runMode === 'battle';
      const mesh = createShrimpMesh(prof.speciesId, isChef ? 0.94 : 0.84, prof.accessoryId);
      const spreadX = -4.6 + (idx / Math.max(1, count - 1)) * 9.2;
      const y = 1.4 + (idx % 3) * 1.15;
      const z = (Math.random() - 0.5) * 0.6;
      mesh.position.set(spreadX, y, z);
      this.worldGroup.add(mesh);

      const aiHp = isBattle
        ? sh.stats.hp + 55 + this.stageIdx * 10
        : sh.stats.hp + 15 + (isChef ? this.stageIdx * 8 : 0);
      this.aiRivals.push({
        id: `ai_${idx}`,
        name: prof.name,
        speciesId: prof.speciesId,
        personality: prof.personality,
        mesh,
        pos: new THREE.Vector3(spreadX, y, z),
        vel: new THREE.Vector2(0, 0),
        kbX: 0,
        kbY: 0,
        hp: aiHp,
        maxHp: aiHp,
        speed: isBattle
          ? sh.stats.speed * (1.0 + Math.random() * 0.16)
          : sh.stats.speed * (0.86 + Math.random() * 0.14),
        state: 'alive', // alive | captured | eliminated
        wanderTimer: 0.6 + Math.random() * 1.5,
        targetX: spreadX,
        targetY: y,
        skillCd: isBattle ? 4.5 + Math.random() * 3.5 : 7 + Math.random() * 5,
        invulnTimer: 1.5,
        slowTimer: 0,
        starTimer: 0,
        lastPushedByPlayer: 0,
        capture: null,
        phase: Math.random() * Math.PI * 2,
      });
    });
  }

  pushRivals(originPos, radius, force, dmg = 0) {
    if (this.runMode !== 'battle') return;
    for (const ai of this.aiRivals) {
      if (ai.state === 'eliminated' || ai.state === 'captured') continue;
      const dx = ai.pos.x - originPos.x;
      const dy = ai.pos.y - originPos.y;
      const dist = Math.hypot(dx, dy);
      if (dist < radius && dist > 0.01) {
        const falloff = 1 - dist / radius * 0.4;
        ai.kbX += (dx / dist) * force * falloff;
        ai.kbY += (dy / dist) * force * falloff;
        ai.lastPushedByPlayer = 4.2;
        if (dmg > 0) this.damageAiRival(ai, dmg, 'sabotage');
        this.floatText(ai.pos, '💥 撞飛!', 'dodge');
      }
    }
  }

  damageAiRival(ai, amount, causeKind) {
    if (ai.state === 'eliminated' || ai.starTimer > 0) return;
    ai.hp = Math.max(0, ai.hp - Math.round(amount));
    ai.invulnTimer = Math.max(ai.invulnTimer, 0.55);
    this.floatText(ai.pos, `-${Math.round(amount)}`, 'npc');
    if (ai.hp <= 0) {
      this.eliminateAiRival(ai, causeKind);
    }
  }

  captureAiRival(ai, hazard) {
    if (ai.state !== 'alive') return;
    ai.state = 'captured';
    ai.capture = {
      toolKind: hazard.kind,
      hazardMesh: hazard.mesh,
      hoistProgress: 0,
      escapeProgress: 0,
      wiggleTimer: 0.28 + Math.random() * 0.25,
      hoistSpeed: 22 + this.stageIdx * 1.4,
      startPos: ai.pos.clone(),
    };
    const shouts = ['救命!!', '撞我幹嘛!!', '放開我!!', '我還沒吃夠!!'];
    this.floatText(ai.pos, shouts[Math.floor(Math.random() * shouts.length)], 'npc');
    if (this.runMode === 'chef') sound.playCaptureSnap();
  }

  eliminateAiRival(ai, causeKind) {
    if (ai.state === 'eliminated') return;
    ai.state = 'eliminated';
    this.worldGroup.remove(ai.mesh);
    this.env.spawnSurfaceRipple(ai.pos.x, ai.pos.z, 0xffc8a8);
    this.env.triggerHumanAction(ai.pos.x, ai.pos.z, 'cheer', 1.8);

    const aliveRivals = this.aiRivals.filter((a) => a.state !== 'eliminated').length;

    if (this.runMode === 'chef') {
      const chefCauseMap = {
        chili_oil: ['thai_sauce', 'three_cup'],
        heater_rod: ['grilled', 'tempura'],
        crab_ambush: ['salt_baked', 'garlic_steam'],
      };
      const themedIds = chefCauseMap[causeKind];
      const dish = themedIds
        ? getEndingById(themedIds[Math.floor(Math.random() * themedIds.length)])
        : ENDINGS[Math.floor(Math.random() * ENDINGS.length)];
      const isNewDish = unlockEnding(dish.id);
      if (isNewDish) {
        this.floatText(ai.pos, '✨ 新圖鑑！', 'escape');
      }
      this.chefCaught += 1;
      this.chefCombo += 1;
      this.chefComboTimer = 9.0;
      const earn = Math.round((35 + (this.chefCombo - 1) * 12) * this.coinMult);
      this.gainCoins(earn, ai.pos);
      this.chefEnergy = Math.min(this.chefMaxEnergy, this.chefEnergy + 15);
      sound.playCoin();
      if (this.cb.onKillFeed) {
        this.cb.onKillFeed(`🍽️ 【${ai.name}】上桌：「${dish.title}」！+${earn}🪙`, this.chefCombo >= 2);
      }
      if (aliveRivals === 0 && this.mode === 'playing') {
        this.triggerChefResult(true);
      }
      return;
    }

    const aliveCount = aliveRivals + 1;
    const dish = ENDINGS[Math.floor(Math.random() * ENDINGS.length)];
    const isSabotage = ai.lastPushedByPlayer > 0;

    if (isSabotage) {
      this.battleKills += 1;
      this.gainCoins(35, ai.pos);
      this.gainXP(45, ai.pos);
      this.floatText(this.pos, '😈 陷害成功! +35🪙', 'escape');
      if (this.cb.onKillFeed) {
        this.cb.onKillFeed(`😈 你把【${ai.name}】坑進陷阱變成「${dish.title}」！（剩 ${aliveCount} 隻）`, true);
      }
    } else {
      if (this.cb.onKillFeed) {
        this.cb.onKillFeed(`🔥 【${ai.name}】變成「${dish.title}」淘汰！（剩 ${aliveCount} 隻）`, false);
      }
    }

    // Sudden Death when <= 4 shrimps remain
    if (aliveCount <= 4 && aliveCount > 1 && !this.suddenDeath) {
      this.activateSuddenDeath();
    }

    // Champion Victory!
    if (aliveCount === 1 && (this.mode === 'playing' || this.mode === 'captured')) {
      this.triggerBattleVictory();
    }
  }

  triggerChefResult(won) {
    this.mode = 'victory';
    this.resetPlayerVisuals();
    this.env.setBossMood(false);
    this.env.setEventMood(null);
    this.cb.onScreenFx('');
    this.cb.onCapture(null);

    const elapsed = Math.max(1, Math.floor(75 - this.timeLeft));
    const bonusCoins = won
      ? Math.round((280 + this.stageIdx * 65 + Math.ceil(this.timeLeft) * 4) * this.coinMult)
      : 0;
    this.runCoins += bonusCoins;
    addCoins(this.runCoins);
    recordChefResult({ won, caught: this.chefCaught, elapsed });
    sound.setBgmTrack('none');
    if (won) sound.playVictory();
    else sound.playEndingJingle();

    this.cb.onVictory({
      isChefResult: true,
      isChefWin: won,
      chefCaught: this.chefCaught,
      chefTotal: this.chefTotal,
      stageName: this.stage.name,
      hasNextStage: false,
      stats: {
        time: elapsed,
        timeLeft: Math.ceil(this.timeLeft),
        caught: this.chefCaught,
        total: this.chefTotal,
        bonusCoins,
        coins: this.runCoins,
      },
    });
  }

  activateSuddenDeath() {
    this.suddenDeath = true;
    sound.setBgmTrack('boss', { stageIdx: this.stageIdx, enraged: true });
    this.env.setBossMood(true);
    const lines = CHEF_TAUNTS.final;
    if (this.cb.onChefTaunt) this.cb.onChefTaunt(lines[Math.floor(Math.random() * lines.length)]);
  }

  updateSmartChefAI(dt) {
    this.chefPunishCd = Math.max(0, this.chefPunishCd - dt);
    if (!this.suddenDeath && this.runTime >= 45) {
      this.activateSuddenDeath();
    }

    // Punish player immediately after using their skill!
    if (this.chefPunishDelay > 0) {
      this.chefPunishDelay -= dt;
      if (this.chefPunishDelay <= 0 && this.freezeTimer <= 0) {
        const px = this.pos.x + this.vel.x * 0.48;
        const py = this.pos.y + this.vel.y * 0.48;
        this.spawnHazardAt('scoop_net', px, py, 0.58);
        this.spawnHazardAt('chili_oil', px - 1.5, py, 0.72);
        this.spawnHazardAt('heater_rod', px + 1.5, py, 0.76);
        const lines = CHEF_TAUNTS.punish;
        if (this.cb.onChefTaunt) this.cb.onChefTaunt(lines[Math.floor(Math.random() * lines.length)]);
      }
    }

    if (this.freezeTimer > 0) return;
    this.chefAiTimer -= dt;
    if (this.chefAiTimer > 0) return;
    this.chefAiTimer = this.suddenDeath ? 1.95 : 3.1;

    // Pick target (78% player, 22% random alive AI rival)
    const alive = this.aiRivals.filter((a) => a.state === 'alive');
    const targetPlayer = alive.length === 0 || Math.random() < 0.78;
    const tx = targetPlayer ? this.pos.x : alive[Math.floor(Math.random() * alive.length)].pos.x;
    const ty = targetPlayer ? this.pos.y : alive[Math.floor(Math.random() * alive.length)].pos.y;
    const vx = targetPlayer ? this.vel.x : 0;
    const vy = targetPlayer ? this.vel.y : 0;

    const roll = Math.random();
    if (roll < 0.4) {
      // Lead aiming directly ahead of velocity!
      this.spawnHazardAt(
        Math.random() < 0.5 ? 'scoop_net' : 'tongs',
        tx + vx * 0.78,
        ty + vy * 0.78,
        this.suddenDeath ? 0.54 : 0.7
      );
      if (this.suddenDeath) {
        // Cut off the retreat path during sudden death
        this.spawnHazardAt('tongs', tx - vx * 0.35, ty - vy * 0.25, 0.68);
      }
      if (targetPlayer && this.cb.onChefTaunt) {
        this.cb.onChefTaunt(CHEF_TAUNTS.lead[Math.floor(Math.random() * CHEF_TAUNTS.lead.length)]);
      }
    } else if (roll < 0.76) {
      // Pincer trap: damage bomb on one side + net on the other (+ center chopsticks in sudden death)!
      const side = Math.random() < 0.5 ? -1 : 1;
      const bomb = ['chili_oil', 'salt_bomb', 'heater_rod'][Math.floor(Math.random() * 3)];
      this.spawnHazardAt(bomb, tx + side * 1.6, ty, 0.72);
      this.spawnHazardAt(Math.random() < 0.5 ? 'scoop_net' : 'hand', tx - side * 1.5, ty, 0.72);
      if (this.suddenDeath) {
        this.spawnHazardAt('chopsticks', tx, ty + (Math.random() - 0.5) * 1.2, 0.76);
      }
      if (targetPlayer && this.cb.onChefTaunt) {
        this.cb.onChefTaunt(CHEF_TAUNTS.pincer[Math.floor(Math.random() * CHEF_TAUNTS.pincer.length)]);
      }
    } else {
      // Sweep + crab ambush + fast chopsticks!
      this.spawnHazardAt(this.suddenDeath ? 'sweeping_net' : (Math.random() < 0.55 ? 'sweeping_net' : 'crab_ambush'), tx, ty);
      if (this.suddenDeath) {
        this.spawnHazardAt('crab_ambush', tx + (Math.random() < 0.5 ? -1.8 : 1.8), ty);
      }
      this.spawnHazardAt('chopsticks', tx, ty + (Math.random() - 0.5) * 1.5, 0.72);
      if (this.cb.onChefTaunt) {
        this.cb.onChefTaunt(CHEF_TAUNTS.sweep[Math.floor(Math.random() * CHEF_TAUNTS.sweep.length)]);
      }
    }
  }

  updateAiRivals(dt) {
    for (const ai of this.aiRivals) {
      if (ai.state === 'eliminated') continue;
      ai.invulnTimer = Math.max(0, ai.invulnTimer - dt);
      ai.slowTimer = Math.max(0, ai.slowTimer - dt);
      ai.starTimer = Math.max(0, ai.starTimer - dt);
      ai.lastPushedByPlayer = Math.max(0, ai.lastPushedByPlayer - dt);
      ai.skillCd = Math.max(0, ai.skillCd - dt);

      if (ai.state === 'captured' && ai.capture) {
        const c = ai.capture;
        c.hoistProgress += c.hoistSpeed * dt;
        c.wiggleTimer -= dt;
        if (c.wiggleTimer <= 0) {
          c.wiggleTimer = 0.25 + Math.random() * 0.2;
          c.escapeProgress += (this.runMode === 'battle' ? 14 : 11) + Math.random() * 9;
        }
        ai.pos.y = THREE.MathUtils.lerp(c.startPos.y, 6.2, c.hoistProgress / 100);
        ai.mesh.position.set(ai.pos.x + Math.sin(this.time * 26) * 0.14, ai.pos.y, ai.pos.z);
        ai.mesh.rotation.z = Math.sin(this.time * 28) * 0.55;
        animateShrimp(ai.mesh, this.time + ai.phase, 2.3, 1);

        if (c.escapeProgress >= 100) {
          ai.state = 'alive';
          ai.capture = null;
          ai.invulnTimer = 1.6;
          ai.pos.y = Math.min(ai.pos.y, 3.8);
          const msg = this.runMode === 'chef'
            ? SHRIMP_TAUNTS[Math.floor(Math.random() * SHRIMP_TAUNTS.length)]
            : `${ai.name}掙脫!`;
          this.floatText(ai.pos, msg, 'npc');
        } else if (c.hoistProgress >= 100) {
          this.eliminateAiRival(ai, c.toolKind);
          continue;
        }
      } else {
        // AI Steering Brain
        ai.wanderTimer -= dt;
        let goalX = ai.targetX;
        let goalY = ai.targetY;
        let urgent = false;

        // 1. Dodge nearest telegraphing warning ring (and oncoming traps in Battle Mode!)
        const isBattleAi = this.runMode === 'battle';
        const dodgePad = isBattleAi ? 2.05 : 1.55;
        for (const h of this.hazards) {
          if (h.state === 'telegraph' || h.state === 'plunge') {
            const dx = ai.pos.x - h.targetX;
            const dy = ai.pos.y - h.targetY;
            const d = Math.hypot(dx, dy);
            if (d < h.radius + dodgePad) {
              urgent = true;
              const ang = Math.atan2(dy || 0.2, dx || 0.2);
              goalX = THREE.MathUtils.clamp(ai.pos.x + Math.cos(ang) * 3.2, BOUNDS.minX, BOUNDS.maxX);
              goalY = THREE.MathUtils.clamp(ai.pos.y + Math.sin(ang) * 2.4, BOUNDS.minY, BOUNDS.maxY);
              break;
            }
          } else if (isBattleAi && h.isOncoming && h.mesh && h.mesh.position.z > -12 && h.mesh.position.z < 2) {
            const dx = ai.pos.x - h.mesh.position.x;
            const dy = ai.pos.y - h.mesh.position.y;
            if (Math.hypot(dx, dy) < h.radius + 1.75) {
              urgent = true;
              const ang = Math.atan2(dy || 0.25, dx || 0.25);
              goalX = THREE.MathUtils.clamp(ai.pos.x + Math.cos(ang) * 3.4, BOUNDS.minX, BOUNDS.maxX);
              goalY = THREE.MathUtils.clamp(ai.pos.y + Math.sin(ang) * 2.4, BOUNDS.minY, BOUNDS.maxY);
              break;
            }
          }
        }

        // 2. Greedy personality chases collectibles & field power-ups!
        if (!urgent && (ai.personality === 'greedy' || ai.hp < ai.maxHp * 0.5)) {
          let bestC = null;
          let bestD = 7.5;
          for (const c of this.collectibles) {
            if (Math.abs(c.mesh.position.z) > 6.5) continue;
            const isPu = c.type.startsWith('power_') || c.type === 'heal';
            const d = Math.hypot(c.mesh.position.x - ai.pos.x, c.mesh.position.y - ai.pos.y) * (isPu ? 0.55 : 1);
            if (d < bestD) {
              bestD = d;
              bestC = c;
            }
          }
          if (bestC) {
            goalX = bestC.mesh.position.x;
            goalY = bestC.mesh.position.y;
          }
        }

        // 3. Bully personality nudges toward player or other shrimps to sabotage them!
        if (this.runMode === 'battle' && !urgent && ai.personality === 'bully' && Math.hypot(this.pos.x - ai.pos.x, this.pos.y - ai.pos.y) < 6.2) {
          goalX = this.pos.x;
          goalY = this.pos.y;
        }

        if (!urgent && ai.wanderTimer <= 0) {
          ai.wanderTimer = 1.1 + Math.random() * 1.8;
          ai.targetX = BOUNDS.minX + 0.6 + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 1.2);
          ai.targetY = BOUNDS.minY + 0.35 + Math.random() * (BOUNDS.maxY - BOUNDS.minY - 0.7);
        }

        const spd = ai.speed * (ai.slowTimer > 0 ? 0.52 : 1.0) * (ai.starTimer > 0 ? 1.35 : 1.0);
        const dxG = goalX - ai.pos.x;
        const dyG = goalY - ai.pos.y;
        const dG = Math.hypot(dxG, dyG) || 1;
        const steerRate = isBattleAi ? 9.5 : 6;
        ai.vel.x = THREE.MathUtils.lerp(ai.vel.x, (dxG / dG) * spd, dt * steerRate);
        ai.vel.y = THREE.MathUtils.lerp(ai.vel.y, (dyG / dG) * spd, dt * steerRate);

        // Apply knockback decay (+ drunk wobble during Beer Spill event)
        const drunkWobble = this.activeEvent && this.activeEvent.id === 'beer_spill'
          ? Math.sin(this.time * 4.2 + ai.phase) * 2.2
          : 0;
        ai.pos.x = THREE.MathUtils.clamp(ai.pos.x + (ai.vel.x + ai.kbX + drunkWobble) * dt, BOUNDS.minX, BOUNDS.maxX);
        ai.pos.y = THREE.MathUtils.clamp(ai.pos.y + (ai.vel.y + ai.kbY) * dt, BOUNDS.minY, BOUNDS.maxY);
        ai.kbX *= Math.max(0, 1 - dt * 5.2);
        ai.kbY *= Math.max(0, 1 - dt * 5.2);

        // AI grabs nearby power-ups / heals!
        for (let ci = this.collectibles.length - 1; ci >= 0; ci--) {
          const c = this.collectibles[ci];
          if (c.mesh.position.distanceTo(ai.pos) < 1.0) {
            if (c.type === 'heal') {
              ai.hp = Math.min(ai.maxHp, ai.hp + 28);
            } else if (c.type === 'power_star') {
              ai.starTimer = 3.8;
              this.floatText(ai.pos, `${ai.name}搶到無敵!`, 'npc');
            } else if (c.type !== 'xp' && c.type !== 'coin') {
              continue;
            }
            this.worldGroup.remove(c.mesh);
            this.collectibles.splice(ci, 1);
          }
        }

        // Body-check collision with Player (Heavy Sabotage!)
        if (this.runMode === 'battle' && this.mode === 'playing') {
          const pdx = ai.pos.x - this.pos.x;
          const pdy = ai.pos.y - this.pos.y;
          const pd = Math.hypot(pdx, pdy);
          if (pd < 1.24 && pd > 0.01) {
            const nx = pdx / pd;
            const ny = pdy / pd;
            const pSpd = Math.hypot(this.vel.x, this.vel.y) + (this.dashTimer > 0 || this.starTimer > 0 ? 12 : 0);
            const aSpd = Math.hypot(ai.vel.x, ai.vel.y) + (ai.starTimer > 0 ? 12 : 0);
            if (pSpd >= aSpd) {
              ai.kbX += nx * (9.5 + (this.dashTimer > 0 || this.starTimer > 0 ? 6 : 0));
              ai.kbY += ny * 7.2;
              ai.lastPushedByPlayer = 4.2;
              this.pos.x = THREE.MathUtils.clamp(this.pos.x - nx * 0.14, BOUNDS.minX, BOUNDS.maxX);
              this.shakeAmt = Math.max(this.shakeAmt, 0.16);
              if (this.starTimer > 0) this.damageAiRival(ai, 18, 'sabotage');
            } else if (this.invulnTimer <= 0 && (ai.personality === 'bully' || ai.starTimer > 0)) {
              this.vel.x -= nx * 13.5;
              this.vel.y -= ny * 9.0;
              this.takeDirectDamage(8 + this.stageIdx * 0.8, 'sabotage', {
                label: `💥 被${ai.name}猛撞!`,
                fxColor: 0xff6b6b,
              });
            }
          }
        }

        // AI periodic shove skill (tries to push player into nearby telegraph rings!)
        if (this.runMode === 'battle' && ai.skillCd <= 0 && Math.hypot(ai.pos.x - this.pos.x, ai.pos.y - this.pos.y) < 4.2) {
          ai.skillCd = 5.2 + Math.random() * 3.0;
          this.spawnRingFX(ai.pos, 0xff9f43, 3.8, 0.32);
          if (this.invulnTimer <= 0 && this.mode === 'playing') {
            let sx = this.pos.x - ai.pos.x;
            let sy = this.pos.y - ai.pos.y;
            const nearRing = this.hazards.find(
              (h) => (h.state === 'telegraph' || h.state === 'plunge') && Math.hypot(h.targetX - this.pos.x, h.targetY - this.pos.y) < 4.8
            );
            if (nearRing) {
              sx = nearRing.targetX - this.pos.x;
              sy = nearRing.targetY - this.pos.y;
            }
            const sd = Math.hypot(sx, sy) || 1;
            this.vel.x += (sx / sd) * 14.5;
            this.vel.y += (sy / sd) * 10.5;
            this.floatText(this.pos, `😈 ${ai.name}推你進陷阱!`, 'damage');
          }
        }

        ai.mesh.position.copy(ai.pos);
        ai.mesh.rotation.z = THREE.MathUtils.lerp(ai.mesh.rotation.z, -ai.vel.x * 0.06, dt * 8);
        ai.mesh.rotation.y = THREE.MathUtils.lerp(ai.mesh.rotation.y, -ai.vel.x * 0.05, dt * 8);
        ai.mesh.visible = !(ai.invulnTimer > 0 && Math.floor(this.time * 16) % 2 === 0);
        animateShrimp(ai.mesh, this.time + ai.phase, ai.starTimer > 0 ? 2.1 : 1.15, 0);
      }
    }

    this.pushBattleTags();
  }

  pushBattleTags() {
    if (!this.cb.onRivalTags) return;
    const tags = [];
    for (const ai of this.aiRivals) {
      if (ai.state === 'eliminated') continue;
      const scr = this.projectToScreen(new THREE.Vector3(ai.pos.x, ai.pos.y + 0.9, ai.pos.z));
      tags.push({
        id: ai.id,
        name: this.runMode === 'chef' && ai.state === 'captured' ? `⬆️ 點擊猛拉！${ai.name}` : ai.name,
        x: scr.x,
        y: scr.y,
        hpPct: Math.max(0, Math.round((ai.hp / ai.maxHp) * 100)),
        personality: ai.personality,
        state: ai.state,
      });
    }

    if (this.runMode !== 'chef') {
      const pScr = this.projectToScreen(new THREE.Vector3(this.pos.x, this.pos.y + 1.38, this.pos.z));
      tags.push({
        id: 'player_self',
        isPlayer: true,
        name: this.mode === 'captured' ? '🆘 你（快掙脫!）' : '⭐ 你',
        x: pScr.x,
        y: pScr.y,
        hpPct: Math.max(0, Math.round((this.hp / this.maxHp) * 100)),
        personality: 'player',
        state: this.mode === 'captured' ? 'captured' : 'alive',
      });
    }

    this.cb.onRivalTags(tags);
  }

  pushHud() {
    const aliveRivals = (this.runMode === 'battle' || this.runMode === 'chef')
      ? this.aiRivals.filter((a) => a.state !== 'eliminated').length
      : 0;
    this.cb.onHud({
      runMode: this.runMode,
      aliveCount: this.runMode === 'battle' ? aliveRivals + 1 : aliveRivals,
      battleTotal: this.battleTotal,
      battleKills: this.battleKills,
      chefEnergy: this.chefEnergy,
      chefMaxEnergy: this.chefMaxEnergy,
      chefSelectedTool: this.chefSelectedTool,
      chefToolCds: { ...this.chefToolCds },
      chefCaught: this.chefCaught,
      chefTotal: this.chefTotal,
      chefCombo: this.chefCombo,
      shrimp: this.shrimp,
      stageName: this.stage.name,
      hp: Math.ceil(this.hp),
      maxHp: this.maxHp,
      level: this.level,
      xp: Math.floor(this.xp),
      xpNeed: this.xpNeed,
      timeLeft: this.runMode === 'battle' ? this.runTime : this.timeLeft,
      distance: Math.floor(this.distance),
      combo: this.combo,
      coins: this.runCoins,
      skillCd: this.skillCd,
      skillCdMax: this.skillCdMax,
      allyCd: this.allyCd,
      allyCdMax: this.allyCdMax,
      upgrades: this.upgrades,
      activeBuffs: [
        this.starTimer > 0 ? { icon: '⚡', label: `${this.starTimer.toFixed(1)}s` } : null,
        this.freezeTimer > 0 ? { icon: '❄️', label: `${this.freezeTimer.toFixed(1)}s` } : null,
        this.garlicTimer > 0 ? { icon: '🧄', label: `${this.garlicTimer.toFixed(1)}s` } : null,
        this.magnetBoostTimer > 0 ? { icon: '🧲', label: `${this.magnetBoostTimer.toFixed(1)}s` } : null,
        this.burnTimer > 0 ? { icon: '🔥', label: '灼燒' } : null,
        this.slowTimer > 0 ? { icon: '🧂', label: '減速' } : null,
        this.activeEvent && this.activeEvent.id === 'beer_spill' ? { icon: '🍺', label: '左右反轉' } : null,
      ].filter(Boolean),
      activeEvent: this.activeEvent ? { title: this.activeEvent.title, desc: this.activeEvent.desc, timeLeft: Math.ceil(this.activeEvent.timeLeft) } : null,
      boss: this.boss ? { name: this.boss.name, hp: this.boss.hp, maxHp: this.boss.maxHp } : null,
      isCaptured: this.mode === 'captured',
    });
  }

  // =========================================================================
  // Night-Market Random Tank Events & Dynamic Entities
  // =========================================================================

  updateTankEvents(dt) {
    if (this.activeEvent) {
      this.activeEvent.timeLeft -= dt;
      if (this.activeEvent.id === 'tour_group') {
        this.eventCoinTimer -= dt;
        if (this.eventCoinTimer <= 0) {
          this.eventCoinTimer = 0.55;
          this.spawnCollectible('coin');
        }
      } else if (this.activeEvent.id === 'kid_slap') {
        this.eventActionTimer -= dt;
        if (this.eventActionTimer <= 0) {
          this.eventActionTimer = 2.6;
          const sx = BOUNDS.minX + 1.2 + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 2.4);
          const sy = BOUNDS.minY + 0.7 + Math.random() * (BOUNDS.maxY - BOUNDS.minY - 1.4);
          this.spawnGlassSlap(sx, sy);
        }
      }
      if (this.activeEvent.timeLeft <= 0) {
        this.endTankEvent();
      }
    } else {
      this.eventCooldown -= dt;
      const canTrigger = this.runMode === 'battle' || this.timeLeft > 14;
      if (this.eventCooldown <= 0 && canTrigger) {
        const ev = TANK_EVENTS[Math.floor(Math.random() * TANK_EVENTS.length)];
        this.startTankEvent(ev);
      }
    }
  }

  startTankEvent(ev) {
    this.activeEvent = { ...ev, timeLeft: ev.duration };
    this.eventCoinTimer = 0.4;
    this.eventActionTimer = 0.8;
    this.env.setEventMood(ev.id);
    sound.playEventAlert();
    if (this.cb.onTip) {
      this.cb.onTip(`${ev.title} ${ev.desc}`, 4400);
    }
    if (ev.id === 'golden_prawn') {
      this.spawnGoldenPrawn();
    } else if (ev.id === 'bubble_geyser') {
      this.spawnBubbleGeysers();
    } else if (ev.id === 'beer_spill') {
      this.floatText(this.pos, '🍺 左右反轉！金幣x2!', 'boss');
    }
  }

  endTankEvent() {
    this.activeEvent = null;
    this.env.setEventMood(null);
    for (const g of this.geysers) {
      this.worldGroup.remove(g.mesh);
    }
    this.geysers = [];
    if (this.goldenPrawn) {
      this.worldGroup.remove(this.goldenPrawn.mesh);
      this.goldenPrawn = null;
    }
    this.eventCooldown = 19 + Math.random() * 8;
  }

  spawnGoldenPrawn() {
    if (this.goldenPrawn) {
      this.worldGroup.remove(this.goldenPrawn.mesh);
      this.goldenPrawn = null;
    }
    const mesh = createShrimpMesh('thai', 1.85, 'cape');
    mesh.traverse((o) => {
      if (o.isMesh && o.material && o.material.color) {
        o.material = o.material.clone();
        o.material.color.setHex(0xffd43b);
        if (o.material.emissive) o.material.emissive.setHex(0x6b4400);
      }
    });
    const dir = Math.random() < 0.5 ? 1 : -1;
    const pos = new THREE.Vector3(dir < 0 ? 7.2 : -7.2, 2.2 + Math.random() * 1.4, 0);
    mesh.position.copy(pos);
    this.worldGroup.add(mesh);
    this.goldenPrawn = { mesh, pos, dir, hitsLeft: 5, hitCd: 0, phase: Math.random() * Math.PI * 2 };
    this.spawnRingFX(pos, 0xffdf40, 4.8, 0.5);
  }

  spawnGlassSlap(x, y) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffd2b8,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const palm = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 12), mat);
    palm.scale.set(1.0, 1.05, 0.16);
    grp.add(palm);
    const fSpecs = [
      [-0.78, 0.85, 0.24, 0.55, 0.25],
      [-0.36, 1.25, 0.24, 0.68, 0.1],
      [0.08, 1.32, 0.25, 0.72, -0.04],
      [0.52, 1.18, 0.23, 0.62, -0.18],
      [-1.08, 0.05, 0.26, 0.52, 0.75],
    ];
    for (const [fx, fy, fr, fh, rz] of fSpecs) {
      const f = new THREE.Mesh(new THREE.CapsuleGeometry(fr, fh, 6, 8), mat);
      f.position.set(fx, fy, 0);
      f.rotation.z = rz;
      f.scale.z = 0.25;
      grp.add(f);
    }
    grp.position.set(x, y, 1.4);
    this.worldGroup.add(grp);
    this.glassSlaps.push({ mesh: grp, mat, age: 0, dur: 0.85 });

    const slapPos = new THREE.Vector3(x, y, 0);
    this.spawnRingFX(slapPos, 0xffffff, 6.2, 0.45);
    this.shakeAmt = Math.max(this.shakeAmt, 0.58);
    sound.playCaptureSnap();
    const lines = ['🖐️ 啪!! 媽媽你看大蝦子!!', '🖐️ 啪!! 賣吵啦屁孩!!'];
    this.floatText(slapPos, lines[Math.floor(Math.random() * lines.length)], 'boss');

    // Blast player and nearby AI shrimps away from the slap!
    if (this.runMode !== 'chef') {
      const pdx = this.pos.x - x;
      const pdy = this.pos.y - y;
      const pd = Math.hypot(pdx, pdy);
      if (pd < 4.6) {
        const nx = pd > 0.05 ? pdx / pd : (Math.random() < 0.5 ? -1 : 1);
        const ny = pd > 0.05 ? pdy / pd : 0.4;
        this.vel.x += nx * 13.5;
        this.vel.y += ny * 9.5;
      }
    }
    for (const ai of this.aiRivals) {
      if (ai.state !== 'alive') continue;
      const dx = ai.pos.x - x;
      const dy = ai.pos.y - y;
      const d = Math.hypot(dx, dy);
      if (d < 4.6 && d > 0.01) {
        ai.kbX += (dx / d) * 14.0;
        ai.kbY += (dy / d) * 10.0;
      }
    }
  }

  spawnBubbleGeysers() {
    for (const g of this.geysers) {
      this.worldGroup.remove(g.mesh);
    }
    this.geysers = [];
    [-2.8, 2.8].forEach((gx) => {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x62f6ff,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.92, 6.2, 16, 1, true), mat);
      mesh.position.set(gx, 3.1, 0);
      this.worldGroup.add(mesh);
      this.geysers.push({ mesh, x: gx, boostCd: 0 });
    });
  }

  updateTankEventEntities(dt) {
    // 1. Golden Giant Prawn
    if (this.goldenPrawn) {
      const gp = this.goldenPrawn;
      gp.hitCd = Math.max(0, gp.hitCd - dt);
      gp.pos.x += gp.dir * (gp.hitsLeft <= 0 ? 11.5 : 2.35) * dt;
      gp.pos.y = 2.6 + Math.sin(this.time * 2.4 + gp.phase) * 1.15;
      gp.mesh.position.copy(gp.pos);
      gp.mesh.rotation.y = gp.dir > 0 ? Math.PI * 0.48 : -Math.PI * 0.48;
      animateShrimp(gp.mesh, this.time + gp.phase, 1.8, 0);

      if (this.runMode !== 'chef' && this.mode === 'playing' && gp.hitsLeft > 0 && gp.hitCd <= 0) {
        if (Math.hypot(this.pos.x - gp.pos.x, this.pos.y - gp.pos.y) < 1.65) {
          gp.hitCd = 0.45;
          gp.hitsLeft -= 1;
          this.gainCoins(18, gp.pos);
          this.gainXP(20, gp.pos);
          this.spawnRingFX(gp.pos, 0xffdf40, 4.4, 0.38);
          for (let k = 0; k < 2; k++) {
            const c = this.spawnCollectible('coin');
            if (c) c.mesh.position.set(gp.pos.x + (Math.random() - 0.5) * 1.8, gp.pos.y + (Math.random() - 0.5) * 1.2, -3.5);
          }
          if (gp.hitsLeft <= 0) {
            this.floatText(gp.pos, '✨ 噴光閃人囉！', 'dodge');
          }
        }
      }

      if (Math.abs(gp.pos.x) > 8.2) {
        if (gp.hitsLeft > 0) {
          gp.dir = -gp.dir;
        } else {
          this.worldGroup.remove(gp.mesh);
          this.goldenPrawn = null;
        }
      }
    }

    // 2. Underwater Bubble Geysers
    for (const g of this.geysers) {
      g.boostCd = Math.max(0, g.boostCd - dt);
      g.mesh.rotation.y += dt * 4.2;
      const pulse = 1 + Math.sin(this.time * 7 + g.x) * 0.1;
      g.mesh.scale.set(pulse, 1, pulse);

      if (this.runMode !== 'chef' && this.mode === 'playing' && g.boostCd <= 0) {
        if (Math.abs(this.pos.x - g.x) < 0.95) {
          g.boostCd = 0.9;
          this.vel.y = Math.max(this.vel.y, 12.5);
          this.speedBoostTimer = Math.max(this.speedBoostTimer, 1.5);
          this.spawnRingFX(this.pos, 0x5efce8, 3.8, 0.34);
          this.floatText(this.pos, '💨 氣流衝刺！', 'dodge');
        }
      }
      for (const ai of this.aiRivals) {
        if (ai.state === 'alive' && Math.abs(ai.pos.x - g.x) < 0.9) {
          ai.kbY += 16 * dt;
        }
      }
    }

    // 3. Glass Slap Handprint Decals
    for (let i = this.glassSlaps.length - 1; i >= 0; i--) {
      const s = this.glassSlaps[i];
      s.age += dt;
      const pct = s.age / s.dur;
      s.mat.opacity = Math.max(0, 0.72 * (1 - pct));
      s.mesh.scale.setScalar(1 + pct * 0.25);
      if (pct >= 1) {
        this.worldGroup.remove(s.mesh);
        s.mat.dispose();
        this.glassSlaps.splice(i, 1);
      }
    }
  }

  // =========================================================================
  // P2P Multiplayer (Authoritative Host + 25Hz Snapshot Interpolating Client)
  // =========================================================================

  getMyMpChef() {
    if (!this.net) return null;
    return this.mpChefs.find((c) => c.peerId === this.net.myId) || null;
  }

  getMyMpShrimp() {
    if (!this.net) return null;
    return this.mpShrimps.find((s) => s.peerId === this.net.myId) || null;
  }

  startMpHost({ stageIdx = 0, players = [], duration = 75 }) {
    this.clearWorld();
    this.resetRunState();
    this.stageIdx = Math.max(0, Math.min(STAGES.length - 1, stageIdx));
    this.stage = getStageByIndex(this.stageIdx);
    this.runMode = 'mp_host';
    this.mode = 'playing';
    this.timeLeft = duration;
    this.chefRushTriggered = false;
    this.mpAutoChefTimer = 2.4;
    this.mpSnapTimer = 0;

    this.env.applyStagePalette(this.stage.palette, this.stageIdx);
    this.env.setBossMood(false);
    this.env.setEventMood(null);

    if (this.playerMesh) this.playerMesh.visible = false;
    this.shadowDisc.visible = false;
    this.shieldGroup.visible = false;

    const myId = this.net ? this.net.myId : 'host';
    const chefPlayers = players.filter((p) => p.role === 'chef').slice(0, 2);
    const shrimpPlayers = players.filter((p) => p.role !== 'chef');

    this.mpChefs = chefPlayers.map((p) => ({
      peerId: p.id,
      name: p.name || '客人',
      energy: 100,
      maxEnergy: 100,
      selectedTool: CHEF_TOOLS[0].id,
      cds: {},
      caught: 0,
      combo: 0,
      comboTimer: 0,
      reticleX: 0,
      reticleY: 2.7,
    }));

    this.mpMyRole = this.mpChefs.some((c) => c.peerId === myId) ? 'chef' : 'shrimp';

    // Build human shrimps
    this.mpShrimps = [];
    shrimpPlayers.forEach((p, idx) => {
      const sh = getShrimpById(p.speciesId || 'white');
      const mesh = createShrimpMesh(sh.id, 0.94, p.accessoryId || 'none');
      const x = -4.2 + ((idx + 0.5) / Math.max(1, Math.max(shrimpPlayers.length, 8))) * 8.4;
      const y = 1.6 + (idx % 3) * 1.1;
      mesh.position.set(x, y, 0);
      this.worldGroup.add(mesh);

      this.mpShrimps.push({
        id: `mp_${idx}`,
        peerId: p.id,
        isHuman: true,
        name: p.name || sh.name,
        speciesId: sh.id,
        accessoryId: p.accessoryId || 'none',
        personality: 'player',
        mesh,
        pos: new THREE.Vector3(x, y, 0),
        vel: new THREE.Vector2(0, 0),
        kbX: 0,
        kbY: 0,
        input: { ix: 0, iy: 0 },
        hp: sh.stats.hp + 20,
        maxHp: sh.stats.hp + 20,
        speed: sh.stats.speed * 1.04,
        skillCd: 0,
        skillCdMax: Math.max(3.5, sh.skill.cooldown),
        state: 'alive',
        invulnTimer: 1.5,
        slowTimer: 0,
        starTimer: 0,
        lastOwnerPeerId: null,
        capture: null,
        phase: Math.random() * Math.PI * 2,
      });
    });

    // Auto-fill AI shrimps up to 8 total shrimps!
    const needAi = Math.max(0, 8 - this.mpShrimps.length);
    const pool = [...AI_RIVAL_PROFILES].sort(() => Math.random() - 0.5);
    for (let i = 0; i < needAi; i++) {
      const prof = pool[i % pool.length];
      const sh = getShrimpById(prof.speciesId);
      const mesh = createShrimpMesh(prof.speciesId, 0.86, prof.accessoryId);
      const idx = this.mpShrimps.length;
      const x = -4.6 + (idx / 7) * 9.2;
      const y = 1.3 + (idx % 3) * 1.2;
      mesh.position.set(x, y, 0);
      this.worldGroup.add(mesh);

      this.mpShrimps.push({
        id: `ai_${i}`,
        peerId: null,
        isHuman: false,
        name: `${prof.name}(AI)`,
        speciesId: prof.speciesId,
        accessoryId: prof.accessoryId,
        personality: prof.personality,
        mesh,
        pos: new THREE.Vector3(x, y, 0),
        vel: new THREE.Vector2(0, 0),
        kbX: 0,
        kbY: 0,
        input: { ix: 0, iy: 0 },
        hp: sh.stats.hp + 10,
        maxHp: sh.stats.hp + 10,
        speed: sh.stats.speed * (0.86 + Math.random() * 0.14),
        skillCd: 8 + Math.random() * 4,
        skillCdMax: 10,
        wanderTimer: 0.6 + Math.random() * 1.4,
        targetX: x,
        targetY: y,
        state: 'alive',
        invulnTimer: 1.5,
        slowTimer: 0,
        starTimer: 0,
        lastOwnerPeerId: null,
        capture: null,
        phase: Math.random() * Math.PI * 2,
      });
    }

    this.chefTotal = this.mpShrimps.length;
    this.chefReticle.visible = this.mpMyRole === 'chef';
    this.chefReticleAlly.visible = this.mpMyRole === 'chef' && this.mpChefs.length > 1;
    this.playerMarkerGroup.visible = this.mpMyRole === 'shrimp';
    if (this.mpMyRole === 'chef') this.selectChefTool(CHEF_TOOLS[0].id);

    this.healTimer = 10;
    this.powerupTimer = 14;
    sound.setBgmDuck(false);
    sound.setBgmTrack('play', { stageIdx: this.stageIdx, enraged: false });
    this.cb.onScreenFx('');
    if (this.cb.onTip) {
      this.cb.onTip(
        this.mpMyRole === 'chef'
          ? `🍽️ 連線開吃！${this.mpChefs.length} 位客人 vs ${this.mpShrimps.length} 隻活蝦（${shrimpPlayers.length} 真人＋${needAi} AI），點擊水面抓光牠們！`
          : `🦐 連線逃生！對抗 ${this.mpChefs.length > 0 ? `${this.mpChefs.length} 位真人客人` : 'AI 餓肚客人'}，活到時間歸零就贏！`,
        6200
      );
    }
    this.pushMpHud();
  }

  startMpClient({ stageIdx = 0, players = [], duration = 75 }) {
    this.clearWorld();
    this.resetRunState();
    this.stageIdx = Math.max(0, Math.min(STAGES.length - 1, stageIdx));
    this.stage = getStageByIndex(this.stageIdx);
    this.runMode = 'mp_client';
    this.mode = 'playing';
    this.timeLeft = duration;
    this.mpLatestSnap = null;
    this.mpInputTimer = 0;

    this.env.applyStagePalette(this.stage.palette, this.stageIdx);
    this.env.setBossMood(false);
    this.env.setEventMood(null);

    if (this.playerMesh) this.playerMesh.visible = false;
    this.shadowDisc.visible = false;
    this.shieldGroup.visible = false;

    const myId = this.net ? this.net.myId : '';
    const me = players.find((p) => p.id === myId);
    this.mpMyRole = me && me.role === 'chef' ? 'chef' : 'shrimp';
    this.chefReticle.visible = this.mpMyRole === 'chef';
    this.chefReticleAlly.visible = false;
    this.playerMarkerGroup.visible = this.mpMyRole === 'shrimp';
    if (this.mpMyRole === 'chef') this.selectChefTool(CHEF_TOOLS[0].id);

    sound.setBgmDuck(false);
    sound.setBgmTrack('play', { stageIdx: this.stageIdx, enraged: false });
    this.cb.onScreenFx('');
    if (this.cb.onTip) {
      this.cb.onTip(
        this.mpMyRole === 'chef'
          ? '🍽️ 已連線當客人！點擊水面下網抓蝦，數字鍵 1~5 切換工具！'
          : '🦐 已連線當活蝦！方向鍵逃跑，被抓時連按左右或按技能掙脫！',
        6200
      );
    }
  }

  handleMpClientMsg(peerId, msg) {
    if (this.runMode !== 'mp_host') return;
    if (msg.type === 'input') {
      const s = this.mpShrimps.find((x) => x.peerId === peerId);
      if (s) {
        s.input.ix = THREE.MathUtils.clamp(Number(msg.ix) || 0, -1, 1);
        s.input.iy = THREE.MathUtils.clamp(Number(msg.iy) || 0, -1, 1);
      }
      return;
    }
    if (msg.type === 'input_action') {
      if (msg.action === 'skill') this.executeMpShrimpSkill(peerId);
      else if (msg.action === 'wiggle_left') this.executeMpShrimpWiggle(peerId, 'left');
      else if (msg.action === 'wiggle_right') this.executeMpShrimpWiggle(peerId, 'right');
      return;
    }
    if (msg.type === 'chef_tool') {
      const c = this.mpChefs.find((x) => x.peerId === peerId);
      if (c && CHEF_TOOLS.some((t) => t.id === msg.toolId)) c.selectedTool = msg.toolId;
      return;
    }
    if (msg.type === 'chef_hover') {
      const c = this.mpChefs.find((x) => x.peerId === peerId);
      if (c) {
        c.reticleX = THREE.MathUtils.clamp(Number(msg.x) || 0, BOUNDS.minX, BOUNDS.maxX);
        c.reticleY = THREE.MathUtils.clamp(Number(msg.y) || 2.7, BOUNDS.minY, BOUNDS.maxY);
      }
      return;
    }
    if (msg.type === 'chef_click') {
      const c = this.mpChefs.find((x) => x.peerId === peerId);
      if (c) {
        const x = THREE.MathUtils.clamp(Number(msg.x) || 0, BOUNDS.minX + 0.25, BOUNDS.maxX - 0.25);
        const y = THREE.MathUtils.clamp(Number(msg.y) || 2.7, BOUNDS.minY + 0.15, BOUNDS.maxY - 0.15);
        this.executeMpChefClick(c, x, y);
      }
    }
  }

  handleMpPeerLeft(peerId) {
    if (this.runMode !== 'mp_host') return;
    const s = this.mpShrimps.find((x) => x.peerId === peerId);
    if (s) {
      s.isHuman = false;
      s.peerId = null;
      if (!s.name.includes('(AI)')) s.name += '(AI)';
    }
    const ci = this.mpChefs.findIndex((c) => c.peerId === peerId);
    if (ci >= 0) this.mpChefs.splice(ci, 1);
  }

  emitMpEvent(ev) {
    this.applyMpEvent(ev);
    if (this.runMode === 'mp_host' && this.net) {
      this.net.broadcast({ type: 'event', ev });
    }
  }

  applyMpEvent(ev) {
    if (!ev) return;
    if (ev.kind === 'ring') {
      this.spawnRingFX(new THREE.Vector3(ev.x, ev.y, 0), ev.color || 0xffe45e, ev.scale || 3.4, 0.36);
    } else if (ev.kind === 'float') {
      this.floatText(new THREE.Vector3(ev.x, ev.y, 0), ev.text, ev.cls || 'npc');
    } else if (ev.kind === 'killfeed' && this.cb.onKillFeed) {
      this.cb.onKillFeed(ev.text, Boolean(ev.sabotage));
    } else if (ev.kind === 'taunt' && this.cb.onChefTaunt) {
      this.cb.onChefTaunt(ev.text);
    } else if (ev.kind === 'sfx') {
      if (ev.name === 'capture') sound.playCaptureSnap();
      else if (ev.name === 'wiggle') sound.playWiggle();
      else if (ev.name === 'coin') sound.playCoin();
      else if (ev.name === 'escape') sound.playEscapeSuccess();
      else if (ev.name === 'skill') sound.playSkill(ev.speciesId || 'white');
      else if (ev.name === 'ping') sound.playDangerPing();
    } else if (ev.kind === 'rush') {
      this.env.setBossMood(true);
      sound.setBgmTrack('boss', { stageIdx: this.stageIdx, enraged: true });
    }
  }

  executeMpChefClick(chef, x, y) {
    if (!chef || this.mode !== 'playing') return;
    chef.reticleX = x;
    chef.reticleY = y;

    // Priority: yank a captured shrimp upward for free!
    for (const s of this.mpShrimps) {
      if (s.state === 'captured' && s.capture) {
        if (Math.hypot(s.pos.x - x, s.pos.y - y) < 1.65) {
          s.capture.hoistProgress = Math.min(100, s.capture.hoistProgress + 18);
          this.emitMpEvent({ kind: 'sfx', name: 'wiggle' });
          this.emitMpEvent({ kind: 'ring', x: s.pos.x, y: s.pos.y, color: 0xffe45e, scale: 2.8 });
          this.emitMpEvent({ kind: 'float', x: s.pos.x, y: s.pos.y, text: '⬆️ 猛拉!', cls: 'boss' });
          return;
        }
      }
    }

    const tool = CHEF_TOOLS.find((t) => t.id === chef.selectedTool) || CHEF_TOOLS[0];
    const cd = chef.cds[tool.id] || 0;
    if (cd > 0.05 || chef.energy < tool.cost) {
      if (this.net && chef.peerId === this.net.myId) {
        this.floatText(new THREE.Vector3(x, y, 0), cd > 0.05 ? `⏳ 冷卻中 ${cd.toFixed(1)}s` : '🔥 能量不足', 'damage');
      }
      return;
    }

    chef.energy = Math.max(0, chef.energy - tool.cost);
    chef.cds[tool.id] = tool.cd;
    this.emitMpEvent({ kind: 'sfx', name: 'ping' });

    if (tool.id === 'crab_sweep') {
      const h1 = this.spawnHazardAt('sweeping_net', x, y, tool.telegraph);
      const h2 = this.spawnHazardAt('crab_ambush', x - 1.7, y, tool.telegraph);
      const h3 = this.spawnHazardAt('crab_ambush', x + 1.7, y, tool.telegraph);
      if (h1) h1.ownerPeerId = chef.peerId;
      if (h2) h2.ownerPeerId = chef.peerId;
      if (h3) h3.ownerPeerId = chef.peerId;
      this.emitMpEvent({ kind: 'ring', x, y, color: 0xff3b9a, scale: 5.0 });
    } else {
      const h = this.spawnHazardAt(tool.kind, x, y, tool.telegraph);
      if (h) h.ownerPeerId = chef.peerId;
    }
  }

  executeMpShrimpSkill(peerId) {
    const s = this.mpShrimps.find((x) => x.peerId === peerId);
    if (!s || s.state === 'eliminated' || s.skillCd > 0) return;
    s.skillCd = s.skillCdMax;
    s.invulnTimer = Math.max(s.invulnTimer, 1.35);
    s.starTimer = Math.max(s.starTimer, 0.9);
    this.emitMpEvent({ kind: 'sfx', name: 'skill', speciesId: s.speciesId });
    this.emitMpEvent({ kind: 'ring', x: s.pos.x, y: s.pos.y, color: 0x5efce8, scale: 4.5 });
    this.emitMpEvent({ kind: 'float', x: s.pos.x, y: s.pos.y, text: '💨 技能爆發!', cls: 'dodge' });

    // Knock nearby shrimps away for hilarious sabotage!
    for (const o of this.mpShrimps) {
      if (o === s || o.state !== 'alive') continue;
      const dx = o.pos.x - s.pos.x;
      const dy = o.pos.y - s.pos.y;
      const d = Math.hypot(dx, dy);
      if (d < 4.2 && d > 0.01) {
        o.kbX += (dx / d) * 11;
        o.kbY += (dy / d) * 8;
      }
    }

    if (s.state === 'captured' && s.capture) {
      s.capture.escapeProgress = Math.min(100, s.capture.escapeProgress + 48);
    }
  }

  executeMpShrimpWiggle(peerId, dir) {
    const s = this.mpShrimps.find((x) => x.peerId === peerId);
    if (!s || s.state !== 'captured' || !s.capture) return;
    const alt = s.capture.lastDir !== dir;
    s.capture.lastDir = dir;
    s.capture.escapeProgress = Math.min(100, s.capture.escapeProgress + (alt ? 16 : 5));
    s.pos.x = THREE.MathUtils.clamp(s.pos.x + (dir === 'left' ? -0.14 : 0.14), BOUNDS.minX, BOUNDS.maxX);
    this.emitMpEvent({ kind: 'sfx', name: 'wiggle' });
  }

  damageMpShrimp(s, dmg, causeKind, ownerPeerId = null) {
    if (s.state === 'eliminated' || s.starTimer > 0) return;
    s.hp = Math.max(0, s.hp - Math.round(dmg));
    s.invulnTimer = Math.max(s.invulnTimer, 0.5);
    if (ownerPeerId) s.lastOwnerPeerId = ownerPeerId;
    this.emitMpEvent({ kind: 'float', x: s.pos.x, y: s.pos.y, text: `-${Math.round(dmg)}`, cls: 'damage' });
    if (s.hp <= 0) {
      this.eliminateMpShrimp(s, causeKind, ownerPeerId || s.lastOwnerPeerId);
    }
  }

  captureMpShrimp(s, hazard) {
    if (s.state !== 'alive') return;
    s.state = 'captured';
    s.lastOwnerPeerId = hazard.ownerPeerId || s.lastOwnerPeerId;
    s.capture = {
      toolKind: hazard.kind,
      hoistProgress: 0,
      escapeProgress: 0,
      lastDir: null,
      wiggleTimer: 0.28 + Math.random() * 0.22,
      hoistSpeed: 22 + this.stageIdx * 1.2,
      startPos: s.pos.clone(),
    };
    this.emitMpEvent({ kind: 'sfx', name: 'capture' });
    this.emitMpEvent({ kind: 'float', x: s.pos.x, y: s.pos.y, text: '救命!!', cls: 'npc' });
  }

  eliminateMpShrimp(s, causeKind, ownerPeerId = null) {
    if (s.state === 'eliminated') return;
    s.state = 'eliminated';
    this.worldGroup.remove(s.mesh);
    this.env.spawnSurfaceRipple(s.pos.x, s.pos.z, 0xffc8a8);

    const chef = this.mpChefs.find((c) => c.peerId === ownerPeerId);
    if (chef) {
      chef.caught += 1;
      chef.combo += 1;
      chef.comboTimer = 9;
      chef.energy = Math.min(chef.maxEnergy, chef.energy + 15);
    }

    const aliveCount = this.mpShrimps.filter((x) => x.state !== 'eliminated').length;
    const dish = ENDINGS[Math.floor(Math.random() * ENDINGS.length)];
    const killerLabel = chef ? `【${chef.name}】` : '智慧主廚';
    this.emitMpEvent({
      kind: 'killfeed',
      text: `🍽️ ${killerLabel} 把【${s.name}】做成「${dish.title}」！（剩 ${aliveCount} 隻）`,
      sabotage: Boolean(chef),
    });
    this.emitMpEvent({ kind: 'sfx', name: 'coin' });

    if (this.mpChefs.length > 0 && aliveCount === 0) {
      this.finishMpMatch('chef');
    } else if (this.mpChefs.length === 0 && aliveCount <= 1) {
      this.finishMpMatch('shrimp_br');
    }
  }

  updateMpHost(dt) {
    this.runTime += dt;
    this.timeLeft = Math.max(0, this.timeLeft - dt);
    this.env.update(dt, this.time, 5.4);

    if (!this.chefRushTriggered && this.timeLeft <= 20) {
      this.chefRushTriggered = true;
      this.emitMpEvent({ kind: 'rush' });
      this.emitMpEvent({ kind: 'taunt', text: '🔥 最後 20 秒！尖峰時刻，客人灶火回復加速！' });
    }

    const regen = this.chefRushTriggered ? 34 : 24;
    for (const c of this.mpChefs) {
      c.energy = Math.min(c.maxEnergy, c.energy + regen * dt);
      for (const k of Object.keys(c.cds)) c.cds[k] = Math.max(0, c.cds[k] - dt);
      if (c.comboTimer > 0) {
        c.comboTimer -= dt;
        if (c.comboTimer <= 0) c.combo = 0;
      }
    }

    // If 0 human chefs joined, run automatic AI chef so shrimps still have a thrilling match!
    if (this.mpChefs.length === 0) {
      this.mpAutoChefTimer -= dt;
      if (this.mpAutoChefTimer <= 0) {
        this.mpAutoChefTimer = this.chefRushTriggered ? 1.8 : 2.6;
        const alive = this.mpShrimps.filter((s) => s.state === 'alive');
        if (alive.length > 0) {
          const t = alive[Math.floor(Math.random() * alive.length)];
          const kind = ['scoop_net', 'tongs', 'chili_oil', 'heater_rod'][Math.floor(Math.random() * 4)];
          this.spawnHazardAt(kind, t.pos.x + t.vel.x * 0.45, t.pos.y + t.vel.y * 0.45, 0.72);
        }
      }
    }

    // Drop bait powerups
    this.healTimer -= dt;
    if (this.healTimer <= 0) {
      this.healTimer = 10;
      this.spawnCollectible('heal');
    }
    this.powerupTimer -= dt;
    if (this.powerupTimer <= 0) {
      this.powerupTimer = 14;
      this.spawnCollectible('power_star');
    }

    // Update hazards against mpShrimps
    for (let i = this.hazards.length - 1; i >= 0; i--) {
      const h = this.hazards[i];
      if (h.isOncoming) {
        h.mesh.position.z += h.speed * dt;
        if (h.kind === 'crab_ambush') {
          h.mesh.position.x = THREE.MathUtils.clamp(
            h.baseX + Math.sin(this.time * 3.2 + h.phase) * 2.1,
            BOUNDS.minX + 0.4,
            BOUNDS.maxX - 0.4
          );
          h.targetX = h.mesh.position.x;
        }
        for (const s of this.mpShrimps) {
          if (s.state !== 'alive' || s.invulnTimer > 0) continue;
          if (Math.abs(h.mesh.position.z - s.pos.z) < 1.15) {
            if (Math.hypot(h.mesh.position.x - s.pos.x, h.mesh.position.y - s.pos.y) < h.radius * 0.8 + 0.55) {
              if (h.kind === 'sweeping_net') {
                this.captureMpShrimp(s, h);
              } else if (!h.hitRivals || !h.hitRivals.has(s.id)) {
                if (!h.hitRivals) h.hitRivals = new Set();
                h.hitRivals.add(s.id);
                this.damageMpShrimp(s, h.kind === 'crab_ambush' ? 36 : 24, h.kind, h.ownerPeerId);
              }
            }
          }
        }
        if (h.mesh.position.z > 8.5) this.destroyHazard(i, false);
      } else if (h.state === 'telegraph') {
        h.timer -= dt;
        if (h.ring) {
          const pct = Math.max(0, 1 - h.timer / Math.max(0.01, h.maxTimer));
          h.ring.scale.setScalar((1 + Math.sin(this.time * 22) * 0.08) * (1.25 - pct * 0.25));
        }
        if (h.timer <= 0) h.state = 'plunge';
      } else if (h.state === 'plunge') {
        h.mesh.position.y = Math.max(h.targetY, h.mesh.position.y - 36 * dt);
        if (h.mesh.position.y <= h.targetY + 0.08) {
          h.state = 'strike';
          if (h.isDamageBomb) {
            const col = h.kind === 'heater_rod' ? 0xfff04d : 0xff471a;
            this.emitMpEvent({ kind: 'ring', x: h.targetX, y: h.targetY, color: col, scale: 4.0 });
            for (const s of this.mpShrimps) {
              if (s.state !== 'alive' || s.invulnTimer > 0) continue;
              const adx = Math.abs(s.pos.x - h.targetX);
              const ady = Math.abs(s.pos.y - h.targetY);
              const hit = h.kind === 'heater_rod' ? (adx < 2.25 && ady < 0.85) : (Math.hypot(adx, ady) < h.radius * 0.92 + 0.5);
              if (hit) {
                this.damageMpShrimp(s, h.kind === 'chili_oil' ? 42 : 32, h.kind, h.ownerPeerId);
                s.slowTimer = Math.max(s.slowTimer, h.kind === 'heater_rod' ? 3.0 : 2.0);
              }
            }
          } else {
            let cnt = 0;
            const maxCatch = h.kind === 'scoop_net' ? 2 : 1;
            for (const s of this.mpShrimps) {
              if (s.state !== 'alive' || s.invulnTimer > 0) continue;
              if (Math.hypot(s.pos.x - h.targetX, s.pos.y - h.targetY) < h.radius * 0.88 + 0.55) {
                this.captureMpShrimp(s, h);
                cnt += 1;
                if (cnt >= maxCatch) break;
              }
            }
          }
        }
      } else if (h.state === 'strike') {
        h.holdTimer -= dt;
        if (h.holdTimer <= 0) h.state = 'retreat';
      } else if (h.state === 'retreat') {
        h.mesh.position.y += 14 * dt;
        if (h.mesh.position.y > 10.5) this.destroyHazard(i, false);
      }
    }

    // Update collectibles
    for (let i = this.collectibles.length - 1; i >= 0; i--) {
      const c = this.collectibles[i];
      c.mesh.rotation.y += dt * 3;
      c.mesh.position.z += 9.5 * dt;
      if (c.mesh.position.z > 8.5) {
        this.worldGroup.remove(c.mesh);
        this.collectibles.splice(i, 1);
      }
    }

    // Update host's own shrimp input
    if (this.mpMyRole === 'shrimp') {
      const me = this.getMyMpShrimp();
      if (me) {
        let ix = 0;
        let iy = 0;
        if (this.isDirPressed('left')) ix -= 1;
        if (this.isDirPressed('right')) ix += 1;
        if (this.isDirPressed('up')) iy += 1;
        if (this.isDirPressed('down')) iy -= 1;
        const m = Math.hypot(ix, iy);
        me.input.ix = m > 0 ? ix / m : 0;
        me.input.iy = m > 0 ? iy / m : 0;
      }
    }

    // Update all mpShrimps (human + AI)
    for (const s of this.mpShrimps) {
      if (s.state === 'eliminated') continue;
      s.invulnTimer = Math.max(0, s.invulnTimer - dt);
      s.slowTimer = Math.max(0, s.slowTimer - dt);
      s.starTimer = Math.max(0, s.starTimer - dt);
      s.skillCd = Math.max(0, s.skillCd - dt);

      if (s.state === 'captured' && s.capture) {
        const cap = s.capture;
        cap.hoistProgress += cap.hoistSpeed * dt;
        if (!s.isHuman) {
          cap.wiggleTimer -= dt;
          if (cap.wiggleTimer <= 0) {
            cap.wiggleTimer = 0.28 + Math.random() * 0.22;
            cap.escapeProgress += 11 + Math.random() * 8;
          }
        }
        s.pos.y = THREE.MathUtils.lerp(cap.startPos.y, 6.1, cap.hoistProgress / 100);
        s.mesh.position.set(s.pos.x + Math.sin(this.time * 26) * 0.12, s.pos.y, 0);
        s.mesh.rotation.z = Math.sin(this.time * 26) * 0.5;
        animateShrimp(s.mesh, this.time + s.phase, 2.3, 1);

        if (cap.escapeProgress >= 100) {
          s.state = 'alive';
          s.capture = null;
          s.invulnTimer = 1.6;
          s.pos.y = Math.min(s.pos.y, 3.8);
          this.emitMpEvent({ kind: 'sfx', name: 'escape' });
          this.emitMpEvent({ kind: 'float', x: s.pos.x, y: s.pos.y, text: '掙脫成功!', cls: 'escape' });
        } else if (cap.hoistProgress >= 100) {
          this.eliminateMpShrimp(s, cap.toolKind, s.lastOwnerPeerId);
        }
        continue;
      }

      const spd = s.speed * (s.slowTimer > 0 ? 0.52 : 1) * (s.starTimer > 0 ? 1.38 : 1);
      if (s.isHuman) {
        s.vel.x = THREE.MathUtils.lerp(s.vel.x, s.input.ix * spd, Math.min(1, dt * 12));
        s.vel.y = THREE.MathUtils.lerp(s.vel.y, s.input.iy * spd, Math.min(1, dt * 12));
      } else {
        s.wanderTimer -= dt;
        let gx = s.targetX;
        let gy = s.targetY;
        let urgent = false;
        for (const h of this.hazards) {
          if (h.state === 'telegraph' || h.state === 'plunge') {
            const dx = s.pos.x - h.targetX;
            const dy = s.pos.y - h.targetY;
            if (Math.hypot(dx, dy) < h.radius + 1.55) {
              urgent = true;
              const a = Math.atan2(dy || 0.2, dx || 0.2);
              gx = THREE.MathUtils.clamp(s.pos.x + Math.cos(a) * 3, BOUNDS.minX, BOUNDS.maxX);
              gy = THREE.MathUtils.clamp(s.pos.y + Math.sin(a) * 2.2, BOUNDS.minY, BOUNDS.maxY);
              break;
            }
          }
        }
        if (!urgent && s.wanderTimer <= 0) {
          s.wanderTimer = 1.0 + Math.random() * 1.8;
          s.targetX = BOUNDS.minX + 0.6 + Math.random() * (BOUNDS.maxX - BOUNDS.minX - 1.2);
          s.targetY = BOUNDS.minY + 0.35 + Math.random() * (BOUNDS.maxY - BOUNDS.minY - 0.7);
        }
        const dx = gx - s.pos.x;
        const dy = gy - s.pos.y;
        const d = Math.hypot(dx, dy) || 1;
        s.vel.x = THREE.MathUtils.lerp(s.vel.x, (dx / d) * spd, dt * 6);
        s.vel.y = THREE.MathUtils.lerp(s.vel.y, (dy / d) * spd, dt * 6);
      }

      s.pos.x = THREE.MathUtils.clamp(s.pos.x + (s.vel.x + s.kbX) * dt, BOUNDS.minX, BOUNDS.maxX);
      s.pos.y = THREE.MathUtils.clamp(s.pos.y + (s.vel.y + s.kbY) * dt, BOUNDS.minY, BOUNDS.maxY);
      s.kbX *= Math.max(0, 1 - dt * 5.2);
      s.kbY *= Math.max(0, 1 - dt * 5.2);

      // Collect bait
      for (let ci = this.collectibles.length - 1; ci >= 0; ci--) {
        const col = this.collectibles[ci];
        if (col.mesh.position.distanceTo(s.pos) < 1.05) {
          if (col.type === 'heal') s.hp = Math.min(s.maxHp, s.hp + 28);
          else if (col.type === 'power_star') s.starTimer = 3.8;
          this.worldGroup.remove(col.mesh);
          this.collectibles.splice(ci, 1);
        }
      }

      s.mesh.position.copy(s.pos);
      s.mesh.rotation.z = THREE.MathUtils.lerp(s.mesh.rotation.z, -s.vel.x * 0.06, dt * 8);
      s.mesh.rotation.y = THREE.MathUtils.lerp(s.mesh.rotation.y, -s.vel.x * 0.05, dt * 8);
      s.mesh.visible = !(s.invulnTimer > 0 && Math.floor(this.time * 16) % 2 === 0);
      animateShrimp(s.mesh, this.time + s.phase, s.starTimer > 0 ? 2.0 : 1.15, 0);
    }

    // Shrimp-vs-shrimp bumping
    for (let i = 0; i < this.mpShrimps.length; i++) {
      const a = this.mpShrimps[i];
      if (a.state !== 'alive') continue;
      for (let j = i + 1; j < this.mpShrimps.length; j++) {
        const b = this.mpShrimps[j];
        if (b.state !== 'alive') continue;
        const dx = b.pos.x - a.pos.x;
        const dy = b.pos.y - a.pos.y;
        const d = Math.hypot(dx, dy);
        if (d < 1.15 && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          a.kbX -= nx * 3.8;
          a.kbY -= ny * 2.8;
          b.kbX += nx * 3.8;
          b.kbY += ny * 2.8;
        }
      }
    }

    if (this.timeLeft <= 0) {
      this.finishMpMatch(this.mpChefs.length > 0 ? 'shrimp' : 'shrimp_br');
      return;
    }

    this.updateEffects(dt);
    this.updateMpCameraAndMarkers();

    // Broadcast 25Hz state snapshot to all clients
    this.mpSnapTimer -= dt;
    if (this.mpSnapTimer <= 0 && this.net) {
      this.mpSnapTimer = 0.04;
      this.broadcastMpSnapshot();
    }

    this.pushMpTags();
    this.pushMpHud();
  }

  broadcastMpSnapshot() {
    if (!this.net) return;
    const snap = {
      type: 'snap',
      t: +this.timeLeft.toFixed(1),
      rt: +this.runTime.toFixed(1),
      rush: this.chefRushTriggered,
      shrimps: this.mpShrimps.map((s) => ({
        id: s.id,
        p: s.peerId,
        n: s.name,
        sp: s.speciesId,
        ac: s.accessoryId,
        x: +s.pos.x.toFixed(2),
        y: +s.pos.y.toFixed(2),
        vx: +s.vel.x.toFixed(1),
        hp: Math.round(s.hp),
        mhp: Math.round(s.maxHp),
        st: s.state,
        cd: +s.skillCd.toFixed(1),
        cdm: +s.skillCdMax.toFixed(1),
        star: s.starTimer > 0 ? 1 : 0,
        esc: s.capture ? Math.round(s.capture.escapeProgress) : 0,
        hst: s.capture ? Math.round(s.capture.hoistProgress) : 0,
        tk: s.capture ? s.capture.toolKind : '',
      })),
      chefs: this.mpChefs.map((c) => ({
        p: c.peerId,
        n: c.name,
        en: Math.round(c.energy),
        cg: c.caught,
        cb: c.combo,
        tl: c.selectedTool,
        cds: Object.fromEntries(Object.entries(c.cds).map(([k, v]) => [k, +v.toFixed(1)])),
        rx: +c.reticleX.toFixed(2),
        ry: +c.reticleY.toFixed(2),
      })),
      hazards: this.hazards.map((h) => ({
        id: h.hid,
        k: h.kind,
        x: +(h.isOncoming ? h.mesh.position.x : h.targetX).toFixed(2),
        y: +(h.isOncoming ? h.mesh.position.y : h.mesh.position.y).toFixed(2),
        z: +h.mesh.position.z.toFixed(2),
        ty: +h.targetY.toFixed(2),
        st: h.state,
        r: +h.radius.toFixed(2),
      })),
      cols: this.collectibles.map((c) => ({
        id: c.cid,
        k: c.type,
        x: +c.mesh.position.x.toFixed(2),
        y: +c.mesh.position.y.toFixed(2),
        z: +c.mesh.position.z.toFixed(2),
      })),
    };
    this.net.broadcast(snap);
  }

  applyMpSnapshot(snap) {
    if (this.runMode !== 'mp_client') return;
    this.mpLatestSnap = snap;
    this.timeLeft = snap.t;
    this.runTime = snap.rt;
  }

  updateMpClient(dt) {
    this.env.update(dt, this.time, 5.4);
    this.updateEffects(dt);

    // Send local inputs to Host at 25Hz
    this.mpInputTimer -= dt;
    if (this.mpInputTimer <= 0 && this.net && this.mpMyRole === 'shrimp') {
      this.mpInputTimer = 0.04;
      let ix = 0;
      let iy = 0;
      if (this.isDirPressed('left')) ix -= 1;
      if (this.isDirPressed('right')) ix += 1;
      if (this.isDirPressed('up')) iy += 1;
      if (this.isDirPressed('down')) iy -= 1;
      const m = Math.hypot(ix, iy);
      this.net.sendToHost({
        type: 'input',
        ix: m > 0 ? +(ix / m).toFixed(2) : 0,
        iy: m > 0 ? +(iy / m).toFixed(2) : 0,
      });
    }

    const snap = this.mpLatestSnap;
    if (!snap) {
      this.camera.position.set(0, 3.35, this.overviewCamZ);
      this.camera.lookAt(0, 2.7, 0);
      return;
    }

    const myId = this.net ? this.net.myId : '';

    // Sync shrimps with smooth lerp interpolation
    const seenS = new Set();
    for (const s of snap.shrimps) {
      seenS.add(s.id);
      let entry = this.mpClientMeshes.shrimps.get(s.id);
      if (s.st === 'eliminated') {
        if (entry) {
          this.worldGroup.remove(entry.mesh);
          this.mpClientMeshes.shrimps.delete(s.id);
        }
        continue;
      }
      if (!entry) {
        const mesh = createShrimpMesh(s.sp || 'white', s.p ? 0.94 : 0.86, s.ac || 'none');
        mesh.position.set(s.x, s.y, 0);
        this.worldGroup.add(mesh);
        entry = { mesh, data: s };
        this.mpClientMeshes.shrimps.set(s.id, entry);
      }
      entry.data = s;
      entry.mesh.position.lerp(new THREE.Vector3(s.x, s.y, 0), Math.min(1, dt * 16));
      entry.mesh.rotation.z = s.st === 'captured' ? Math.sin(this.time * 26) * 0.5 : -s.vx * 0.05;
      animateShrimp(entry.mesh, this.time, s.st === 'captured' ? 2.3 : s.star ? 2.0 : 1.15, s.st === 'captured' ? 1 : 0);
    }
    for (const [id, entry] of this.mpClientMeshes.shrimps.entries()) {
      if (!seenS.has(id)) {
        this.worldGroup.remove(entry.mesh);
        this.mpClientMeshes.shrimps.delete(id);
      }
    }

    // Sync hazards & warning rings
    const seenH = new Set();
    for (const h of snap.hazards) {
      seenH.add(h.id);
      let entry = this.mpClientMeshes.hazards.get(h.id);
      if (!entry) {
        const mesh = createHazardMesh(h.k);
        this.worldGroup.add(mesh);
        let ring = null;
        if (h.st === 'telegraph' || h.st === 'plunge') {
          const isBomb = h.k === 'salt_bomb' || h.k === 'chili_oil' || h.k === 'heater_rod';
          ring = createWarningRing(h.r || 1.1, isBomb ? 0xffaa22 : 0xff3b47);
          ring.position.set(h.x, h.ty, 0);
          this.worldGroup.add(ring);
        }
        entry = { mesh, ring };
        this.mpClientMeshes.hazards.set(h.id, entry);
      }
      entry.mesh.position.lerp(new THREE.Vector3(h.x, h.y, h.z), Math.min(1, dt * 18));
      if (entry.ring) {
        if (h.st === 'strike' || h.st === 'retreat') {
          this.worldGroup.remove(entry.ring);
          entry.ring = null;
        } else {
          entry.ring.scale.setScalar(1 + Math.sin(this.time * 22) * 0.08);
        }
      }
    }
    for (const [id, entry] of this.mpClientMeshes.hazards.entries()) {
      if (!seenH.has(id)) {
        this.worldGroup.remove(entry.mesh);
        if (entry.ring) this.worldGroup.remove(entry.ring);
        this.mpClientMeshes.hazards.delete(id);
      }
    }

    // Sync collectibles
    const seenC = new Set();
    for (const c of snap.cols) {
      seenC.add(c.id);
      let mesh = this.mpClientMeshes.cols.get(c.id);
      if (!mesh) {
        mesh = createCollectibleMesh(c.k);
        mesh.position.set(c.x, c.y, c.z);
        this.worldGroup.add(mesh);
        this.mpClientMeshes.cols.set(c.id, mesh);
      }
      mesh.position.lerp(new THREE.Vector3(c.x, c.y, c.z), Math.min(1, dt * 16));
      mesh.rotation.y += dt * 3;
    }
    for (const [id, mesh] of this.mpClientMeshes.cols.entries()) {
      if (!seenC.has(id)) {
        this.worldGroup.remove(mesh);
        this.mpClientMeshes.cols.delete(id);
      }
    }

    // Camera & Markers
    this.camera.position.set(0, 3.35, this.overviewCamZ);
    this.camera.lookAt(0, 2.7, 0);

    // Show teammate chef reticle if 2 chefs exist
    const otherChef = snap.chefs.find((c) => c.p !== myId);
    if (this.mpMyRole === 'chef' && otherChef) {
      this.chefReticleAlly.visible = true;
      this.chefReticleAlly.position.lerp(new THREE.Vector3(otherChef.rx, otherChef.ry, 0.06), Math.min(1, dt * 14));
    } else {
      this.chefReticleAlly.visible = false;
    }

    if (this.mpMyRole === 'chef') {
      this.chefReticle.visible = true;
      this.chefReticle.rotation.z = this.time * 1.4;
      this.playerMarkerGroup.visible = false;
      this.cb.onCapture(null);
    } else {
      this.chefReticle.visible = false;
      const myEntry = Array.from(this.mpClientMeshes.shrimps.values()).find((e) => e.data.p === myId);
      if (myEntry) {
        this.playerMarkerGroup.visible = true;
        this.playerMarkerGroup.position.copy(myEntry.mesh.position);
        this.playerMarkerArrow.position.y = 1.22 + Math.sin(this.time * 6.5) * 0.14;
        this.playerMarkerArrow.rotation.y = this.time * 2.6;
        if (myEntry.data.st === 'captured') {
          this.cb.onCapture({
            toolLabel: `被「${HAZARD_NAMES[myEntry.data.tk] || '大撈網'}」抓住了！`,
            escapeProgress: myEntry.data.esc,
            hoistProgress: myEntry.data.hst,
          });
        } else {
          this.cb.onCapture(null);
        }
      } else {
        this.playerMarkerGroup.visible = false;
        this.cb.onCapture(null);
      }
    }

    // Tags
    if (this.cb.onRivalTags) {
      const tags = [];
      for (const s of snap.shrimps) {
        if (s.st === 'eliminated') continue;
        const isMe = s.p === myId;
        const scr = this.projectToScreen(new THREE.Vector3(s.x, s.y + (isMe ? 1.38 : 0.95), 0));
        tags.push({
          id: s.id,
          isPlayer: isMe,
          name: isMe
            ? (s.st === 'captured' ? '🆘 你（快掙脫!）' : `⭐ 你`)
            : (this.mpMyRole === 'chef' && s.st === 'captured' ? `⬆️ 點擊猛拉！${s.n}` : s.n),
          x: scr.x,
          y: scr.y,
          hpPct: Math.max(0, Math.round((s.hp / Math.max(1, s.mhp)) * 100)),
          personality: s.p ? 'greedy' : 'dodger',
          state: s.st,
        });
      }
      this.cb.onRivalTags(tags);
    }

    // HUD
    const alive = snap.shrimps.filter((s) => s.st !== 'eliminated').length;
    if (this.mpMyRole === 'chef') {
      const me = snap.chefs.find((c) => c.p === myId);
      const totalCaught = snap.chefs.reduce((a, b) => a + b.cg, 0);
      this.cb.onHud({
        runMode: 'chef',
        isMp: true,
        aliveCount: alive,
        chefEnergy: me ? me.en : 0,
        chefMaxEnergy: 100,
        chefSelectedTool: this.chefSelectedTool,
        chefToolCds: me ? me.cds : {},
        chefCaught: totalCaught,
        chefTotal: snap.shrimps.length,
        chefCombo: me ? me.cb : 0,
        timeLeft: snap.t,
        coins: totalCaught * 35,
      });
    } else {
      const me = snap.shrimps.find((s) => s.p === myId);
      this.cb.onHud({
        runMode: 'battle',
        isMp: true,
        aliveCount: alive,
        battleTotal: snap.shrimps.length,
        battleKills: 0,
        shrimp: getShrimpById((me && me.sp) || getSave().selectedShrimp),
        stageName: this.stage.name,
        hp: me ? me.hp : 0,
        maxHp: me ? me.mhp : 100,
        level: 1,
        xp: 0,
        xpNeed: 100,
        timeLeft: snap.t,
        distance: Math.floor(snap.rt * 8),
        combo: 0,
        coins: Math.floor(snap.rt * 2),
        skillCd: me ? me.cd : 0,
        skillCdMax: me ? me.cdm : 5,
        allyCd: 99,
        allyCdMax: 99,
        upgrades: {},
        activeBuffs: me && me.st === 'eliminated' ? [{ icon: '👻', label: '觀戰中' }] : [],
        activeEvent: null,
        boss: null,
        isCaptured: me ? me.st === 'captured' : false,
      });
    }
  }

  updateMpCameraAndMarkers() {
    this.camera.position.set(0, 3.35, this.overviewCamZ);
    this.camera.lookAt(0, 2.7, 0);

    if (this.mpMyRole === 'chef') {
      this.chefReticle.visible = true;
      this.chefReticle.rotation.z = this.time * 1.4;
      const myId = this.net ? this.net.myId : '';
      const other = this.mpChefs.find((c) => c.peerId !== myId);
      if (other) {
        this.chefReticleAlly.visible = true;
        this.chefReticleAlly.position.set(other.reticleX, other.reticleY, 0.06);
      } else {
        this.chefReticleAlly.visible = false;
      }
      this.cb.onCapture(null);
    } else {
      const me = this.getMyMpShrimp();
      this.chefReticle.visible = false;
      this.chefReticleAlly.visible = false;
      if (me && me.state !== 'eliminated') {
        this.playerMarkerGroup.visible = true;
        this.playerMarkerGroup.position.copy(me.pos);
        this.playerMarkerArrow.position.y = 1.22 + Math.sin(this.time * 6.5) * 0.14;
        this.playerMarkerArrow.rotation.y = this.time * 2.6;
        if (me.state === 'captured' && me.capture) {
          this.cb.onCapture({
            toolLabel: `被「${HAZARD_NAMES[me.capture.toolKind] || '大撈網'}」抓住了！`,
            escapeProgress: me.capture.escapeProgress,
            hoistProgress: me.capture.hoistProgress,
          });
        } else {
          this.cb.onCapture(null);
        }
      } else {
        this.playerMarkerGroup.visible = false;
        this.cb.onCapture(null);
      }
    }
  }

  pushMpTags() {
    if (!this.cb.onRivalTags) return;
    const myId = this.net ? this.net.myId : '';
    const tags = [];
    for (const s of this.mpShrimps) {
      if (s.state === 'eliminated') continue;
      const isMe = s.peerId === myId;
      const scr = this.projectToScreen(new THREE.Vector3(s.pos.x, s.pos.y + (isMe ? 1.38 : 0.95), 0));
      tags.push({
        id: s.id,
        isPlayer: isMe,
        name: isMe
          ? (s.state === 'captured' ? '🆘 你（快掙脫!）' : '⭐ 你')
          : (this.mpMyRole === 'chef' && s.state === 'captured' ? `⬆️ 點擊猛拉！${s.name}` : s.name),
        x: scr.x,
        y: scr.y,
        hpPct: Math.max(0, Math.round((s.hp / Math.max(1, s.maxHp)) * 100)),
        personality: s.isHuman ? 'greedy' : 'dodger',
        state: s.state,
      });
    }
    this.cb.onRivalTags(tags);
  }

  pushMpHud() {
    const alive = this.mpShrimps.filter((s) => s.state !== 'eliminated').length;
    if (this.mpMyRole === 'chef') {
      const me = this.getMyMpChef();
      const totalCaught = this.mpChefs.reduce((a, b) => a + b.caught, 0);
      this.cb.onHud({
        runMode: 'chef',
        isMp: true,
        aliveCount: alive,
        chefEnergy: me ? me.energy : 0,
        chefMaxEnergy: 100,
        chefSelectedTool: me ? me.selectedTool : this.chefSelectedTool,
        chefToolCds: me ? { ...me.cds } : {},
        chefCaught: totalCaught,
        chefTotal: this.mpShrimps.length,
        chefCombo: me ? me.combo : 0,
        timeLeft: this.timeLeft,
        coins: totalCaught * 35,
      });
    } else {
      const me = this.getMyMpShrimp();
      this.cb.onHud({
        runMode: 'battle',
        isMp: true,
        aliveCount: alive,
        battleTotal: this.mpShrimps.length,
        battleKills: 0,
        shrimp: getShrimpById((me && me.speciesId) || this.shrimp.id),
        stageName: this.stage.name,
        hp: me ? Math.ceil(me.hp) : 0,
        maxHp: me ? me.maxHp : 100,
        level: 1,
        xp: 0,
        xpNeed: 100,
        timeLeft: this.timeLeft,
        distance: Math.floor(this.runTime * 8),
        combo: 0,
        coins: Math.floor(this.runTime * 2),
        skillCd: me ? me.skillCd : 0,
        skillCdMax: me ? me.skillCdMax : 5,
        allyCd: 99,
        allyCdMax: 99,
        upgrades: {},
        activeBuffs: me && me.state === 'eliminated' ? [{ icon: '👻', label: '觀戰中' }] : [],
        activeEvent: null,
        boss: null,
        isCaptured: me ? me.state === 'captured' : false,
      });
    }
  }

  finishMpMatch(winner) {
    const alive = this.mpShrimps.filter((s) => s.state !== 'eliminated').length;
    const scoreboard = [
      ...this.mpChefs.map((c) => ({
        role: 'chef',
        name: c.name,
        detail: `料理 ${c.caught} 隻`,
        score: c.caught * 35 + (winner === 'chef' ? 220 : 0),
      })),
      ...this.mpShrimps
        .filter((s) => s.isHuman)
        .map((s) => ({
          role: 'shrimp',
          name: s.name,
          detail: s.state === 'eliminated' ? '已上桌' : '存活',
          score: s.state === 'eliminated' ? 60 : 220,
        })),
    ];

    const resultPayload = {
      winner,
      alive,
      total: this.mpShrimps.length,
      time: Math.floor(this.runTime),
      scoreboard,
    };

    if (this.net) {
      this.net.broadcast({ type: 'result', result: resultPayload });
    }
    this.applyMpResult(resultPayload);
  }

  applyMpResult(res) {
    this.mode = 'victory';
    this.resetPlayerVisuals();
    this.env.setBossMood(false);
    this.cb.onScreenFx('');
    this.cb.onCapture(null);

    const won =
      (res.winner === 'chef' && this.mpMyRole === 'chef') ||
      ((res.winner === 'shrimp' || res.winner === 'shrimp_br') && this.mpMyRole === 'shrimp');
    const coins = won ? 220 : 80;
    addCoins(coins);
    sound.setBgmTrack('none');
    if (won) sound.playVictory();
    else sound.playEndingJingle();

    this.cb.onVictory({
      isMpResult: true,
      mpWinner: res.winner,
      mpMyRole: this.mpMyRole,
      mpScoreboard: res.scoreboard || [],
      isHost: this.net ? this.net.isHost() : false,
      stageName: this.stage.name,
      hasNextStage: false,
      stats: {
        time: res.time || 0,
        alive: res.alive || 0,
        total: res.total || 8,
        coins,
      },
    });
  }
}
