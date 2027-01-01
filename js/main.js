// Application entry point for 我是一隻倖存蝦
import { ShrimpSurvivorGame } from './game.js';
import { GameUI } from './ui.js';

const canvas = document.getElementById('game-canvas');

let ui = null;

const game = new ShrimpSurvivorGame(canvas, {
  onHud: (data) => ui && ui.updateHud(data),
  onLevelUp: (choices, cur) => ui && ui.showLevelUp(choices, cur),
  onCapture: (state) => ui && ui.updateCapture(state),
  onEnding: (payload) => ui && ui.showEndingModal(payload),
  onVictory: (payload) => ui && ui.showVictoryModal(payload),
  onFloatText: (x, y, text, cls) => ui && ui.spawnFloatText(x, y, text, cls),
  onScreenFx: (cls) => ui && ui.setScreenFx(cls),
  onBossWarning: (name) => ui && ui.showBossWarning(name),
  onTip: (text, dur) => ui && ui.showTip(text, dur),
  onKillFeed: (text, isSabotage) => ui && ui.addKillFeed(text, isSabotage),
  onChefTaunt: (text) => ui && ui.showChefTaunt(text),
  onRivalTags: (tags) => ui && ui.renderRivalTags(tags),
});

ui = new GameUI(game);
