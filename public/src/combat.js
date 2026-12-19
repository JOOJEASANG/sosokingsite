// RUSHDOWN • one simulation step is 1/60 s. No rendering, page or network dependencies.
import { venueFor, venues } from './venues.js';
export const HZ = 60,
  EDGE = venues.seoul.edge,
  CLOCK = 60,
  INTRO = 95;
export const LEVELS = ['쉬움', '보통', '어려움'];
export const DODGE_COOLDOWN = 43;
export const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const { hypot, sin, cos, atan2, min, max } = Math;
import { roster, validPair, activeFighters } from './roster.js';
export { MOVES } from './roster.js';
function makeFighter(id, style) {
  const dir = id % 2 ? -1 : 1;
  return {
    id,
    style,
    team: id % 2,
    ko: false,
    lastHit: null,
    focus: id ^ 1,
    guard: 100,
    guardWait: 0,
    guardUntil: 0,
    holdingGuard: false,
    guardPressed: -Infinity,
    guardFlash: 0,
    wallWait: 0,
    chase: -1,
    dashWait: 0,
    airHits: 0,
    pitch: 0,
    grounded: false,
    x: -dir * 1.87,
    z: 0,
    y: 0,
    yaw: (dir * Math.PI) / 2,
    facing: (dir * Math.PI) / 2,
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
    aiWait: 26 + Math.floor(id / 2) * 8,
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
  f.linked = false;
  f.plantChecked = false;
  f.planted = false;
}
function target(f, o) {
  f.yaw = atan2(o.x - f.x, o.z - f.z);
}
function slide(f, x, z, amount) {
  f.x += x * amount;
  f.z += z * amount;
}
const ease = (n) => {
  n = clamp(n, 0, 1);
  return n * n * (3 - 2 * n);
};
const locked = (f) => f.state === 'throw' || f.state === 'thrown';
const distance = (a, b) => hypot(a.x - b.x, a.z - b.z);
export class Duel {
  constructor({
    pair = ['volt', 'raze'],
    venue = 'seoul',
    level = 1,
    practice = false,
    seed = Math.floor(Math.random() * 4294967296),
    emit = () => {},
  } = {}) {
    if (!validPair(pair)) throw new RangeError('Unknown fighters');
    this.pair = practice ? pair.slice(0, 2) : pair.slice();
    this.venue = venueFor(venue);
    this.edge = this.venue.edge;
    this.size = this.pair.length / 2;
    this.totals = this.pair.map(() => ({
      hits: 0,
      damage: 0,
      ko: 0,
      blocks: 0,
      perfect: 0,
      best: 0,
      controlled: false,
    }));
    this.totals[0].controlled = true;
    this.level = level;
    this.practice = practice;
    this.seed = seed;
    this.emit = emit;
    this.score = [0, 0];
    this.round = 1;
    this.best = 0;
    this.ticks = 0;
    this.dummy = 'idle';
    this.reset();
  }
  random() {
    this.seed = (Math.imul(1664525, this.seed) + 1013904223) >>> 0;
    return this.seed / 4294967296;
  }
  reset() {
    this.fighters = this.pair.map((style, i) => makeFighter(i, style));
    this.active = 0;
    this.switchWait = 0;
    this.lastTap = null;
    this.grabs = [];
    for (const f of this.fighters) {
      f.z = this.size === 1 ? 0 : this.size === 2 ? (f.id < 2 ? 1.23 : -1.23) : [0, -2.19, 2.19][f.id >> 1];
    }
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
  get grapple() {
    return this.grabs[0];
  }
  get player() {
    return this.fighters[this.active];
  }
  startWallDrill() {
    if (!this.practice || !this.venue.wall) return false;
    this.fighters[0].x = this.edge - 2.2;
    this.fighters[1].x = this.edge - 0.81;
    return true;
  }
  switchPlayer(forced = false) {
    if (this.size === 1 || this.phase !== 'fight' || (!forced && this.switchWait > 0)) return false;
    for (let i = 1; i < this.size; i++) {
      const next = this.fighters[(this.active + i * 2) % this.pair.length];
      if (next.ko) continue;
      for (const f of [this.player, next]) {
        f.buffer.length = 0;
        f.aiPlan = '';
        f.combo = f.comboTime = f.total = 0;
        f.guardUntil = 0;
        f.aiWait = 8;
      }
      this.active = next.id;
      this.lastTap = null;
      this.totals[next.id].controlled = true;
      this.switchWait = 20;
      this.emit('switch', next.id);
      return true;
    }
    return false;
  }
  opponent(f) {
    const chase = this.fighters[f.chase];
    if (chase && !chase.ko && !locked(chase) && f.state === 'attack' && (f.move.air || f.move.launch))
      return chase;
    let chosen = null,
      best = Infinity;
    for (const o of this.fighters) {
      if (o.team === f.team || o.ko) continue;
      const committed = f.state === 'attack' && f.frame <= f.move.wind;
      const cost =
        distance(f, o) +
        (locked(o) ? 20 : 0) +
        (o.grounded ? 2 : 0) -
        (o.id === f.focus ? (committed ? 2 : 0.21) : 0) -
        (f.id !== this.active && (o.id ^ 1) === f.id ? 0.4 : 0);
      if (cost < best) {
        best = cost;
        chosen = o;
      }
    }
    if (chosen) f.focus = chosen.id;
    return chosen;
  }
  // Detect two distinct input edges, independent of keyboard repeat and render speed.
  tap(x, z) {
    if (this.phase !== 'fight' || hypot(x, z) < 0.35) return false;
    const len = hypot(x, z);
    x /= len;
    z /= len;
    const f = this.player,
      last = this.lastTap;
    this.lastTap = { x, z, tick: this.ticks };
    if (!last || this.ticks - last.tick > 16 || x * last.x + z * last.z < 0.8 || f.dashWait || f.state !== 'free')
      return false;
    this.lastTap = null;
    this.dash(f, x, z);
    return true;
  }
  dash(f, x, z) {
    enter(f, 'dash', 12);
    f.dashX = x;
    f.dashZ = z;
    f.dashWait = 31;
    this.emit('dash', f.id, { x, z });
  }
  command(key, id = this.active) {
    if (this.phase !== 'fight' || !['p', 'k', 'e', 'a', 'rush', 'z', 'x', 'c'].includes(key)) return;
    const f = this.fighters[id];
    if (!f || f.ko || locked(f) || (['z','x','c'].includes(key) && !roster[f.style].moves[key])) return;
    if (key === 'rush' && f.charge < 100) {
      this.emit('low', f.id);
      return;
    }
    if (key === 'a' || key === 'rush') f.buffer.length = 0;
    const waiting = f.buffer.length;
    const ready = f.state === 'free' || f.state === 'dash' || (f.state === 'attack' && !f.touched && f.frame < 3);
    if (waiting < (ready ? 3 : 2))
      f.buffer.push({ key, until: this.ticks + (f.state === 'hit' ? 10 : 22) + waiting * 15 });
  }
  attack(f, o, key) {
    const profile = roster[f.style];
    const m = profile.moves[key] || profile.air[key];
    if (!m) return;
    enter(f, 'attack', m.total);
    target(f, o);
    f.manual = f.id === this.active;
    f.key = key;
    f.move = m;
    f.chase = m.air || m.launch ? o.id : -1;
    f.punches = key === 'p' || key === 'pp' || key === 'ppp' ? f.punches + 1 : 0;
    if (key === 'rush') {
      f.charge = 0;
      this.emit('rush', f.id);
    }
    if (key === 'counter') this.emit('counter', f.id);
  }
  ai(f, o) {
    const profile = roster[f.style];
    const d = distance(f, o),
      lv = f.team === 0 ? 1 : this.level,
      r = hypot(f.x, f.z);
    const ax = (o.x - f.x) / (d || 1),
      az = (o.z - f.z) / (d || 1);
    let x = 0,
      z = 0;
    if (this.practice && this.dummy !== 'attack') {
      if (this.dummy === 'guard') f.guardUntil = this.ticks + 1;
      return [0, 0];
    }
    const simple = activeFighters.includes(f.style);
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
      if (d > min(1.54, profile.range)) return [ax * 0.65, az * 0.65];
      if (!f.aiWait) {
        this.command('k', f.id);
        f.aiWait = 108;
      }
      return [0, 0];
    }
    const incoming = o.state === 'attack' && o.frame >= 3 && o.move.wind - o.frame <= 9 && o.move.wind >= o.frame;
    if (incoming && d < 2.35 && f.cooldown === 0 && f.read !== this.ticks - o.frame) {
      f.read = this.ticks - o.frame;
      if (!o.move.throwTicks && f.guard > 18 && this.random() < [0.035, 0.149, 0.23][lv]) {
        f.guardUntil = this.ticks + o.move.wind - o.frame + 6;
        f.aiPlan = '';
        return [0, 0];
      }
      const repeated = o.punches > 3 && o.move.kind === 'jab';
      if (!simple && this.random() < [0.105, 0.225, 0.485][lv] + (repeated ? [0, 0.125, 0.28][lv] : 0)) {
        this.command('a', f.id);
        f.aiPlan = '';
        f.aiWait = [80, 34, 19][lv];
        return d > 1.78 ? [ax - az * 0.36, az + ax * 0.36] : [-az * 0.54 + ax * 0.12, ax * 0.54 + az * 0.12];
      }
    }
    if (lv > 0 && o.punches >= 3 && f.cooldown === 0 && d < 2.18 && o.state === 'attack' && o.frame < 3)
      return [0, 0];
    if (lv > 0 && d > 2.65 && d < 4.15 && !f.dashWait && f.aiWait === 0 && this.random() < 0.065) {
      this.dash(f, ax, az);
      return [0, 0];
    }
    // At kicking distance, Seoyun can stop outside punching range.
    const kick = profile.moves.k;
    const atTip = lv > 0 && kick.tipRange && d >= kick.tipRange + kick.advance && d <= kick.reach + kick.advance;
    if ((atTip || d < profile.range) && f.aiWait <= 0) {
      if (f.charge >= 100 && this.random() < 0.74) this.command('rush', f.id);
      else if (atTip) this.command('k', f.id);
      else if (lv > 0 && profile.moves.ppk?.throwTicks && o.state === 'guard' && o.frame >= 12 &&
          this.random() < (lv === 2 ? 0.8 : 0.55)) {
        f.aiPlan = 'pk';
        this.command('p', f.id);
      } else {
        const plans =
          lv === 0
            ? ['p', 'k', 'pp', 'k']
            : lv === 1
              ? profile.plans
              : profile.plans.filter((key) => key.length > 1 || ['z','x','c'].includes(key));
        const plan =
          !simple && lv > 0 && d < 1.72 && this.random() < (lv === 2 ? 0.24 : 0.12)
            ? 'epk'
            : plans[Math.floor(this.random() * plans.length)];
        f.aiPlan = plan.slice(1);
        this.command(plan[0], f.id);
      }
      f.aiWait = [103, 81, 63][lv] + Math.floor(this.random() * [44, 28, 22][lv]);
    } else if (f.charge === 100 && d > 2.1 && d < 3.65 && f.aiWait === 0) {
      this.command('rush', f.id);
      f.aiWait = 85;
    } else {
      const side = Math.sin(this.ticks * 0.037 + (f.id >> 1) * 2.61) * [0.16, 0.36, 0.51][lv];
      const approach = d > 2.1 ? 1 : f.aiWait > 21 && d < 1.7 ? -0.7 : d > profile.range - 0.3 ? 0.72 : 0;
      x = ax * approach - az * side;
      z = az * approach + ax * side;
      if (r > this.edge - 1.35) {
        x -= (f.x / r) * 0.8;
        z -= (f.z / r) * 0.8;
      }
    }
    return [x * [0.61, 0.83, 1][lv], z * [0.61, 0.83, 1][lv]];
  }
  act(f, o, dx, dz, guardHeld = false) {
    if (guardHeld && !f.holdingGuard) f.guardPressed = this.ticks;
    f.holdingGuard = guardHeld;
    f.frame++;
    if (f.dashWait) f.dashWait--;
    if (f.wallWait) f.wallWait--;
    if (f.cooldown) f.cooldown--;
    if (f.flash) f.flash--;
    if (f.guardFlash) f.guardFlash--;
    if (f.guardWait) f.guardWait--;
    else if (f.state !== 'guard') f.guard = min(100, f.guard + 0.66);
    if (f.comboTime && !--f.comboTime) {
      f.combo = 0;
      f.total = 0;
    }
    while (f.buffer.length && f.buffer[0].until < this.ticks) f.buffer.shift();
    if (f.grounded) {
      const rise = ease((f.frame - 9) / (f.duration - 9));
      f.pitch = -Math.PI * 0.5 * (1 - rise);
      if (f.frame >= f.duration) {
        f.grounded = false;
        f.pitch = 0;
      }
    }
    if (f.state === 'dash' && f.frame >= 7 && (f.buffer.length || guardHeld)) enter(f, 'free');
    if (f.state !== 'free' && f.frame >= f.duration && f.y <= 0.001) enter(f, 'free');
    const defend = guardHeld && f.guard > 0 && f.buffer[0]?.key !== 'a';
    if (f.state === 'guard' && !defend) enter(f, 'free');
    if (f.state === 'free' && defend) enter(f, 'guard', Infinity);
    if (f.state === 'guard') f.buffer.length = 0;
    if (f.state === 'free' || f.state === 'guard') target(f, o);
    const length = max(1, hypot(dx, dz));
    dx /= length;
    dz /= length;
    // A quick backward step can cancel only the late recovery of the basic front kick.
    if (f.style === 'seoyun' && f.state === 'attack' && f.move.kind === 'front' &&
        f.frame >= f.move.wind + 8 && !f.dashWait && dx * sin(f.yaw) + dz * cos(f.yaw) < -0.65 && !f.buffer.length) {
      this.dash(f, dx, dz);
    }
    let cmd = f.buffer[0]?.key;
    const link =
      f.state === 'attack' && f.linked && f.chase === o.id && o.y > 0 && roster[f.style].air[f.key + cmd];
    if (
      cmd &&
      f.state === 'attack' &&
      f.frame >= f.move.wind + (link ? 4 : 6) &&
      (link || roster[f.style].moves[f.key + cmd])
    ) {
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
    // Ease the first and last steps, but never carry walking velocity into an attack.
    const free = f.state === 'free';
    f.walkX += ((free ? dx : 0) - f.walkX) * 0.41;
    f.walkZ += ((free ? dz : 0) - f.walkZ) * 0.41;
    f.speed = hypot(f.walkX, f.walkZ);
    const { pace, moves } = roster[f.style];
    if (free) {
      const classic = moves === roster.volt.moves;
      slide(f, classic ? dx : f.walkX, classic ? dz : f.walkZ, pace);
      f.stride += f.speed * pace * 4.1;
    } else if (f.state === 'dash') {
      const stride = 0.186 * sin((Math.PI * (f.frame + 0.5)) / 12);
      slide(f, f.dashX, f.dashZ, stride);
      f.walkX = f.dashX;
      f.walkZ = f.dashZ;
      f.speed = 1;
      f.stride += stride * 4.1;
    } else if (f.state === 'guard') {
      slide(f, dx, dz, pace * 0.26);
      f.stride += hypot(dx, dz) * pace;
    } else if (f.state === 'slip' && f.frame < 13) {
      slide(f, f.slipX, f.slipZ, 0.143 * cos((f.frame / 13) * 1.48));
    } else if (f.state === 'attack') {
      const m = f.move;
      if (f.frame === m.jumpAt) f.vy = m.jumpSpeed;
      if (f.frame <= m.wind * 0.6) target(f, o);
      if (f.frame <= m.wind && distance(f, o) > 0.9 && !(m.plantAt && f.frame > m.plantAt && !f.planted)) {
        const t = (f.frame + 1) / (m.wind + 1);
        slide(f, sin(f.yaw), cos(f.yaw), min(max(0, distance(f, o) - 0.9), (m.advance * 2 * t) / (m.wind + 1)));
      }
      if (f.frame === m.wind + 4 && !f.touched && !f.plantChecked) this.emit('whiff', f.id);
      if (f.frame === m.wind - 4) this.emit('swing', f.id, m.kind);
    }
    f.x += f.vx;
    f.z += f.vz;
    f.vx *= 0.84;
    f.vz *= 0.84;
    f.y += f.vy;
    f.vy -= 0.011;
    if (f.y <= 0) {
      f.y = 0;
      f.vy = 0;
      f.airHits = 0;
    }
    // Walking up to the yellow stripe is safe. A hard hit can launch you over it.
    const r = hypot(f.x, f.z);
    if (r > this.edge - 0.2 && f.state !== 'hit' && hypot(f.vx, f.vz) < 0.01) {
      f.x *= (this.edge - 0.2) / r;
      f.z *= (this.edge - 0.2) / r;
    }
  }
  contact(f, o) {
    const m = f.move;
    if (f.state !== 'attack' || f.touched) return null;
    const planting = m.plantAt && !f.plantChecked && f.frame >= m.plantAt && f.frame <= m.plantAt + 2;
    if (!planting && (f.frame < m.wind || f.frame > m.wind + 3 || (m.plantAt && !f.planted))) return null;
    if (m.air && (o.id !== f.chase || o.y <= 0.01)) return null;
    if (o.y > 0 && (o.airHits >= 2 || m.launch)) return null;
    const dx = o.x - f.x,
      dz = o.z - f.z,
      d = hypot(dx, dz);
    const dodgeWindow = o.state === 'slip' && o.frame <= 9 ? 0.26 : 0;
    if ((o.grounded && o.frame < 24) || (m.throwTicks && o.y > 0.08)) return null;
    if (d > (planting ? 1.52 : m.reach) + dodgeWindow || dx * sin(f.yaw) + dz * cos(f.yaw) < d * 0.42) return null;
    if (planting) {
      f.plantChecked = true;
      return { f, o, m: { ...m, kind: 'vaultPlant', damage: 4, push: 0.09, stun: 23, lift: 0, power: false }, x: dx / (d || 1), z: dz / (d || 1) };
    }
    f.touched = true;
    // Capture both poses at contact, before a simultaneous strike can change either one.
    const punish = o.state === 'attack' && !o.touched && !o.plantChecked && o.frame > o.move.wind + 3;
    const tip = m.tipRange !== undefined && d >= m.tipRange;
    return { f, o, m, x: dx / (d || 1), z: dz / (d || 1), punish, tip };
  }
  hit({ f, o, m, x, z, punish = false, tip = false, guardThrow = false }, landing = false) {
    if (o.state === 'slip' && o.frame <= 13) {
      if (o.frame <= 9) {
        this.attack(o, f, 'counter');
        this.freeze = this.size > 1 ? 2 : 6;
        o.charge = min(100, o.charge + 18);
        f.comboTime = f.combo = f.total = 0;
      } else this.emit('evade', o.id);
      return;
    }
    if (m.throwTicks && !landing) {
      this.grabs.push({
        f,
        o,
        m,
        x,
        z,
        punish,
        guardThrow: o.state === 'guard',
        distance: distance(f, o),
        heading: atan2(x, z),
        side: f.team ? -1 : 1,
        rush: f.key === 'rush',
      });
      f.gripHeading = atan2(x, z);
      enter(f, 'throw', m.throwTicks);
      enter(o, 'thrown', m.throwTicks);
      for (const fighter of [f, o]) {
        fighter.buffer.length = 0;
        fighter.vx = fighter.vy = fighter.vz = fighter.y = fighter.speed = fighter.walkX = fighter.walkZ = 0;
        fighter.aiPlan = '';
        fighter.flash = 0;
      }
      o.yaw = atan2(-x, -z);
      this.emit('grip', f.id);
      return;
    }
    // Guard covers the front. A grab beats it and flanking remains useful.
    if (!landing && o.state === 'guard' && -x * sin(o.yaw) - z * cos(o.yaw) > 0.05) {
      const perfect = this.ticks - o.guardPressed <= 5;
      o.guard = max(0, o.guard - (perfect ? 0 : m.power ? 39 : 24));
      o.guardWait = o.guard ? 54 : 92;
      if (o.guard > 0) {
        o.guardFlash = 11;
        o.charge = min(100, o.charge + (perfect ? 16 : 5));
        f.combo = f.comboTime = f.total = 0;
        const force = perfect ? 0 : m.power ? 0.084 : 0.03;
        o.vx = x * force;
        o.vz = z * force;
        if (perfect) {
          f.vx = -0.085 * x;
          f.vz = -0.085 * z;
          enter(f, 'recover', 19);
          f.buffer.length = 0;
        }
        if (o.id === this.active) {
          const stats = this.totals[o.id];
          stats.blocks++;
          if (perfect) stats.perfect++;
        }
        this.freeze = max(this.freeze, this.size > 1 ? 1 : perfect ? 5 : 2);
        this.emit(perfect ? 'perfect' : 'block', o.id, { x, z });
        if (perfect) {
          o.guardPressed = -Infinity;
          o.focus = f.id;
          this.attack(o, f, 'counter');
        }
        return;
      }
      this.emit('crack', o.id);
    }
    if (m.kind === 'vaultPlant' && f.state === 'attack' && f.move?.kind === 'vault') {
      f.planted = true;
      f.vy = 0.10;
    }
    const hurt = m.damage + (punish || tip ? 2 : 0);
    if (o.y > 0) o.airHits++;
    o.lastHit = { id: f.id, manual: f.manual };
    if (f.manual) {
      const stats = this.totals[f.id];
      stats.hits++;
      stats.damage += min(o.hp, hurt);
    }
    o.hp = max(0, o.hp - hurt);
    o.flash = 7;
    o.buffer.length = 0;
    // A charged rush can absorb light strikes but the damage still counts.
    if (o.key !== 'rush' || m.power) {
      f.linked = true;
      enter(o, 'hit', m.stun);
      o.fallen = m.power;
      o.grounded = landing;
      o.pitch = landing ? -Math.PI / 2 : 0;

      o.vx = x * m.push * 0.177;
      o.vz = z * m.push * 0.177;
      o.vy = m.lift || max(0, o.vy);
      o.impact = m.kind;
    }
    f.combo++;
    f.total += hurt;
    f.comboTime = 37;
    if (f.manual) {
      this.best = max(this.best, f.combo);
      this.totals[f.id].best = max(this.totals[f.id].best, f.combo);
    }
    f.charge = min(100, f.charge + (m === roster[f.style].moves.rush ? 0 : m.damage + 6));
    o.charge = min(100, o.charge + Math.floor(hurt * 0.86));
    this.freeze = max(this.freeze, this.size > 1 ? (m.power ? 2 : 1) : m.power ? 6 : 3);
    this.truce = 0;
    this.emit('hit', f.id, {
      victim: o.id,
      kind: m.kind,
      power: m.power,
      x,
      z,
      damage: hurt,
      punish,
      tip,
      guardThrow,
      combo: f.combo,
      launch: !!m.launch,
      air: !!m.air,
      technique: roster[f.style].combos.find(([key]) => roster[f.style].moves[key] === m)?.[1],
      finisher: !o.hp || (m.air && m.power) || m === roster[f.style].moves.rush,
    });
  }
  // A shared timeline anchors both fighters. Coordinates track the centre of
  // the hips, so rolling the upper body never drives the head through the floor.
  advanceThrow(grip) {
    const { f, o, m, x, z, heading, side, distance: start, rush } = grip;
    const t = ++f.frame / m.throwTicks;
    o.frame = f.frame;
    const turn = ease(t / 0.45),
      lift = ease((t - 0.16) / 0.53),
      drop = ease((t - 0.69) / 0.31);
    const forward = start * (1 - turn) + 0.34 * turn - 0.54 * lift - (rush ? 1.4 : 1.17) * drop;
    const across = side * 0.39 * sin(Math.PI * ease(t));
    f.yaw = heading + side * Math.PI * turn;
    o.x = f.x + x * forward + z * across;
    o.z = f.z + z * forward - x * across;
    o.y = (rush ? 0.97 : 0.76) * lift * (1 - drop);
    o.pitch = Math.PI * (0.43 * turn + 0.52 * lift + 0.55 * drop);
    if (t < 1) return true;
    enter(f, 'recover', 18);
    this.hit({ f, o, m, x: -x, z: -z, punish: grip.punish, guardThrow: grip.guardThrow }, true);
    o.aiWait = 12;
    return false;
  }
  resolveGrip(one, two) {
    if (!two) return this.hit(one);
    for (const { f, x, z } of [one, two]) {
      enter(f, 'recover', 15);
      f.buffer.length = 0;
      f.vx = -x * 0.063;
      f.vz = -z * 0.063;
    }
    this.emit('break', one.f.id);
  }
  finish(winner, cause) {
    this.winner = winner;
    this.cause = cause;
    this.phase = 'end';
    this.grabs = [];
    this.delay = this.practice ? 60 : 130;
    if (winner >= 0 && !this.practice) this.score[winner]++;
    for (const f of this.fighters) {
      if (f.ko) continue;
      enter(f, f.team === winner ? 'win' : winner < 0 ? 'free' : 'lose');
      f.buffer = [];
      f.outside = !this.venue.wall && hypot(f.x, f.z) > this.edge;
    }
    this.emit('end', winner, cause);
  }
  tick(dx = 0, dz = 0, guardHeld = false) {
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
    if (this.phase === 'end') {
      for (const f of this.fighters) {
        if (f.ko) {
          this.fall(f);
          continue;
        }
        f.frame++;
        f.flash = 0;
        f.speed *= 0.75;
        f.x += f.vx;
        f.z += f.vz;
        if (this.venue.wall) this.contain(f, false);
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
    if (this.switchWait) this.switchWait--;
    const live = this.fighters.filter((f) => !f.ko);
    for (const f of this.fighters) if (f.ko) this.fall(f);
    const ready = live.filter((f) => !locked(f));
    this.grabs = this.grabs.filter((g) => this.advanceThrow(g));
    // Decide movement from the same snapshot before applying any actor's input.
    const decisions = ready.map((f) => {
      const o = this.opponent(f);
      const manual = f.id === this.active;
      const [x, z] = manual ? [dx, dz] : this.ai(f, o);
      return { f, o, x, z, guard: manual ? guardHeld : this.ticks < f.guardUntil };
    });
    for (const { f, o, x, z, guard } of decisions) this.act(f, o, x, z, guard);
    this.separate(ready);
    const contacts = [];
    for (const { f, o } of decisions) {
      if (locked(o)) continue;
      const c = this.contact(f, o);
      if (c) contacts.push(c);
    }
    // Compute every contact first. Resolve ordinary trades simultaneously,
    // then allow one grip per free participant.
    const strikes = contacts.filter((c) => !c.m.throwTicks);
    for (const c of strikes) this.hit(c);
    for (const c of contacts) {
      if (!c.m.throwTicks || c.f.state !== 'attack' || !c.o.hp || locked(c.o) || strikes.some((h) => h.o === c.f))
        continue;
      const other = contacts.find((h) => h.f === c.o && h.o === c.f && h.m.throwTicks && h.f.state === 'attack');
      this.resolveGrip(c, other);
    }
    // Keep hit tests on the exact heading. Ease visible turns when a
    // team-mate crosses the player and a new target is acquired.
    for (const f of live) {
      const delta = f.yaw - f.facing;
      const angle = atan2(sin(delta), cos(delta));
      const rate = locked(f) ? 1 : f.state === 'attack' ? 0.64 : 0.39;
      f.facing += angle * rate;
    }
    this.settle();
  }
  separate(ready) {
    for (let i = 0; i < ready.length; i++)
      for (let j = i + 1; j < ready.length; j++) {
        const a = ready[i],
          b = ready[j],
          d = distance(a, b);
        const gap = a.team === b.team ? 0.77 : 0.83;
        if (d >= gap || a.grounded || b.grounded) continue;
        const nx = d ? (b.x - a.x) / d : 1,
          nz = d ? (b.z - a.z) / d : 0;
        const amount = (gap - d) / 2;
        slide(a, nx, nz, -amount);
        slide(b, nx, nz, amount);
        for (const f of [a, b]) {
          const r = hypot(f.x, f.z);
          if (r > this.edge - 0.08 && f.state !== 'hit' && f.state !== 'guard') {
            f.x *= (this.edge - 0.08) / r;
            f.z *= (this.edge - 0.08) / r;
          }
        }
      }
  }
  fall(f) {
    f.frame++;
    f.speed *= 0.7;
    f.flash = 0;
    f.y = max(f.outside ? -8 : 0, f.y + (f.vy -= 0.012));
  }
  // A glancing blow slides along the rail. A hard outward impact rebounds
  // once, allowing a grounded follow-up without trapping a player at the wall.
  contain(f, allowBounce = true) {
    const radius = hypot(f.x, f.z),
      limit = this.edge - 0.13;
    if (radius <= limit) return;
    const nx = f.x / radius,
      nz = f.z / radius;
    f.x = nx * limit;
    f.z = nz * limit;
    const outward = max(0, f.vx * nx + f.vz * nz);
    f.vx -= nx * outward;
    f.vz -= nz * outward;
    if (!allowBounce || f.wallWait || f.state !== 'hit' || !f.hp || !f.fallen || f.grounded || outward < 0.036)
      return;
    f.wallWait = 85;
    f.vx -= nx * 0.147;
    f.vz -= nz * 0.147;
    f.flash = 6;
    f.duration = max(f.duration, f.frame + 32);
    const striker = this.fighters[f.lastHit?.id];
    if (striker?.state === 'attack' && striker.key !== 'rush') {
      striker.duration = min(striker.duration, striker.frame + 7);
      striker.comboTime = 42;
    }
    this.freeze = max(this.freeze, this.size === 1 ? 5 : 2);
    this.emit('wall', f.id, { x: nx, z: nz });
  }
  settle() {
    const totals = [0, 0];
    let out = false;
    for (const f of this.fighters) {
      if (f.ko) continue;
      if (this.venue.wall) this.contain(f);
      const outside = !this.venue.wall && hypot(f.x, f.z) > this.edge;
      if (!locked(f) && (f.hp <= 0 || outside)) {
        f.ko = true;
        f.outside = outside;
        out ||= f.outside;
        f.buffer.length = 0;
        enter(f, 'lose');
        if (f.lastHit?.manual) this.totals[f.lastHit.id].ko++;
        this.emit('ko', f.id, f.outside);
      }
      if (!f.ko) totals[f.team] += f.hp;
    }
    const winner = totals[0] === totals[1] ? -1 : totals[0] > totals[1] ? 0 : 1;
    if (!totals[0] || !totals[1]) return this.finish(winner, out ? 'RING OUT' : 'K.O.');
    if (this.player.ko) this.switchPlayer(true);
    if (this.grapple) return;
    if (!this.practice && --this.clock === 0) return this.finish(winner, 'TIME UP');
    if (this.practice) {
      this.player.charge = 100;
      if (++this.truce > 115) for (const f of this.fighters) f.hp = 100;
    }
  }
}
