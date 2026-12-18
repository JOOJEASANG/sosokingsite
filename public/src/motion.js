// Fixed-step physics, interpolated presentation. Never feed render samples
// back into the duel. At a hit stop both poses hold on the exact contact.
const linear = ['x', 'y', 'z', 'stride', 'walkX', 'walkZ', 'speed'];
export function blendAngle(a, b, alpha) {
  const d = b - a;
  return a + Math.atan2(Math.sin(d), Math.cos(d)) * alpha;
}

export class Motion {
  constructor() {
    this.prev = Array.from({ length: 6 }, () => ({}));
    this.sample = Array.from({ length: 6 }, () => ({}));
    this.reset();
  }
  reset() {
    this.before = null;
  }
  capture(duel) {
    this.before = duel.fighters;
    this.tick = duel.ticks;
    for (const f of duel.fighters) Object.assign(this.prev[f.id], f);
  }
  at(duel, alpha) {
    if (this.before !== duel.fighters || duel.freeze || duel.ticks === this.tick || alpha >= 1) {
      this.time = duel.ticks;
      return duel.fighters;
    }
    this.sample.length = duel.fighters.length;
    this.time = this.tick + (duel.ticks - this.tick) * alpha;
    for (const f of duel.fighters) {
      const last = this.prev[f.id];
      const out = Object.assign((this.sample[f.id] ??= {}), f);
      for (const k of linear) out[k] = last[k] + (f[k] - last[k]) * alpha;
      out.facing = blendAngle(last.facing, f.facing, alpha);
      out.yaw = blendAngle(last.yaw, f.yaw, alpha);
      out.pitch = blendAngle(last.pitch, f.pitch, alpha);
      if (last.state === f.state && last.move === f.move) out.frame = last.frame + (f.frame - last.frame) * alpha;
    }
    return this.sample;
  }
}
