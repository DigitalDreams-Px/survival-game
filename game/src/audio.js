// audio.js — every sound is synthesised with WebAudio oscillators and
// filtered noise. No audio files, no network, and the game stays silent
// until the player first interacts (browser autoplay rules).

export function createAudio() {
  const state = { ctx: null, master: null, crackleTimer: null, muted: false };
  return {
    state,
    ensure() {
      if (state.ctx) {
        if (state.ctx.state === 'suspended') state.ctx.resume();
        return true;
      }
      try {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return false;
        state.ctx = new Ctx();
        state.master = state.ctx.createGain();
        state.master.gain.value = 0.35;
        state.master.connect(state.ctx.destination);
      } catch (e) {
        return false;
      }
      return true;
    },
    tone(freq, dur, type = 'sine', vol = 0.5, slideTo = null, delay = 0) {
      if (!state.ctx || state.muted) return;
      const t0 = state.ctx.currentTime + delay;
      const osc = state.ctx.createOscillator();
      const gain = state.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(state.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    },
    noise(dur, vol = 0.3, freq = 800, delay = 0) {
      if (!state.ctx || state.muted) return;
      const t0 = state.ctx.currentTime + delay;
      const len = Math.max(1, Math.floor(state.ctx.sampleRate * dur));
      const buf = state.ctx.createBuffer(1, len, state.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = state.ctx.createBufferSource();
      src.buffer = buf;
      const filter = state.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = freq;
      const gain = state.ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(state.master);
      src.start(t0);
    },
    play(name) {
      if (!this.ensure()) return;
      switch (name) {
        case 'chop': this.noise(0.09, 0.5, 500); this.tone(140, 0.08, 'triangle', 0.4, 70); break;
        case 'mine': this.noise(0.07, 0.45, 1800); this.tone(320, 0.06, 'square', 0.18, 180); break;
        case 'break': this.noise(0.22, 0.5, 700); this.tone(220, 0.18, 'triangle', 0.35, 60); break;
        case 'swing': this.noise(0.12, 0.25, 1200); break;
        case 'hit': this.noise(0.12, 0.5, 900); this.tone(180, 0.12, 'sawtooth', 0.3, 60); break;
        case 'pickup': this.tone(660, 0.09, 'sine', 0.35, 990); break;
        case 'eat': this.tone(420, 0.1, 'sine', 0.4, 560); this.tone(560, 0.12, 'sine', 0.35, 760, 0.09); break;
        case 'build': this.tone(196, 0.12, 'triangle', 0.4); this.tone(294, 0.14, 'triangle', 0.4, null, 0.1); this.tone(392, 0.2, 'triangle', 0.4, null, 0.2); break;
        case 'growl': this.tone(90, 0.5, 'sawtooth', 0.4, 55); this.noise(0.4, 0.2, 300); break;
        case 'howl': this.tone(620, 0.7, 'sine', 0.16, 880); this.tone(880, 0.5, 'sine', 0.1, 620, 0.5); break;
        case 'hurt': this.tone(200, 0.2, 'sawtooth', 0.4, 90); break;
        case 'dawn': this.tone(523, 0.25, 'sine', 0.3); this.tone(659, 0.25, 'sine', 0.3, null, 0.2); this.tone(784, 0.4, 'sine', 0.3, null, 0.4); break;
        case 'win': [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.35, 'triangle', 0.35, null, i * 0.16)); break;
        case 'lose': [392, 330, 262, 196].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.3, null, i * 0.2)); break;
        default: break;
      }
    },
    startCrackle() {
      if (!state.ctx || state.crackleTimer) return;
      state.crackleTimer = window.setInterval(() => {
        if (state.muted || !state.ctx) return;
        this.noise(0.05 + Math.random() * 0.06, 0.06 + Math.random() * 0.08, 2400 + Math.random() * 1200);
      }, 140);
    },
    stopCrackle() {
      if (state.crackleTimer) { window.clearInterval(state.crackleTimer); state.crackleTimer = null; }
    },
  };
}
