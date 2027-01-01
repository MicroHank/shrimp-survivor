// Pure-frontend PeerJS (WebRTC DataChannel) room manager for 我是一隻倖存蝦
// Host acts as authoritative game simulation; clients send inputs and render 25Hz snapshots.

const ROOM_PREFIX = 'shrimpsurv27-';
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];
export const MAX_CHEFS = 2;

function generateRoomCode() {
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return code;
}

export class MultiplayerManager {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.mode = 'idle'; // 'idle' | 'host' | 'client'
    this.peer = null;
    this.roomCode = '';
    this.myId = '';
    this.stageIdx = 0;
    this.players = []; // [{ id, name, role: 'shrimp'|'chef', speciesId, accessoryId, isHost }]
    this.connections = new Map(); // host only: peerId -> DataConnection
    this.hostConn = null; // client only: DataConnection
    this.myProfile = { name: '無名蝦', speciesId: 'white', accessoryId: 'none', role: 'shrimp' };
    this._joinTimer = null;
  }

  isInRoom() {
    return this.mode === 'host' || this.mode === 'client';
  }

  isHost() {
    return this.mode === 'host';
  }

  getMyPlayer() {
    return this.players.find((p) => p.id === this.myId) || null;
  }

  getChefCount(excludeId = null) {
    return this.players.filter((p) => p.role === 'chef' && p.id !== excludeId).length;
  }

  emitStatus(msg, isError = false) {
    if (this.cb.onStatus) this.cb.onStatus(msg, isError);
  }

  ensurePeerLib() {
    if (typeof window === 'undefined' || !window.Peer) {
      this.emitStatus('無法載入 PeerJS 連線元件，請檢查網路後重新整理頁面。', true);
      return false;
    }
    return true;
  }

  createRoom(profile, stageIdx = 0, attempt = 0) {
    if (!this.ensurePeerLib()) return;
    if (attempt === 0) {
      this.leaveRoom(true);
      this.myProfile = { ...this.myProfile, ...profile };
      this.stageIdx = stageIdx;
      this.emitStatus('正在建立 P2P 房間...');
    }
    if (attempt > 6) {
      this.emitStatus('建立房間失敗（房號碰撞過多），請稍後再試。', true);
      return;
    }

    const code = generateRoomCode();
    const peerId = `${ROOM_PREFIX}${code}`;
    let opened = false;

    const peer = new window.Peer(peerId, {
      config: { iceServers: ICE_SERVERS },
      debug: 0,
    });
    this.peer = peer;

    peer.on('open', (id) => {
      opened = true;
      this.mode = 'host';
      this.roomCode = code;
      this.myId = id;
      const role = this.myProfile.role === 'chef' ? 'chef' : 'shrimp';
      this.players = [
        {
          id,
          name: (this.myProfile.name || '房主蝦').slice(0, 10),
          role,
          speciesId: this.myProfile.speciesId || 'white',
          accessoryId: this.myProfile.accessoryId || 'none',
          isHost: true,
        },
      ];
      this.emitStatus(`✅ 房間 ${code} 已建立！把連結或房號傳給朋友吧！`);
      this.broadcastLobby();
    });

    peer.on('connection', (conn) => {
      this.setupHostConnection(conn);
    });

    peer.on('error', (err) => {
      if (!opened && err && err.type === 'unavailable-id') {
        try { peer.destroy(); } catch {}
        this.createRoom(profile, stageIdx, attempt + 1);
        return;
      }
      this.emitStatus(`連線錯誤：${(err && err.type) || '未知錯誤'}`, true);
    });

    peer.on('disconnected', () => {
      if (this.peer === peer && this.mode === 'host') {
        try { peer.reconnect(); } catch {}
      }
    });
  }

  setupHostConnection(conn) {
    conn.on('open', () => {
      this.connections.set(conn.peer, conn);
    });

    conn.on('data', (msg) => {
      if (!msg || typeof msg !== 'object') return;
      this.handleHostIncoming(conn, msg);
    });

    const removePeer = () => {
      const existed = this.connections.delete(conn.peer);
      const pIdx = this.players.findIndex((p) => p.id === conn.peer);
      let leftPlayer = null;
      if (pIdx >= 0) {
        leftPlayer = this.players[pIdx];
        this.players.splice(pIdx, 1);
      }
      if (existed || leftPlayer) {
        if (this.cb.onPeerLeft && leftPlayer) this.cb.onPeerLeft(conn.peer, leftPlayer);
        this.broadcastLobby(leftPlayer ? `${leftPlayer.name} 已離開房間` : '');
      }
    };

    conn.on('close', removePeer);
    conn.on('error', removePeer);
  }

  handleHostIncoming(conn, msg) {
    if (msg.type === 'join') {
      const existing = this.players.find((p) => p.id === conn.peer);
      let assignedRole = msg.role === 'chef' ? 'chef' : 'shrimp';
      let notice = '';
      if (assignedRole === 'chef' && this.getChefCount(conn.peer) >= MAX_CHEFS) {
        assignedRole = 'shrimp';
        notice = '老闆名額已滿（最多 2 位），已自動安排為活蝦！';
      }
      const entry = {
        id: conn.peer,
        name: String(msg.name || '訪客蝦').trim().slice(0, 10) || '訪客蝦',
        role: assignedRole,
        speciesId: msg.speciesId || 'white',
        accessoryId: msg.accessoryId || 'none',
        isHost: false,
      };
      if (existing) {
        Object.assign(existing, entry);
      } else {
        this.players.push(entry);
      }
      this.emitStatus(`🎉 ${entry.name} 加入房間！`);
      this.broadcastLobby(notice);
      return;
    }

    if (msg.type === 'set_role') {
      const p = this.players.find((x) => x.id === conn.peer);
      if (!p) return;
      const desired = msg.role === 'chef' ? 'chef' : 'shrimp';
      if (desired === 'chef' && this.getChefCount(p.id) >= MAX_CHEFS) {
        this.sendTo(conn.peer, { type: 'notice', text: '👨‍🍳 老闆名額已滿（最多 2 位）！' });
        return;
      }
      p.role = desired;
      this.broadcastLobby(`${p.name} 切換為${desired === 'chef' ? '👨‍🍳 老闆' : '🦐 活蝦'}`);
      return;
    }

    if (msg.type === 'update_profile') {
      const p = this.players.find((x) => x.id === conn.peer);
      if (!p) return;
      if (msg.name) p.name = String(msg.name).trim().slice(0, 10) || p.name;
      if (msg.speciesId) p.speciesId = msg.speciesId;
      if (msg.accessoryId) p.accessoryId = msg.accessoryId;
      this.broadcastLobby();
      return;
    }

    if (this.cb.onClientMessage) {
      this.cb.onClientMessage(conn.peer, msg);
    }
  }

  joinRoom(rawCode, profile) {
    if (!this.ensurePeerLib()) return;
    const code = String(rawCode || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (code.length !== 4) {
      this.emitStatus('請輸入正確的 4 碼房號！', true);
      return;
    }

    this.leaveRoom(true);
    this.myProfile = { ...this.myProfile, ...profile };
    this.emitStatus(`正在連線至房間 ${code}...`);

    const peer = new window.Peer({
      config: { iceServers: ICE_SERVERS },
      debug: 0,
    });
    this.peer = peer;

    if (this._joinTimer) clearTimeout(this._joinTimer);
    this._joinTimer = setTimeout(() => {
      if (this.mode !== 'client') {
        this.emitStatus('連線逾時：找不到此房間，或網路環境阻擋 P2P 直連。', true);
        this.leaveRoom(true);
      }
    }, 9000);

    peer.on('open', (id) => {
      this.myId = id;
      const conn = peer.connect(`${ROOM_PREFIX}${code}`, { reliable: true });
      this.hostConn = conn;

      conn.on('open', () => {
        if (this._joinTimer) {
          clearTimeout(this._joinTimer);
          this._joinTimer = null;
        }
        this.mode = 'client';
        this.roomCode = code;
        this.emitStatus(`✅ 已加入房間 ${code}！`);
        conn.send({
          type: 'join',
          name: (this.myProfile.name || '訪客蝦').slice(0, 10),
          speciesId: this.myProfile.speciesId || 'white',
          accessoryId: this.myProfile.accessoryId || 'none',
          role: this.myProfile.role === 'chef' ? 'chef' : 'shrimp',
        });
      });

      conn.on('data', (msg) => {
        if (!msg || typeof msg !== 'object') return;
        this.handleClientIncoming(msg);
      });

      const onDrop = () => {
        if (this.mode === 'client') {
          this.leaveRoom(true);
          if (this.cb.onDisconnected) this.cb.onDisconnected('房主已離線，房間已關閉。');
        }
      };
      conn.on('close', onDrop);
      conn.on('error', onDrop);
    });

    peer.on('error', (err) => {
      if (this._joinTimer) {
        clearTimeout(this._joinTimer);
        this._joinTimer = null;
      }
      const msg = err && err.type === 'peer-unavailable'
        ? `找不到房間 ${code}，請確認房號是否正確且房主在線。`
        : `連線失敗：${(err && err.type) || '請稍後再試'}`;
      this.emitStatus(msg, true);
      this.leaveRoom(true);
    });
  }

  handleClientIncoming(msg) {
    if (msg.type === 'lobby') {
      this.roomCode = msg.roomCode || this.roomCode;
      this.stageIdx = Number(msg.stageIdx || 0);
      this.players = Array.isArray(msg.players) ? msg.players : [];
      if (msg.notice) this.emitStatus(msg.notice);
      if (this.cb.onLobbyUpdate) this.cb.onLobbyUpdate(this.getLobbyState());
      return;
    }

    if (msg.type === 'notice') {
      this.emitStatus(msg.text || '', true);
      return;
    }

    if (msg.type === 'start') {
      this.stageIdx = Number(msg.stageIdx || 0);
      this.players = Array.isArray(msg.players) ? msg.players : this.players;
      if (this.cb.onMatchStart) {
        this.cb.onMatchStart({
          isHost: false,
          stageIdx: this.stageIdx,
          players: this.players,
          duration: msg.duration || 75,
        });
      }
      return;
    }

    if (msg.type === 'back_to_lobby') {
      if (this.cb.onBackToLobby) this.cb.onBackToLobby();
      return;
    }

    if (this.cb.onHostMessage) {
      this.cb.onHostMessage(msg);
    }
  }

  getLobbyState() {
    return {
      mode: this.mode,
      isHost: this.mode === 'host',
      roomCode: this.roomCode,
      stageIdx: this.stageIdx,
      myId: this.myId,
      players: this.players,
      chefCount: this.getChefCount(),
      maxChefs: MAX_CHEFS,
    };
  }

  setMyRole(role) {
    const desired = role === 'chef' ? 'chef' : 'shrimp';
    this.myProfile.role = desired;
    if (this.mode === 'host') {
      const me = this.getMyPlayer();
      if (!me) return false;
      if (desired === 'chef' && this.getChefCount(me.id) >= MAX_CHEFS) {
        this.emitStatus('👨‍🍳 老闆名額已滿（最多 2 位）！', true);
        return false;
      }
      me.role = desired;
      this.broadcastLobby(`${me.name} 切換為${desired === 'chef' ? '👨‍🍳 老闆' : '🦐 活蝦'}`);
      return true;
    }
    if (this.mode === 'client') {
      this.sendToHost({ type: 'set_role', role: desired });
      return true;
    }
    return false;
  }

  setStageIdx(idx) {
    if (this.mode !== 'host') return;
    this.stageIdx = idx;
    this.broadcastLobby();
  }

  updateMyProfile(profile) {
    this.myProfile = { ...this.myProfile, ...profile };
    if (this.mode === 'host') {
      const me = this.getMyPlayer();
      if (me) {
        if (profile.name) me.name = String(profile.name).trim().slice(0, 10) || me.name;
        if (profile.speciesId) me.speciesId = profile.speciesId;
        if (profile.accessoryId) me.accessoryId = profile.accessoryId;
      }
      this.broadcastLobby();
    } else if (this.mode === 'client') {
      this.sendToHost({ type: 'update_profile', ...profile });
    }
  }

  broadcast(msg) {
    if (this.mode !== 'host') return;
    for (const conn of this.connections.values()) {
      if (conn && conn.open) {
        try { conn.send(msg); } catch {}
      }
    }
  }

  sendTo(peerId, msg) {
    const conn = this.connections.get(peerId);
    if (conn && conn.open) {
      try { conn.send(msg); } catch {}
    }
  }

  sendToHost(msg) {
    if (this.mode !== 'client' || !this.hostConn || !this.hostConn.open) return;
    try { this.hostConn.send(msg); } catch {}
  }

  broadcastLobby(notice = '') {
    if (this.mode === 'host') {
      this.broadcast({
        type: 'lobby',
        roomCode: this.roomCode,
        stageIdx: this.stageIdx,
        players: this.players,
        maxChefs: MAX_CHEFS,
        notice,
      });
    }
    if (notice) this.emitStatus(notice);
    if (this.cb.onLobbyUpdate) this.cb.onLobbyUpdate(this.getLobbyState());
  }

  startMatch(duration = 75) {
    if (this.mode !== 'host' || this.players.length === 0) return;
    const payload = {
      type: 'start',
      stageIdx: this.stageIdx,
      players: this.players.map((p) => ({ ...p })),
      duration,
    };
    this.broadcast(payload);
    if (this.cb.onMatchStart) {
      this.cb.onMatchStart({
        isHost: true,
        stageIdx: this.stageIdx,
        players: payload.players,
        duration,
      });
    }
  }

  returnAllToLobby() {
    if (this.mode === 'host') {
      this.broadcast({ type: 'back_to_lobby' });
      this.broadcastLobby('已回到房間等待室，可調整陣營再開下一局！');
    }
  }

  leaveRoom(silent = false) {
    if (this._joinTimer) {
      clearTimeout(this._joinTimer);
      this._joinTimer = null;
    }
    for (const conn of this.connections.values()) {
      try { conn.close(); } catch {}
    }
    this.connections.clear();
    if (this.hostConn) {
      try { this.hostConn.close(); } catch {}
      this.hostConn = null;
    }
    if (this.peer) {
      try { this.peer.destroy(); } catch {}
      this.peer = null;
    }
    this.mode = 'idle';
    this.roomCode = '';
    this.myId = '';
    this.players = [];
    if (!silent && this.cb.onLobbyUpdate) {
      this.cb.onLobbyUpdate(this.getLobbyState());
    }
  }
}
