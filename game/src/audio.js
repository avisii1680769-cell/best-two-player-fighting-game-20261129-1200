// Ember Clash — procedural WebAudio sound effects. No audio files: every
// sound is a few oscillators and a burst of filtered noise, made on the fly.
export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.master = null;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, filterFreq, type = 'lowpass') {
    if (!this.ensure() || this.muted) return;
    const t = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);
    src.start(t);
  }

  punch(damage) {
    this.noise(0.12, 0.9, 300);
    this.tone(110, 0.14, 'sine', 0.9, 45);
    if (damage >= 10) this.noise(0.2, 0.7, 900, 'bandpass');
  }

  block() {
    this.tone(620, 0.08, 'square', 0.25, 420);
    this.noise(0.07, 0.4, 3200, 'highpass');
  }

  whoosh() {
    this.noise(0.35, 0.5, 1400, 'bandpass');
    this.tone(220, 0.3, 'sawtooth', 0.12, 660);
  }

  jump() {
    this.tone(280, 0.12, 'sine', 0.18, 520);
  }

  bell() {
    this.tone(880, 0.5, 'sine', 0.35);
    this.tone(1320, 0.4, 'sine', 0.18);
  }

  ko() {
    this.noise(0.6, 1.0, 180);
    this.tone(70, 0.55, 'sine', 1.0, 28);
    this.tone(55, 0.7, 'triangle', 0.6, 24);
  }

  denied() {
    this.tone(180, 0.09, 'square', 0.18, 140);
  }

  win() {
    [523, 659, 784, 1047].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.35, 'triangle', 0.3), i * 110);
    });
  }
}
