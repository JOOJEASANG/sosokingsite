// Small, fully synthesized arcade sound bank. The audio graph starts on a user gesture.
export class Sound {
  constructor(enabled) {
    this.enabled = enabled;
    this.step = 0;
  }
  open() {
    if (!this.enabled) return;
    if (!this.ctx) {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      const c = (this.ctx = new Audio());
      this.out = c.createGain();
      this.out.gain.value = 0.49;
      this.out.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
  }
  toggle() {
    this.enabled = !this.enabled;
    this.open();
    if (this.out) this.out.gain.value = this.enabled ? 0.49 : 0;
    this.play('ui');
  }
  tone(start, end, length, amount, type = 'sine', after = 0) {
    const c = this.ctx,
      now = c.currentTime + after;
    const g = c.createGain();
    let node;
    if (type === 'noise') {
      node = c.createBufferSource();
      node.buffer = this.noise;
      const filter = c.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 0.78;
      filter.frequency.setValueAtTime(start, now);
      filter.frequency.exponentialRampToValueAtTime(end, now + length);
      node.connect(filter);
      filter.connect(g);
    } else {
      node = c.createOscillator();
      node.type = type;
      node.frequency.setValueAtTime(start, now);
      node.frequency.exponentialRampToValueAtTime(end, now + length);
      node.connect(g);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(amount, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + length);
    g.connect(this.out);
    node.start(now);
    node.stop(now + length + 0.01);
  }
  play(event, big = false, kind) {
    if (!this.ctx || !this.enabled) return;
    const t = this.tone.bind(this);
    if (event === 'ui') {
      t(490, 810, 0.115, 0.25, 'triangle');
      t(970, 1120, 0.1, 0.12, 'sine', 0.044);
    }
    if (event === 'swing') {
      if (kind === 'grip') t(830, 380, 0.09, 0.16, 'noise');
      else if (['spin', 'jumpSide', 'round', 'front', 'sweep'].includes(kind)) t(1600, 160, 0.18, 0.34, 'noise');
      else t(1100, 270, 0.09, 0.28, 'noise');
    }
    if (event === 'dash') t(2300, 130, 0.17, 0.32, 'noise');
    if (event === 'wall') {
      t(165, 48, 0.41, 0.81);
      t(680, 140, 0.32, 0.57, 'noise');
      t(312, 84, 0.27, 0.3, 'triangle', 0.045);
    }
    if (event === 'slip' || event === 'evade') t(1850, 420, 0.24, 0.32, 'noise');
    if (event === 'grip' || event === 'break') {
      t(550, 130, 0.18, 0.49, 'noise');
      t(230, 80, 0.19, 0.35, 'triangle');
    }
    if (event === 'block' || event === 'perfect' || event === 'crack') {
      t(2180, 420, 0.245, 0.56, 'noise');
      t(682, 189, 0.2, 0.33, 'triangle');
      if (event === 'perfect') t(1240, 2060, 0.28, 0.23, 'sine', 0.035);
      if (event === 'crack') t(430, 48, 0.35, 0.5, 'sawtooth');
    }
    if (event === 'switch') t(630, 900, 0.18, 0.22, 'triangle');
    if (event === 'hit') {
      t(184, 36, big ? 0.36 : 0.23, 0.9);
      t(big ? 2100 : 3300, 190, big ? 0.39 : 0.21, 0.8, 'noise');
      t(510, 80, 0.087, 0.41, 'triangle');
      if (kind === 'grip') t(84, 32, 0.31, 0.7, 'sine');
      else if (big) t(106, 42, 0.47, 0.65, 'sine', 0.05);
    }
    if (event === 'rush' || event === 'counter') {
      t(120, 1460, 0.42, 0.57, 'noise');
      t(200, 800, 0.26, 0.27, 'triangle');
      t(1550, 330, 0.33, 0.24, 'sine', 0.052);
    }
    if (event === 'go' || event === 'reset') {
      t(event === 'go' ? 880 : 442, 440, 0.41, 0.42, 'triangle');
      t(180, 44, 0.25, 0.4);
    }
    if (event === 'end') {
      t(290, 32, 0.7, 0.86, 'triangle');
      t(1900, 50, 0.69, 0.63, 'noise');
    }
    if (event === 'result') {
      (big ? [293.7, 369.99, 440, 587.3, 880] : [330, 294, 261.6, 220, 165]).forEach((freq, i) =>
        t(freq, freq, 0.58, 0.21, 'triangle', 0.121 * i),
      );
    }
  }
  beat(ticks, place) {
    const interval = place === 'dojo' ? 10 : place === 'port' ? 7 : 8;
    if (!this.ctx || !this.enabled || ticks % interval !== 0 || ticks === this.step) return;
    this.step = ticks;
    const n = (ticks / interval) % 32,
      root = (place === 'port' ? [41.2, 55, 49, 61.74] : [55, 55, 65.41, 49])[Math.floor(n / 8)];
    if (place === 'dojo') {
      if ([0, 3, 6].includes(n % 8)) this.tone(126, 47, 0.48, n % 8 === 0 ? 0.25 : 0.13);
      const note = { 0: 293.66, 6: 349.23, 10: 392, 12: 440, 16: 523.25, 19: 440, 24: 392, 27: 293.66 }[n];
      if (note) {
        this.tone(note * 1.01, note, 0.61, 0.088, 'triangle');
        this.tone(note * 2, note * 2, 0.19, 0.03);
      }
      return;
    }
    if (place === 'port' && n % 4 === 3) this.tone(340, 60, 0.14, 0.1, 'sawtooth');
    if (n % 4 === 0) this.tone(118, 37, 0.26, 0.27);
    if (n % 8 === 4) this.tone(1800, 310, 0.19, 0.145, 'noise');
    if (n % 4 === 2) this.tone(6420, 4280, 0.07, 0.075, 'noise');
    if ([0, 3, 6].includes(n % 8)) this.tone(root, root, 0.33, 0.108, 'triangle');
    if (n % 8 === 1 || n % 8 === 6) this.tone(root * 4, root * 4, 0.21, 0.035, 'triangle');
  }
}
