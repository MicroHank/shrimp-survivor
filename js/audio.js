// Procedural Web Audio API sound synthesizer (no external audio files required)

class SoundManager {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.75;
    this.noiseBuffer = null;
  }

  configure({ soundEnabled, volume }) {
    if (typeof soundEnabled === 'boolean') this.enabled = soundEnabled;
    if (typeof volume === 'number') this.volume = Math.max(0, Math.min(1, volume));
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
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

  playEndingSfx(endingId) {
    if (endingId === 'grilled' || endingId === 'tempura' || endingId === 'three_cup') {
      // Sizzle / deep fry crackle
      this.noise(0.95, 3600, 'highpass', 0.16);
      this.noise(0.65, 2200, 'bandpass', 0.12, 0.15);
      this.tone(320, 160, 0.3, 'triangle', 0.1, 0.05);
    } else if (endingId === 'salt_baked') {
      // Salt shake + steam
      for (let i = 0; i < 4; i++) {
        this.noise(0.08, 4500, 'highpass', 0.12, i * 0.14);
      }
      this.noise(0.7, 2800, 'bandpass', 0.1, 0.55);
    } else if (endingId === 'thai_sauce') {
      // Splash + sour sparkle
      this.noise(0.38, 1100, 'bandpass', 0.18);
      this.tone(600, 260, 0.22, 'sine', 0.13);
      this.tone(920, 1280, 0.2, 'triangle', 0.1, 0.28);
    } else if (endingId === 'garlic_steam') {
      // Steam hiss
      this.noise(0.9, 2900, 'highpass', 0.14);
      this.tone(440, 290, 0.38, 'sine', 0.09, 0.1);
    } else if (endingId === 'beer_drunk') {
      // Fizzy bubbles + hiccup tone
      this.noise(0.75, 4200, 'highpass', 0.11);
      this.tone(340, 520, 0.09, 'sine', 0.12, 0.2);
      this.tone(420, 220, 0.18, 'triangle', 0.12, 0.45);
    } else {
      // Sushi gong / wooden clap
      this.tone(360, 190, 0.12, 'triangle', 0.16);
      this.tone(540, 540, 0.45, 'sine', 0.11, 0.18);
    }
  }
}

export const sound = new SoundManager();
