// RUSHDOWN • one simulation step is 1/60 s. No rendering, page or network dependencies.
export const HZ = 60,
  EDGE = 5.4,
  CLOCK = 60,
  INTRO = 95;
export const LEVELS = ['쉬움', '보통', '어려움'];
export const DODGE_COOLDOWN = 43;
export const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const { hypot, sin, cos, atan2, min, max } = Math;
const move = (kind, wind, total, reach, advance, damage, push, stun, lift = 0, power = false) => ({
  kind,
  wind,
  total,
  reach,
  advance,
  damage,
  push,
  stun,
  lift,
  power,
});
// Distances in metres, durations in ticks. Chains are based on committed inputs.
export const MOVES = {
  p: move('jab', 8, 22, 1.44, 0.37, 6, 0.17, 14),
  pp: move('cross', 8, 23, 1.58, 0.39, 7, 0.19, 16),
  ppp: move('hook', 10, 31, 1.55, 0.46, 11, 1.25, 23, 0.048, true),
  k: move('kick', 14, 32, 1.87, 0.39, 9, 0.34, 18),
  kp: move('cross', 9, 27, 1.58, 0.57, 9, 0.45, 17),
  kk: move('axe', 15, 40, 1.92, 0.53, 13, 1.55, 25, 0.072, true),
  pk: move('rise', 12, 33, 1.74, 0.47, 9, 0.28, 19, 0.127),
  pkp: move('hook', 10, 33, 1.72, 0.65, 12, 1.12, 20, 0.05, true),
  pkk: move('axe', 15, 40, 1.93, 0.68, 13, 1.73, 24, 0.06, true),
  kpk: move('axe', 14, 40, 1.97, 0.69, 12, 1.6, 21, 0.065, true),
  kpp: move('hook', 10, 32, 1.67, 0.51, 10, 1.2, 21, 0.052, true),
  ppk: move('axe', 13, 38, 1.91, 0.57, 14, 1.88, 25, 0.083, true),
  counter: move('counter', 7, 27, 2.1, 0.86, 17, 1.29, 28, 0.07, true),
  rush: move('rush', 19, 46, 1.94, 2.15, 24, 2.55, 31, 0.11, true),
};
function makeFighter(id) {
  const dir = id ? -1 : 1;
  return {
    id,
    x: -dir * 1.87,
    z: 0,
    y: 0,
    yaw: (dir * Math.PI) / 2,
    hp: 100,
    charge: 0,
    vx: 0,
    vz: 0,
    vy: 0,
    walkX: 0,
    walkZ: 0,
    stride: id * 2,
    speed: 0,
    state: 'free',
    frame: 0,
    duration: 0,
    cooldown: 0,
    key: '',
    move: null,
    touched: false,
    flash: 0,
    combo: 0,
    comboTime: 0,
    total: 0,
    buffer: [],
    punches: 0,
    slipX: 0,
    slipZ: 0,
    aiWait: 26,
    aiPlan: '',
    fallen: false,
    outside: false,
  };
}
function enter(f, state, duration = 0) {
  f.state = state;
  f.duration = duration;
  f.frame = 0;
  f.move = null;
  f.key = '';
  f.touched = false;
}
function target(f, o) {
  f.yaw = atan2(o.x - f.x, o.z - f.z);
}
function slide(f, x, z, amount) {
  f.x += x * amount;
  f.z += z * amount;
}
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
export class Duel {
  constructor({
    level = 1,
    practice = false,
    seed = Math.floor(Math.random() * 4294967296),
    emit = () => {},
  } = {}) {
    this.level = level;
    this.practice = practice;
    this.seed = seed;
    this.emit = emit;
    this.score = [0, 0];
    this.round = 1;
    this.best = 0;
    this.ticks = 0;
    this.dummy = false;
    this.reset();
  }
  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  reset() {
    this.fighters = [makeFighter(0), makeFighter(1)];
    this.phase = this.practice ? 'fight' : 'intro';
    this.clock = CLOCK * HZ;
    this.delay = this.practice ? 0 : INTRO;
    this.freeze = 0;
    this.cause = '';
    this.winner = -1;
    this.truce = 0;
    if (this.practice) {
      this.fighters[0].charge = 100;
      this.fighters[0].x = -0.82;
      this.fighters[1].x = 0.82;
    }
    this.emit('reset', this.round);
  }
  command(key, id = 0) {
    if (this.phase !== 'fight' || !['p', 'k', 'a', 'rush'].includes(key)) return;
    const f = this.fighters[id];
    if (key === 'rush' && f.charge < 100) {
      this.emit('low', f.id);
      return;
    }
    if (key === 'a' || key === 'rush') f.buffer.length = 0;
    const waiting = f.buffer.length;
    const ready = f.state === 'free' || (f.state === 'attack' && !f.touched && f.frame < 3);
    if (waiting < (ready ? 3 : 2))
      f.buffer.push({ key, until: this.ticks + (f.state === 'hit' ? 10 : 22) + waiting * 15 });
  }
  attack(f, o, key) {
    const m = MOVES[key];
    enter(f, 'attack', m.total);
    target(f, o);
    f.key = key;
    f.move = m;
    f.punches = key === 'p' || key === 'pp' || key === 'ppp' ? f.punches + 1 : 0;
    if (key === 'rush') {
      f.charge = 0;
      this.emit('rush', f.id);
    }
    if (key === 'counter') this.emit('counter', f.id);
  }
  ai(f, o) {
    const d = distance(f, o),
      lv = this.level,
      r = hypot(f.x, f.z);
    const ax = (o.x - f.x) / (d || 1),
      az = (o.z - f.z) / (d || 1);
    let x = 0,
      z = 0;
    if (this.practice && !this.dummy) return [0, 0];
    if (f.state === 'hit') {
      f.aiPlan = '';
      f.aiWait = [22, 5, 1][lv];
      return [0, 0];
    }
    if (f.aiWait > 0) f.aiWait--;
    if (f.state === 'attack' && f.aiPlan && f.frame >= f.move.wind + 1 && !f.buffer.length) {
      this.command(f.aiPlan[0], f.id);
      f.aiPlan = f.aiPlan.slice(1);
    }
    if (f.state !== 'free') return [0, 0];
    if (this.practice) {
      if (d > 1.54) return [ax * 0.65, az * 0.65];
      if (!f.aiWait) {
        this.command('k', 1);
        f.aiWait = 108;
      }
      return [0, 0];
    }
    const incoming = o.state === 'attack' && o.frame >= 3 && o.move.wind - o.frame <= 9 && o.move.wind >= o.frame;
    if (incoming && d < 2.35 && f.cooldown === 0 && f.read !== this.ticks - o.frame) {
      f.read = this.ticks - o.frame;
      const repeated = o.punches > 3 && o.move.kind === 'jab';
      if (this.random() < [0.105, 0.225, 0.485][lv] + (repeated ? [0, 0.125, 0.28][lv] : 0)) {
        this.command('a', 1);
        f.aiPlan = '';
        f.aiWait = [80, 34, 19][lv];
        return d > 1.78 ? [ax - az * 0.36, az + ax * 0.36] : [-az * 0.54 + ax * 0.12, ax * 0.54 + az * 0.12];
      }
    }
    if (lv > 0 && o.punches >= 3 && f.cooldown === 0 && d < 2.18 && o.state === 'attack' && o.frame < 3)
      return [0, 0];
    if (d < 1.76 && f.aiWait <= 0) {
      if (f.charge >= 100 && this.random() < 0.74) this.command('rush', 1);
      else {
        const plans = [
          ['p', 'k', 'p', 'pp', 'k'],
          ['pp', 'pk', 'ppk', 'kk', 'k', 'ppp'],
          ['pkk', 'kpk', 'ppk', 'ppp', 'kk', 'ppk'],
        ][lv];
        const plan = plans[Math.floor(this.random() * plans.length)];
        f.aiPlan = plan.slice(1);
        this.command(plan[0], 1);
      }
      f.aiWait = [103, 81, 63][lv] + Math.floor(this.random() * [44, 28, 22][lv]);
    } else if (f.charge === 100 && d > 2.1 && d < 3.65 && f.aiWait === 0) {
      this.command('rush', 1);
      f.aiWait = 85;
    } else {
      const side = Math.sin(this.ticks * 0.037) * [0.16, 0.36, 0.51][lv];
      const approach = d > 2.1 ? 1 : f.aiWait > 21 && d < 1.7 ? -0.7 : d > 1.46 ? 0.72 : 0;
      x = ax * approach - az * side;
      z = az * approach + ax * side;
      if (r > EDGE - 1.35) {
        x -= (f.x / r) * 0.8;
        z -= (f.z / r) * 0.8;
      }
    }
    return [x * [0.61, 0.83, 1][lv], z * [0.61, 0.83, 1][lv]];
  }
  act(f, o, dx, dz) {
    f.frame++;
    if (f.cooldown) f.cooldown--;
    if (f.flash) f.flash--;
    if (f.comboTime && !--f.comboTime) {
      f.combo = 0;
      f.total = 0;
    }
    while (f.buffer.length && f.buffer[0].until < this.ticks) f.buffer.shift();
    if (f.state !== 'free' && f.frame >= f.duration && f.y <= 0.001) enter(f, 'free');
    if (f.state === 'free') target(f, o);
    const length = max(1, hypot(dx, dz));
    dx /= length;
    dz /= length;
    let cmd = f.buffer[0]?.key;
    if (cmd && f.state === 'attack' && f.frame >= f.move.wind + 6 && MOVES[f.key + cmd]) {
      f.buffer.shift();
      this.attack(f, o, f.key + cmd);
    } else if (cmd && f.state === 'free') {
      f.buffer.shift();
      if (cmd === 'a') {
        if (!f.cooldown) {
          enter(f, 'slip', 24);
          f.cooldown = DODGE_COOLDOWN;
          const len = hypot(dx, dz);
          f.slipX = len > 0.1 ? dx / len : -sin(f.yaw) * 0.6;
          f.slipZ = len > 0.1 ? dz / len : -cos(f.yaw) * 0.6;
          this.emit('slip', f.id);
        }
      } else if (cmd !== 'rush' || f.charge >= 100) this.attack(f, o, cmd);
    }
    let wx = 0,
      wz = 0;
    if (f.state === 'free') {
      wx = dx;
      wz = dz;
      slide(f, dx, dz, 0.078);
    } else if (f.state === 'slip' && f.frame < 13) {
      slide(f, f.slipX, f.slipZ, 0.143 * cos((f.frame / 13) * 1.48));
    } else if (f.state === 'attack') {
      const m = f.move;
      if (f.frame <= m.wind * 0.6) target(f, o);
      if (f.frame <= m.wind && distance(f, o) > 0.9) {
        const t = (f.frame + 1) / (m.wind + 1);
        slide(f, sin(f.yaw), cos(f.yaw), min(max(0, distance(f, o) - 0.9), (m.advance * 2 * t) / (m.wind + 1)));
      }
      if (f.frame === m.wind - 4) this.emit('swing', f.id, m.kind);
    }
    f.walkX += (wx - f.walkX) * 0.38;
    f.walkZ += (wz - f.walkZ) * 0.38;
    f.speed = hypot(f.walkX, f.walkZ);
    f.stride += f.speed * 0.31;
    f.x += f.vx;
    f.z += f.vz;
    f.vx *= 0.84;
    f.vz *= 0.84;
    f.y += f.vy;
    f.vy -= 0.011;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
    }
    // Walking up to the yellow stripe is safe. A hard hit can launch you over it.
    const r = hypot(f.x, f.z);
    if (r > EDGE - 0.2 && f.state !== 'hit' && hypot(f.vx, f.vz) < 0.01) {
      f.x *= (EDGE - 0.2) / r;
      f.z *= (EDGE - 0.2) / r;
    }
  }
  contact(f, o) {
    const m = f.move;
    if (f.state !== 'attack' || f.touched || f.frame < m.wind || f.frame > m.wind + 3) return null;
    const dx = o.x - f.x,
      dz = o.z - f.z,
      d = hypot(dx, dz);
    const dodgeWindow = o.state === 'slip' && o.frame <= 9 ? 0.26 : 0;
    if (d > m.reach + dodgeWindow || dx * sin(f.yaw) + dz * cos(f.yaw) < d * 0.42) return null;
    f.touched = true;
    return { f, o, m, x: dx / (d || 1), z: dz / (d || 1) };
  }
  hit({ f, o, m, x, z }) {
    if (o.state === 'slip' && o.frame <= 13) {
      if (o.frame <= 9) {
        this.attack(o, f, 'counter');
        this.freeze = 6;
        o.charge = min(100, o.charge + 18);
        f.comboTime = f.combo = f.total = 0;
      } else this.emit('evade', o.id);
      return;
    }
    const hurt = m.damage;
    o.hp = max(0, o.hp - hurt);
    o.flash = 7;
    o.buffer.length = 0;
    // A charged rush can absorb light strikes but the damage still counts.
    if (o.key !== 'rush' || m.power) {
      enter(o, 'hit', m.stun);
      o.fallen = m.power;
      o.vx = x * m.push * 0.177;
      o.vz = z * m.push * 0.177;
      o.vy = m.lift || max(0, o.vy);
    }
    f.combo++;
    f.total += hurt;
    f.comboTime = 37;
    if (!f.id) this.best = max(this.best, f.combo);
    f.charge = min(100, f.charge + (m.kind === 'rush' ? 0 : m.damage + 6));
    o.charge = min(100, o.charge + Math.floor(hurt * 0.86));
    this.freeze = max(this.freeze, m.power ? 6 : 3);
    this.truce = 0;
    this.emit('hit', f.id, { kind: m.kind, power: m.power, x, z, damage: hurt, combo: f.combo });
  }
  finish(winner, cause) {
    this.winner = winner;
    this.cause = cause;
    this.phase = 'end';
    this.delay = this.practice ? 60 : 130;
    if (winner >= 0 && !this.practice) this.score[winner]++;
    for (const f of this.fighters) {
      enter(f, f.id === winner ? 'win' : winner < 0 ? 'free' : 'lose');
      f.buffer = [];
      f.outside = hypot(f.x, f.z) > EDGE;
    }
    this.emit('end', winner, cause);
  }
  tick(dx = 0, dz = 0) {
    if (this.phase === 'result') return;
    if (this.freeze > 0) {
      this.freeze--;
      return;
    }
    this.ticks++;
    if (this.phase === 'intro') {
      if (--this.delay === 0) {
        this.phase = 'fight';
        this.emit('go');
      }
      return;
    }
    const [a, b] = this.fighters;
    if (this.phase === 'end') {
      for (const f of this.fighters) {
        f.frame++;
        f.flash = 0;
        f.speed *= 0.75;
        f.x += f.vx;
        f.z += f.vz;
        f.vx *= 0.9;
        f.vz *= 0.9;
        f.vy -= 0.012;
        f.y = max(f.outside ? -8 : 0, f.y + f.vy);
      }
      if (--this.delay === 0) {
        if (this.score.includes(2)) {
          this.phase = 'result';
          this.emit('result', this.winner);
        } else {
          if (this.winner >= 0 && !this.practice) this.round++;
          this.reset();
        }
      }
      return;
    }
    const [ex, ez] = this.ai(b, a);
    this.act(a, b, dx, dz);
    this.act(b, a, ex, ez);
    const d = distance(a, b);
    if (d < 0.83) {
      const scale = (0.83 - d) / 2;
      const nx = d ? (b.x - a.x) / d : 1,
        nz = d ? (b.z - a.z) / d : 0;
      slide(a, nx, nz, -scale);
      slide(b, nx, nz, scale);
    }
    // Evaluate both contacts before either hit mutates the opponent, so trades are fair.
    const one = this.contact(a, b),
      two = this.contact(b, a);
    if (one) this.hit(one);
    if (two) this.hit(two);
    const outA = hypot(a.x, a.z) > EDGE,
      outB = hypot(b.x, b.z) > EDGE;
    const lostA = outA || a.hp <= 0,
      lostB = outB || b.hp <= 0;
    if (lostA || lostB) this.finish(lostA === lostB ? -1 : lostA ? 1 : 0, outA || outB ? 'RING OUT' : 'K.O.');
    else if (!this.practice && --this.clock === 0)
      this.finish(a.hp === b.hp ? -1 : a.hp > b.hp ? 0 : 1, 'TIME UP');
    else if (this.practice) {
      a.charge = 100;
      if (++this.truce > 115) a.hp = b.hp = 100;
    }
  }
}
