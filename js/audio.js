// Procedural Web Audio API SFX + Dynamic 8-bit Chiptune BGM (no external audio files required)

// Helper: MIDI note number -> frequency (Hz)
function midiToFreq(note) {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// 0 = rest; numbers are MIDI note values
const TRACKS = {
  // 可愛水族箱大廳 (118 BPM, C Major, 32 steps = 2 bars of 16ths)
  menu: {
    bpm: 118,
    leadType: 'triangle',
    leadGain: 0.12,
    arpType: 'sine',
    arpGain: 0.05,
    bassType: 'triangle',
    bassGain: 0.11,
    lead: [
      72, 0, 76, 0, 79, 0, 76, 74,   72, 0, 74, 0, 76, 0, 0, 0,
      77, 0, 81, 0, 79, 0, 76, 0,    74, 0, 72, 0, 74, 0, 0, 0,
    ],
    arp: [
      60, 64, 67, 72, 60, 64, 67, 72,  60, 64, 67, 72, 60, 64, 67, 72,
      65, 69, 72, 77, 64, 67, 72, 76,  62, 65, 69, 74, 67, 71, 74, 79,
    ],
    bass: [
      48, 0, 0, 0, 55, 0, 0, 0,   48, 0, 0, 0, 52, 0, 55, 0,
      53, 0, 0, 0, 52, 0, 0, 0,   50, 0, 0, 0, 55, 0, 0, 0,
    ],
    kick:  [1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0],
    snare: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    hat:   [0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0],
  },

  // 可愛街機 8-bit 歡樂逃生 (C Major catchy arcade theme, 32 steps)
  play: {
    bpm: 134,
    leadType: 'square',
    leadGain: 0.085,
    arpType: 'triangle',
    arpGain: 0.055,
    bassType: 'triangle',
    bassGain: 0.14,
    lead: [
      72, 76, 79, 0, 84, 0, 79, 76,   77, 0, 79, 81, 79, 0, 76, 0,
      74, 77, 81, 0, 79, 0, 77, 74,   76, 74, 72, 74, 76, 0, 79, 0,
    ],
    arp: [
      60, 64, 67, 72, 60, 64, 67, 72,  65, 69, 72, 77, 60, 64, 67, 72,
      62, 65, 69, 74, 67, 71, 74, 79,  64, 67, 72, 76, 67, 71, 74, 79,
    ],
    bass: [
      48, 0, 48, 55, 48, 0, 52, 55,   53, 0, 53, 60, 48, 0, 55, 0,
      50, 0, 50, 57, 55, 0, 55, 62,   48, 0, 52, 55, 55, 52, 50, 47,
    ],
    kick:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
    hat:   [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1],
  },

  // 被抓緊急掙脫 (168 BPM, D Minor tension pulse, 16 steps)
  capture: {
    bpm: 168,
    leadType: 'square',
    leadGain: 0.08,
    arpType: 'sawtooth',
    arpGain: 0.04,
    bassType: 'sawtooth',
    bassGain: 0.09,
    lead: [
      74, 0, 77, 0, 81, 0, 80, 0,   74, 0, 77, 0, 82, 81, 79, 0,
    ],
    arp: [
      62, 65, 69, 74, 62, 65, 69, 74,  62, 65, 68, 74, 64, 67, 70, 76,
    ],
    bass: [
      50, 50, 0, 50, 50, 50, 0, 50,  50, 50, 0, 50, 53, 52, 50, 49,
    ],
    kick:  [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 1, 1, 0],
    snare: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },

  // 熱血 Boss 戰 (E Minor heroic chiptune rock, 32 steps)
  boss: {
    bpm: 158,
    leadType: 'sawtooth',
    leadGain: 0.09,
    arpType: 'square',
    arpGain: 0.048,
    bassType: 'sawtooth',
    bassGain: 0.11,
    lead: [
      76, 0, 76, 79, 83, 0, 82, 79,   76, 0, 74, 76, 79, 0, 78, 74,
      72, 0, 72, 76, 79, 0, 78, 76,   74, 76, 78, 79, 83, 0, 81, 79,
    ],
    arp: [
      52, 59, 64, 67, 52, 59, 64, 67,  50, 57, 62, 66, 50, 57, 62, 66,
      48, 55, 60, 64, 48, 55, 60, 64,  47, 54, 59, 63, 47, 54, 59, 63,
    ],
    bass: [
      40, 40, 40, 47, 40, 40, 43, 47,  38, 38, 38, 45, 38, 38, 42, 45,
      36, 36, 36, 43, 36, 36, 40, 43,  35, 35, 42, 47, 35, 42, 47, 46,
    ],
    kick:  [1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0, 1, 1, 1, 0],
    snare: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 1, 1],
    hat:   [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
};

class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.75;
    this.bgmEnabled = true;
    this.bgmVolume = 0.55;
    this.bgmDuck = false;
    this.noiseBuffer = null;

    // BGM graph & sequencer state
    this.bgmBus = null;
    this.bgmFilter = null;
    this.bgmTimer = null;
    this.iosAudioEl = null;
    this.iosSilentPlayed = false;
    this.desiredTrack = 'menu';
    this.currentTrack = 'none';
    this.stageIdx = 0;
    this.bossEnraged = false;
    this.stepIndex = 0;
    this.nextNoteTime = 0;

    // Pause audio cleanly when user switches tabs or minimizes on mobile
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!this.ctx) return;
        if (document.hidden) {
          this.ctx.suspend().catch(() => {});
        } else if (this.enabled || this.bgmEnabled) {
          this.ctx.resume().then(() => {
            if (this.ctx) {
              this.nextNoteTime = this.ctx.currentTime + 0.05;
              this.updateBgmGain();
            }
          }).catch(() => {});
        }
      });
    }
  }

  isRunning() {
    return Boolean(this.ctx && this.ctx.state === 'running');
  }

  configure({ soundEnabled, volume, bgmEnabled, bgmVolume }) {
    if (typeof soundEnabled === 'boolean') this.enabled = soundEnabled;
    if (typeof volume === 'number') this.volume = Math.max(0, Math.min(1, volume));
    if (typeof bgmEnabled === 'boolean') this.bgmEnabled = bgmEnabled;
    if (typeof bgmVolume === 'number') this.bgmVolume = Math.max(0, Math.min(1, bgmVolume));
    this.updateBgmGain();
  }

  updateBgmGain() {
    if (!this.bgmBus || !this.ctx) return;
    const duckMult = this.bgmDuck ? 0.28 : 1.0;
    const target = this.bgmEnabled ? this.bgmVolume * duckMult * 0.65 : 0.0001;
    this.bgmBus.gain.setTargetAtTime(Math.max(0.0001, target), this.ctx.currentTime, 0.04);
  }

  unlock() {
    if (typeof window === 'undefined') return;

    // iOS 17+: switch audio session to playback so sound works even with silent switch ON
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession && navigator.audioSession.type !== 'playback') {
        navigator.audioSession.type = 'playback';
      }
    } catch {
      // Ignore unsupported audioSession API
    }

    // Older iOS WKWebView (Chrome/Safari on iOS): play a tiny silent <audio> element once
    // inside the user gesture to switch the WebView out of muted ambient mode.
    if (!this.iosSilentPlayed && typeof Audio !== 'undefined') {
      try {
        if (!this.iosAudioEl) {
          this.iosAudioEl = new Audio(
            'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA'
          );
          this.iosAudioEl.playsInline = true;
          this.iosAudioEl.setAttribute('playsinline', '');
          this.iosAudioEl.volume = 0.01;
        }
        const p = this.iosAudioEl.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            this.iosSilentPlayed = true;
          }).catch(() => {});
        } else {
          this.iosSilentPlayed = true;
        }
      } catch {
        // Ignore HTMLAudio restrictions
      }
    }

    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer();

      // Warm low-pass filter so 8-bit square/saw stays pleasant & non-harsh
      this.bgmFilter = this.ctx.createBiquadFilter();
      this.bgmFilter.type = 'lowpass';
      this.bgmFilter.frequency.value = 3400;

      this.bgmBus = this.ctx.createGain();
      this.bgmBus.gain.value = 0.0001;
      this.bgmBus.connect(this.bgmFilter);
      this.bgmFilter.connect(this.ctx.destination);
      this.updateBgmGain();
    }

    // Synchronously play a 1-sample silent buffer inside the gesture stack to unlock iOS WebKit
    try {
      const silentBuf = this.ctx.createBuffer(1, 1, 22050);
      const silentSrc = this.ctx.createBufferSource();
      silentSrc.buffer = silentBuf;
      silentSrc.connect(this.ctx.destination);
      silentSrc.start(0);
    } catch {
      // Ignore if buffer playback fails
    }

    // Resume handles both 'suspended' and iOS 'interrupted' states
    if (this.ctx.state !== 'running') {
      this.ctx.resume().then(() => {
        if (!this.ctx) return;
        this.updateBgmGain();
        this.nextNoteTime = this.ctx.currentTime + 0.05;
        if (this.desiredTrack && this.desiredTrack !== 'none' && !this.bgmTimer) {
          this.currentTrack = this.desiredTrack;
          this.stepIndex = 0;
          this.startBgmLoop();
        }
      }).catch(() => {});
    }

    if (this.desiredTrack && this.desiredTrack !== 'none' && !this.bgmTimer) {
      this.currentTrack = this.desiredTrack;
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.06;
      this.startBgmLoop();
    }
  }

  createNoiseBuffer() {
    const sampleRate = this.ctx.sampleRate;
    const len = sampleRate * 1.5;
    const buf = this.ctx.createBuffer(1, len, sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buf;
  }

  // --- Dynamic BGM Sequencer ---
  setBgmTrack(track, opts = {}) {
    if (typeof opts.stageIdx === 'number') this.stageIdx = opts.stageIdx;
    if (typeof opts.enraged === 'boolean') this.bossEnraged = opts.enraged;
    this.desiredTrack = track || 'none';

    if (!this.ctx || !this.bgmBus) return;

    if (this.desiredTrack === 'none') {
      this.currentTrack = 'none';
      this.stopBgmLoop();
      return;
    }

    if (this.currentTrack !== this.desiredTrack) {
      this.currentTrack = this.desiredTrack;
      this.stepIndex = 0;
      this.nextNoteTime = this.ctx.currentTime + 0.05;
    }
    if (!this.bgmTimer) {
      this.startBgmLoop();
    }
  }

  setBossEnraged(flag) {
    this.bossEnraged = Boolean(flag);
  }

  setBgmDuck(ducked) {
    this.bgmDuck = Boolean(ducked);
    this.updateBgmGain();
  }

  startBgmLoop() {
    if (this.bgmTimer || typeof setInterval === 'undefined') return;
    this.bgmTimer = setInterval(() => this.schedulerTick(), 35);
  }

  stopBgmLoop() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  schedulerTick() {
    if (!this.ctx || this.ctx.state !== 'running' || !this.bgmEnabled || this.bgmVolume <= 0.01) {
      if (this.ctx) this.nextNoteTime = this.ctx.currentTime + 0.08;
      return;
    }
    const trackDef = TRACKS[this.currentTrack];
    if (!trackDef) return;

    const now = this.ctx.currentTime;
    if (this.nextNoteTime < now - 0.2) {
      this.nextNoteTime = now + 0.05;
    }

    const lookAhead = 0.12;
    while (this.nextNoteTime < now + lookAhead) {
      let bpm = trackDef.bpm;
      let semitoneShift = 0;
      if (this.currentTrack === 'play') {
        bpm += Math.min(24, this.stageIdx * 2.4);
      } else if (this.currentTrack === 'boss' && this.bossEnraged) {
        bpm = 176;
        semitoneShift = 1;
      }

      const stepDur = 60 / bpm / 4; // 16th note duration
      this.scheduleStep(trackDef, this.stepIndex, this.nextNoteTime, stepDur, semitoneShift);
      this.nextNoteTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % trackDef.lead.length;
    }
  }

  scheduleStep(tr, idx, time, stepDur, semitoneShift = 0) {
    const leadNote = tr.lead[idx];
    if (leadNote > 0) {
      this.playBgmNote(
        midiToFreq(leadNote + semitoneShift),
        time,
        stepDur * 1.45,
        tr.leadType,
        tr.leadGain
      );
    }

    const arpNote = tr.arp[idx];
    if (arpNote > 0) {
      this.playBgmNote(
        midiToFreq(arpNote + semitoneShift),
        time,
        stepDur * 0.78,
        tr.arpType,
        tr.arpGain
      );
    }

    const bassNote = tr.bass[idx];
    if (bassNote > 0) {
      this.playBgmNote(
        midiToFreq(bassNote + semitoneShift),
        time,
        stepDur * 1.15,
        tr.bassType,
        tr.bassGain
      );
    }

    if (tr.kick[idx]) this.playBgmDrum('kick', time);
    if (tr.snare[idx]) this.playBgmDrum('snare', time);
    if (tr.hat[idx]) this.playBgmDrum('hat', time);
  }

  playBgmNote(freq, time, dur, type, gainVal) {
    if (!this.bgmBus) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(gainVal, time + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, time + Math.max(0.03, dur));
    osc.connect(g);
    g.connect(this.bgmBus);
    osc.start(time);
    osc.stop(time + dur + 0.015);
  }

  playBgmDrum(kind, time) {
    if (!this.bgmBus) return;
    if (kind === 'kick') {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, time);
      osc.frequency.exponentialRampToValueAtTime(38, time + 0.09);
      g.gain.setValueAtTime(0.26, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.11);
      osc.connect(g);
      g.connect(this.bgmBus);
      osc.start(time);
      osc.stop(time + 0.12);
    } else if (kind === 'snare' && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1850, time);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.085);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.bgmBus);
      src.start(time);
      src.stop(time + 0.095);
    } else if (kind === 'hat' && this.noiseBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(5800, time);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.042, time);
      g.gain.exponentialRampToValueAtTime(0.0001, time + 0.035);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.bgmBus);
      src.start(time);
      src.stop(time + 0.042);
    }
  }

  // --- SFX Helpers ---
  canPlay() {
    return this.enabled && this.volume > 0.01 && this.ctx && this.ctx.state === 'running';
  }

  tone(freq, endFreq, dur, type = 'sine', gainVal = 0.14, delay = 0) {
    if (!this.canPlay()) return;
    const t = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq && endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t + dur);
    }
    const peak = gainVal * this.volume;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g);
    g.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur = 0.18, filterFreq = 1200, filterType = 'bandpass', gainVal = 0.12, delay = 0) {
    if (!this.canPlay() || !this.noiseBuffer) return;
    const t = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(filterFreq, t);
    const g = this.ctx.createGain();
    const peak = gainVal * this.volume;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.ctx.destination);
    src.start(t);
    src.stop(t + dur + 0.02);
  }

  playClick() {
    this.tone(520, 680, 0.06, 'triangle', 0.09);
  }

  playXP() {
    this.tone(620 + Math.random() * 140, 980 + Math.random() * 120, 0.09, 'sine', 0.09);
  }

  playCoin() {
    this.tone(987, 987, 0.08, 'sine', 0.11, 0);
    this.tone(1318, 1318, 0.16, 'sine', 0.12, 0.065);
  }

  playHeal() {
    this.tone(440, 660, 0.14, 'triangle', 0.12, 0);
    this.tone(660, 880, 0.18, 'sine', 0.12, 0.1);
  }

  playNearMiss() {
    this.tone(480, 1080, 0.16, 'triangle', 0.14);
    this.noise(0.12, 2600, 'highpass', 0.08);
  }

  playDangerPing() {
    this.tone(760, 620, 0.12, 'square', 0.045);
  }

  playShieldBlock() {
    this.tone(360, 920, 0.2, 'sine', 0.16);
    this.noise(0.16, 2000, 'bandpass', 0.12);
  }

  playCaptureSnap() {
    this.noise(0.14, 700, 'bandpass', 0.22);
    this.tone(240, 90, 0.24, 'sawtooth', 0.16);
    this.tone(520, 160, 0.22, 'square', 0.08, 0.05);
  }

  playWiggle() {
    this.tone(260 + Math.random() * 140, 420 + Math.random() * 120, 0.06, 'triangle', 0.1);
    this.noise(0.05, 1600, 'bandpass', 0.07);
  }

  playEscapeSuccess() {
    this.noise(0.22, 1800, 'bandpass', 0.16);
    this.tone(400, 620, 0.12, 'triangle', 0.14, 0);
    this.tone(560, 840, 0.14, 'triangle', 0.14, 0.09);
    this.tone(780, 1180, 0.22, 'sine', 0.16, 0.18);
  }

  playSkill(speciesId) {
    if (speciesId === 'mantis') {
      this.noise(0.32, 420, 'lowpass', 0.28);
      this.tone(220, 45, 0.35, 'sawtooth', 0.2);
      this.tone(1100, 320, 0.16, 'square', 0.1);
    } else if (speciesId === 'thai') {
      this.noise(0.12, 1400, 'bandpass', 0.2);
      this.tone(320, 110, 0.22, 'square', 0.14);
      this.tone(640, 180, 0.14, 'triangle', 0.14, 0.06);
    } else if (speciesId === 'tiger') {
      this.noise(0.42, 950, 'bandpass', 0.16);
      this.tone(500, 220, 0.26, 'sine', 0.11);
    } else if (speciesId === 'crystal') {
      this.playAllyCall();
      this.tone(587, 1174, 0.28, 'sine', 0.13, 0.08);
    } else {
      // white shrimp tail jet
      this.noise(0.24, 2100, 'bandpass', 0.16);
      this.tone(300, 960, 0.19, 'triangle', 0.14);
    }
  }

  playAllyCall() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((n, i) => {
      this.tone(n, n * 1.05, 0.11, 'triangle', 0.12, i * 0.06);
    });
  }

  playLevelUp() {
    const notes = [523, 659, 784, 987, 1318];
    notes.forEach((n, i) => {
      this.tone(n, n, 0.18, 'triangle', 0.13, i * 0.07);
    });
  }

  playBossWarning() {
    for (let i = 0; i < 3; i++) {
      this.tone(190, 130, 0.24, 'sawtooth', 0.12, i * 0.34);
      this.tone(380, 240, 0.2, 'square', 0.06, i * 0.34);
    }
  }

  playBossHit() {
    this.noise(0.14, 900, 'lowpass', 0.18);
    this.tone(240, 80, 0.18, 'sawtooth', 0.15);
  }

  playVictory() {
    const notes = [523, 659, 784, 1046, 784, 1046, 1318];
    const times = [0, 0.1, 0.2, 0.32, 0.5, 0.62, 0.78];
    notes.forEach((n, i) => {
      this.tone(n, n, i === notes.length - 1 ? 0.5 : 0.14, 'triangle', 0.14, times[i]);
    });
  }

  // Hilarious descending 8-bit "wah-wah-waaah" ending jingle
  playEndingJingle() {
    if (!this.bgmEnabled && !this.enabled) return;
    const seq = [
      { f: 392, e: 370, d: 0.22, t: 0.0 },
      { f: 370, e: 349, d: 0.22, t: 0.24 },
      { f: 349, e: 330, d: 0.22, t: 0.48 },
      { f: 330, e: 294, d: 0.62, t: 0.72 },
    ];
    seq.forEach((n) => this.tone(n.f, n.e, n.d, 'sawtooth', 0.1, n.t));
  }

  playEndingSfx(endingId) {
    if (endingId === 'grilled' || endingId === 'tempura' || endingId === 'three_cup') {
      this.noise(0.95, 3600, 'highpass', 0.16);
      this.noise(0.65, 2200, 'bandpass', 0.12, 0.15);
      this.tone(320, 160, 0.3, 'triangle', 0.1, 0.05);
    } else if (endingId === 'salt_baked') {
      for (let i = 0; i < 4; i++) {
        this.noise(0.08, 4500, 'highpass', 0.12, i * 0.14);
      }
      this.noise(0.7, 2800, 'bandpass', 0.1, 0.55);
    } else if (endingId === 'thai_sauce') {
      this.noise(0.38, 1100, 'bandpass', 0.18);
      this.tone(600, 260, 0.22, 'sine', 0.13);
      this.tone(920, 1280, 0.2, 'triangle', 0.1, 0.28);
    } else if (endingId === 'garlic_steam') {
      this.noise(0.9, 2900, 'highpass', 0.14);
      this.tone(440, 290, 0.38, 'sine', 0.09, 0.1);
    } else if (endingId === 'beer_drunk') {
      this.noise(0.75, 4200, 'highpass', 0.11);
      this.tone(340, 520, 0.09, 'sine', 0.12, 0.2);
      this.tone(420, 220, 0.18, 'triangle', 0.12, 0.45);
    } else {
      this.tone(360, 190, 0.12, 'triangle', 0.16);
      this.tone(540, 540, 0.45, 'sine', 0.11, 0.18);
    }
  }
}

export const sound = new SoundManager();
