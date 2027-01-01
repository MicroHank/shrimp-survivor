// Application entry point for 我是一隻倖存蝦
import { ShrimpSurvivorGame } from './game.js';
import { GameUI } from './ui.js';
import { MultiplayerManager } from './network.js';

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

const net = new MultiplayerManager({
  onStatus: (msg, isErr) => ui && ui.setMpStatus(msg, isErr),
  onLobbyUpdate: (state) => ui && ui.renderMpLobby(state),
  onMatchStart: (payload) => ui && ui.startMpMatch(payload),
  onBackToLobby: () => ui && ui.returnToMpLobby(),
  onDisconnected: (msg) => ui && ui.handleMpDisconnected(msg),
  onClientMessage: (peerId, msg) => game.handleMpClientMsg(peerId, msg),
  onPeerLeft: (peerId) => game.handleMpPeerLeft(peerId),
  onHostMessage: (msg) => {
    if (msg.type === 'snap') game.applyMpSnapshot(msg);
    else if (msg.type === 'event') game.applyMpEvent(msg.ev);
    else if (msg.type === 'result') game.applyMpResult(msg.result);
  },
});

game.attachNetwork(net);
ui = new GameUI(game, net);
