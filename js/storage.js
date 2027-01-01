// Persistent localStorage save manager for 我是一隻倖存蝦
import { DEFAULT_KEYBINDS } from './data.js';

const SAVE_KEY = 'survive_shrimp_save_v1';

function createDefaultSave() {
  return {
    playerName: '',
    coins: 0,
    selectedShrimp: 'white',
    selectedAccessory: 'none',
    selectedStage: 0,
    gameMode: 'campaign', // 'campaign' | 'battle' | 'chef'
    unlockedShrimps: ['white', 'thai'],
    unlockedAccessories: ['none', 'sunglasses'],
    clearedStages: [],
    metaLevels: {
      shell: 0,
      struggle: 0,
      speed: 0,
      cooldown: 0,
      greed: 0,
      allies: 0,
      headstart: 0,
    },
    unlockedEndings: [],
    bestStats: {
      bestDistance: 0,
      bestTime: 0,
      totalRuns: 0,
      totalEscapes: 0,
    },
    battleStats: {
      wins: 0,
      kills: 0,
      games: 0,
    },
    chefStats: {
      wins: 0,
      caught: 0,
      games: 0,
      bestTime: 0,
    },
    settings: {
      soundEnabled: true,
      volume: 0.75,
      bgmEnabled: true,
      bgmVolume: 0.55,
      showDpad: false,
      keybinds: { ...DEFAULT_KEYBINDS },
    },
  };
}

let state = loadSave();

function loadSave() {
  const def = createDefaultSave();
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return def;
    const parsed = JSON.parse(raw);
    return {
      ...def,
      ...parsed,
      playerName: typeof parsed.playerName === 'string' ? parsed.playerName : '',
      unlockedShrimps: Array.isArray(parsed.unlockedShrimps)
        ? Array.from(new Set(['white', 'thai', ...parsed.unlockedShrimps]))
        : def.unlockedShrimps,
      unlockedAccessories: Array.isArray(parsed.unlockedAccessories)
        ? Array.from(new Set(['none', 'sunglasses', ...parsed.unlockedAccessories]))
        : def.unlockedAccessories,
      selectedAccessory: typeof parsed.selectedAccessory === 'string' ? parsed.selectedAccessory : def.selectedAccessory,
      clearedStages: Array.isArray(parsed.clearedStages) ? parsed.clearedStages : [],
      unlockedEndings: Array.isArray(parsed.unlockedEndings) ? parsed.unlockedEndings : [],
      metaLevels: { ...def.metaLevels, ...(parsed.metaLevels || {}) },
      bestStats: { ...def.bestStats, ...(parsed.bestStats || {}) },
      battleStats: { ...def.battleStats, ...(parsed.battleStats || {}) },
      chefStats: { ...def.chefStats, ...(parsed.chefStats || {}) },
      gameMode: ['campaign', 'battle', 'chef'].includes(parsed.gameMode) ? parsed.gameMode : 'campaign',
      settings: {
        ...def.settings,
        ...(parsed.settings || {}),
        keybinds: {
          ...def.settings.keybinds,
          ...((parsed.settings && parsed.settings.keybinds) || {}),
        },
      },
    };
  } catch {
    return def;
  }
}

export function persistSave() {
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or private mode issues
  }
}

export function getSave() {
  return state;
}

export function addCoins(amount) {
  const gain = Math.max(0, Math.round(amount));
  state.coins += gain;
  persistSave();
  return state.coins;
}

export function spendCoins(amount) {
  if (state.coins < amount) return false;
  state.coins -= amount;
  persistSave();
  return true;
}

export function unlockEnding(endingId) {
  const isNew = !state.unlockedEndings.includes(endingId);
  if (isNew) {
    state.unlockedEndings.push(endingId);
    persistSave();
  }
  return isNew;
}

export function markStageCleared(stageIdx) {
  if (!state.clearedStages.includes(stageIdx)) {
    state.clearedStages.push(stageIdx);
    persistSave();
  }
}

export function recordRunStats({ distance = 0, time = 0, escapes = 0 }) {
  state.bestStats.totalRuns += 1;
  state.bestStats.totalEscapes += escapes;
  if (distance > state.bestStats.bestDistance) state.bestStats.bestDistance = Math.round(distance);
  if (time > state.bestStats.bestTime) state.bestStats.bestTime = Math.round(time);
  persistSave();
}

export function recordBattleResult({ won = false, kills = 0 }) {
  if (!state.battleStats) state.battleStats = { wins: 0, kills: 0, games: 0 };
  state.battleStats.games += 1;
  state.battleStats.kills += Math.max(0, Math.round(kills));
  if (won) state.battleStats.wins += 1;
  persistSave();
}

export function recordChefResult({ won = false, caught = 0, elapsed = 0 }) {
  if (!state.chefStats) state.chefStats = { wins: 0, caught: 0, games: 0, bestTime: 0 };
  state.chefStats.games += 1;
  state.chefStats.caught += Math.max(0, Math.round(caught));
  if (won) {
    state.chefStats.wins += 1;
    const t = Math.max(1, Math.round(elapsed));
    if (state.chefStats.bestTime === 0 || t < state.chefStats.bestTime) {
      state.chefStats.bestTime = t;
    }
  }
  persistSave();
}

export function getTotalMetaLevels() {
  return Object.values(state.metaLevels).reduce((sum, n) => sum + Number(n || 0), 0);
}

export function resetAllSave() {
  state = createDefaultSave();
  persistSave();
  return state;
}
