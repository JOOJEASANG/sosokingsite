// Procedural hard-surface fighter rigs. Feet and hands are driven by two-bone IK.
import * as T from '../vendor/three.module.min.js';
import { clamp } from './combat.js';
const { sin, cos, abs, max, min, PI, sqrt } = Math,
  TAU = PI * 2;
const point = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const up = point(0, 1, 0);
const smooth = (t) => ((t = clamp(t, 0, 1)), t * t * (3 - 2 * t));
const P = {
  graphite: 0x161c2b,
  black: 0x080b17,
  plate: 0x252e43,
  steel: 0x495370,
  white: 0xf2f5ff,
  rubber: 0x090d20,
};
const THEMES = [
  { cloth: 0x1141f4, light: 0x2677ff, deep: 0x061383, glow: 0x24f4ff, shine: 0xdeffff },
  { cloth: 0xec182c, light: 0xff4533, deep: 0x820e23, glow: 0xff2b1a, shine: 0xffecd6 },
];
import { celMaterial } from './toon.js';
import { Piece } from './piece.js';
import { martialArtist } from './martial.js';
function bodyParts(base, p, c, red) {
  const hip = new Piece(base);
  hip.shell(P.black, [
    [-0.13, 0.213, 0.144],
    [0.015, 0.271, 0.177],
    [0.155, 0.219, 0.153],
  ]);
  hip.shell(P.plate, [
    [0.028, 0.27, 0.187],
    [0.104, 0.26, 0.184],
  ]);
  hip.box(P.steel, 0, 0.07, 0.18, 0.165, 0.081, 0.035);
  hip.box(P.black, 0, 0.07, 0.205, 0.101, 0.052, 0.02);
  hip.box(c.light, 0, 0.07, 0.219, 0.053, 0.017, 0.01);
  for (let s of [-1, 1]) {
    hip.box(P.black, s * 0.249, 0.054, 0.012, 0.075, 0.114, 0.137);
    hip.box(P.steel, s * 0.281, 0.054, 0.016, 0.013, 0.05, 0.08);
  }
  hip.seal(p);
  const jacket = new Piece(base);
  jacket.shell(P.graphite, [
    [0.061, 0.194, 0.141],
    [0.2, 0.219, 0.155],
    [0.48, 0.336, 0.191],
    [0.602, 0.258, 0.153],
    [0.68, 0.118, 0.119],
  ]);
  for (let i = 0; i < 3; i++)
    jacket.box(P.plate, 0, 0.19 + i * 0.078, 0.148 + i * 0.009, 0.22 + i * 0.025, 0.06, 0.035);
  jacket.shell(c.cloth, [
    [0.123, 0.235, 0.177, -0.025],
    [0.205, 0.264, 0.194, -0.025],
    [0.27, 0.233, 0.167, -0.016],
    [0.489, 0.351, 0.236, -0.008],
    [0.581, 0.362, 0.209, -0.018],
    [0.638, 0.242, 0.183, -0.021],
    [0.679, 0.131, 0.109],
  ]);
  jacket.shell(c.deep, [
    [0.1, 0.239, 0.178, -0.027],
    [0.157, 0.243, 0.188, -0.03],
  ]);
  jacket.box(P.black, 0, 0.33, 0.171, 0.1, 0.438, 0.055, 0.146);
  jacket.box(P.black, 0, 0.535, 0.204, 0.18, 0.183, 0.051, -0.14);
  for (let s of [-1, 1]) {
    jacket.box(c.light, s * 0.066, 0.33, 0.206, 0.019, 0.438, 0.013, 0.133, 0, -s * 0.085);
    jacket.box(c.deep, s * 0.121, 0.55, 0.211, 0.07, 0.234, 0.065, -0.362, 0, -s * 0.34);
    jacket.box(P.white, s * 0.225, 0.512, 0.162, 0.102, 0.021, 0.03, 0, s * 0.47, -s * 0.3);
    jacket.box(P.black, s * 0.214, 0.285, 0.065, 0.033, 0.149, 0.098, 0.3, 0, -s * 0.22);
    jacket.box(P.steel, s * 0.214, 0.345, 0.085, 0.036, 0.025, 0.079, 0.3, 0, -s * 0.22);
  }
  jacket.box(P.steel, 0, 0.32, 0.203, 0.03, 0.064, 0.024);
  // High windbreaker collar and folded hood.
  jacket.shell(c.deep, [
    [0.561, 0.227, 0.224, -0.038],
    [0.707, 0.274, 0.228, -0.045],
    [0.746, 0.231, 0.219, -0.049],
  ]);
  jacket.shell(c.cloth, [
    [0.588, 0.231, 0.234, -0.045],
    [0.682, 0.283, 0.246, -0.062],
    [0.758, 0.252, 0.227, -0.085],
  ]);
  jacket.oval(P.black, 0, 0.73, 0, 0.13, 0.144, 0.13);
  if (!red) jacket.oval(c.cloth, 0, 0.608, -0.187, 0.244, 0.168, 0.146);
  for (let i = -1; i <= 1; i++) jacket.box(P.white, 0.061 * i, 0.459, -0.228, 0.03, 0.145, 0.023, -0.1, 0, -0.39);
  jacket.seal(p);
  const head = new Piece(base);
  if (!red) {
    head.shell(
      c.cloth,
      [
        [-0.134, 0.128, 0.124, -0.042],
        [-0.067, 0.185, 0.184, -0.043],
        [0.096, 0.201, 0.209, -0.036],
        [0.19, 0.17, 0.223, -0.006],
        [0.234, 0.115, 0.151, -0.047],
        [0.255, 0.051, 0.075, -0.076],
      ],
      12,
    );
    head.box(c.light, 0, 0.143, 0.195, 0.271, 0.027, 0.088, 0.22);
  }
  head.shell(
    P.black,
    [
      [-0.177, 0.081, 0.09, 0.105],
      [-0.135, 0.132, 0.159, 0.052],
      [-0.018, 0.174, 0.192, 0.051],
      [0.084, 0.174, 0.19, 0.04],
      [0.165, 0.138, 0.166, 0.011],
      [0.194, 0.085, 0.11, 0.016],
    ],
    12,
  );
  if (red) {
    head.shell(
      P.plate,
      [
        [0.058, 0.19, 0.208, 0.014],
        [0.129, 0.168, 0.192, -0.001],
        [0.196, 0.121, 0.154, -0.027],
        [0.222, 0.053, 0.084, -0.044],
      ],
      12,
    );
    head.box(c.cloth, 0, 0.198, 0.045, 0.054, 0.025, 0.211, 0.31);
    head.box(P.black, 0, 0.198, 0.047, 0.021, 0.034, 0.22, 0.31);
    head.oval(P.plate, 0, 0, -0.088, 0.177, 0.164, 0.147);
  }
  for (const s of [-1, 1]) {
    head.box(P.plate, s * 0.112, -0.071, 0.157, 0.056, 0.151, 0.065, 0.36, s * 0.47, -s * 0.21);
    head.box(P.steel, s * 0.129, -0.042, 0.181, 0.018, 0.097, 0.02, 0.41, s * 0.45, -s * 0.17);
    head.box(P.graphite, s * 0.079, 0.088, 0.214, 0.173, 0.049, 0.026, 0, s * 0.47, s * 0.12);
    if (red) {
      head.oval(P.black, s * 0.158, -0.022, -0.031, 0.041, 0.082, 0.08);
      head.box(c.cloth, s * 0.174, 0.049, -0.023, 0.022, 0.027, 0.244, -0.27);
    }
  }
  head.box(P.graphite, 0, -0.128, 0.196, 0.105, 0.064, 0.043, 0.157);
  head.seal(p);
  const light = new Piece(head);
  for (let s of [-1, 1]) {
    light.box(c.glow, s * 0.083, 0.033, 0.231, 0.191, 0.051, 0.024, 0, s * 0.43, s * 0.217);
    light.box(c.shine, s * 0.075, 0.034, 0.245, 0.154, 0.021, 0.009, 0, s * 0.43, s * 0.217);
  }
  light.seal(new T.MeshBasicMaterial({ vertexColors: true }));
  return { hip, jacket, head };
}

function limb(base, p, c, s, red) {
  const upper = new Piece(base);
  upper.shell(red ? P.plate : c.cloth, [
    [-0.05, 0.11, 0.114],
    [0.096, 0.162, 0.159],
    [0.223, 0.157, 0.151],
    [0.28, 0.14, 0.14],
  ]);
  upper.shell(P.black, [
    [0.263, 0.126, 0.127],
    [0.353, 0.1, 0.115],
    [0.425, 0.083, 0.087],
  ]);
  upper.shell(red ? c.cloth : c.deep, [
    [0.25, 0.151, 0.157],
    [0.294, 0.153, 0.149],
  ]);
  upper.oval(red ? P.plate : c.cloth, 0, 0.042, 0, 0.156, 0.151, 0.16);
  for (let j = 0; j < 2; j++) upper.box(P.white, s * 0.145, 0.111 + j * 0.068, 0, 0.029, 0.033, 0.201, -0.36);
  upper.seal(p);
  const fore = new Piece(base);
  fore.oval(P.black, 0, 0, 0, 0.102, 0.107, 0.112);
  fore.shell(P.plate, [
    [0.015, 0.092, 0.106],
    [0.112, 0.113, 0.12],
    [0.297, 0.083, 0.079],
  ]);
  fore.shell(c.deep, [
    [0.132, 0.13, 0.128],
    [0.315, 0.108, 0.102],
  ]);
  fore.shell(c.cloth, [
    [0.157, 0.131, 0.127],
    [0.281, 0.119, 0.11],
  ]);
  fore.shell(P.white, [
    [0.265, 0.121, 0.119],
    [0.289, 0.119, 0.114],
  ]);
  fore.shell(P.black, [
    [0.293, 0.111, 0.103],
    [0.34, 0.114, 0.108],
  ]);
  fore.oval(c.cloth, 0, 0.43, 0, 0.15, 0.17, 0.146);
  fore.oval(P.black, -s * 0.05, 0.408, 0.034, 0.122, 0.135, 0.132);
  fore.oval(c.deep, -s * 0.115, 0.413, 0.037, 0.069, 0.093, 0.101);
  for (let i = -1.5; i < 2; i++) fore.box(c.cloth, i * 0.057, 0.535, -0.033, 0.054, 0.092, 0.153, 0.25);
  fore.box(c.light, 0, 0.47, -0.129, 0.165, 0.075, 0.033);
  fore.seal(p);
  const thigh = new Piece(base);
  thigh.shell(P.graphite, [
    [-0.063, 0.135, 0.134],
    [0.114, 0.165, 0.173],
    [0.31, 0.154, 0.142],
    [0.403, 0.114, 0.127],
    [0.459, 0.136, 0.123],
    [0.533, 0.096, 0.101],
  ]);
  thigh.shell(P.black, [
    [0.12, 0.169, 0.182],
    [0.179, 0.164, 0.177],
  ]);
  thigh.box(P.plate, s * 0.137, 0.263, 0.01, 0.057, 0.201, 0.213, -0.123);
  thigh.box(P.black, s * 0.169, 0.207, 0.01, 0.018, 0.077, 0.233, -0.125);
  thigh.box(c.cloth, s * 0.181, 0.206, 0.014, 0.011, 0.031, 0.145, -0.125);
  thigh.box(c.deep, s * 0.122, 0.401, 0.014, 0.027, 0.135, 0.075);
  thigh.seal(p);
  const shin = new Piece(base);
  shin.oval(P.black, 0, 0, 0, 0.119, 0.126, 0.134);
  shin.shell(P.graphite, [
    [0.002, 0.119, 0.108],
    [0.122, 0.131, 0.146],
    [0.201, 0.134, 0.154],
    [0.345, 0.098, 0.117],
    [0.394, 0.109, 0.102],
    [0.457, 0.088, 0.088],
  ]);
  shin.shell(c.deep, [
    [0.294, 0.113, 0.138],
    [0.372, 0.112, 0.117],
  ]);
  shin.shell(c.cloth, [
    [0.318, 0.113, 0.131],
    [0.363, 0.114, 0.122],
  ]);
  shin.seal(p);
  const shoe = new Piece(base);
  shoe.shell(P.rubber, [
    [-0.144, 0.104, 0.215, 0.071],
    [-0.082, 0.131, 0.249, 0.089],
    [0.036, 0.114, 0.202, 0.066],
    [0.137, 0.101, 0.135, -0.023],
  ]);
  shoe.shell(red ? P.steel : P.white, [
    [-0.139, 0.12, 0.234, 0.09],
    [-0.092, 0.132, 0.248, 0.09],
  ]);
  shoe.oval(c.cloth, 0, -0.048, 0.177, 0.124, 0.08, 0.161);
  shoe.box(P.graphite, 0, 0.016, 0.132, 0.148, 0.078, 0.148, 0.47);
  for (let j = 0; j < 3; j++)
    shoe.box(P.white, 0, 0.044 + j * 0.022, 0.174 - j * 0.04, 0.126, 0.009, 0.019, 0.52);
  shoe.box(c.cloth, s * 0.114, 0.015, 0.032, 0.028, 0.103, 0.216, 0.28);
  shoe.box(P.white, s * 0.13, 0.019, 0.022, 0.009, 0.033, 0.139, 0.38);
  shoe.seal(p);
  return { upper, fore, thigh, shin, shoe, s };
}

function bone(piece, from, end, len, twist = 0) {
  const along = end.clone().sub(from),
    h = along.length();
  along.normalize();
  const toZ = point(cos(twist), 0, -sin(twist)).cross(along).normalize();
  const toX = along.clone().cross(toZ);
  piece.position.copy(from);
  piece.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(toX, along, toZ));
  piece.scale.y = h / len;
}
// Analytic joint solver with a pole vector. Limit extension to keep planted limbs plausible.
function solve(a, b, start, end, pole, l1, l2, twist = 0) {
  const axis = end.clone().sub(start),
    d = clamp(axis.length(), 0.15, l1 + l2 - 0.002);
  axis.normalize();
  end.copy(start).addScaledVector(axis, d);
  const t = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  pole.addScaledVector(axis, -axis.dot(pole)).normalize();
  const joint = start
    .clone()
    .addScaledVector(axis, t)
    .addScaledVector(pole, sqrt(max(0, l1 * l1 - t * t)));
  bone(a, start, joint, l1, twist);
  bone(b, joint, end, l2, twist);
}
const kicks = new Set(['kick', 'axe', 'rise', 'round', 'front', 'spin', 'side', 'teep']);
const rear = new Set([
  'cross',
  'kick',
  'axe',
  'rush',
  'counter',
  'round',
  'uppercut',
  'knee',
  'flying',
  'elbow',
  'body',
]);
const mix = (a, b, t) => a + (b - a) * t;
const angleMix = (a, b, t) => a + Math.atan2(sin(b - a), cos(b - a)) * t;
const stances = {
  // shoulder turn, height, forward lean, lead and rear guard height, reach, foot spread, bounce
  seoyun: [0.86, 1.037, 0.068, 0.54, 0.49, 0.69, 0.39, 0.038],
  kangho: [0.29, 0.931, 0.286, 0.49, 0.43, 0.738, 0.328, 0.017],
  rio: [0.56, 0.979, 0.19, 0.77, 0.725, 0.505, 0.32, 0.036],
  narin: [0.38, 1.018, 0.112, 0.732, 0.719, 0.601, 0.302, 0.025],
  classic: [0.56, 1.01, 0.143, 0.637, 0.576, 0.73, 0.334, 0.026],
};

export class FighterRig {
  constructor(scene, id, style = id ? 'raze' : 'volt', alternate = false) {
    this.group = new T.Group();
    scene.add(this.group);
    this.id = id;
    this.style = style;
    this.material = celMaterial();
    if (style === 'volt' || style === 'raze') {
      const helmet = style === 'raze';
      const c = THEMES[Number(helmet !== alternate)];
      Object.assign(this, bodyParts(this.group, this.material, c, helmet));
      this.shoulderWidth = 0.316;
      this.sides = [-1, 1].map((s) => limb(this.group, this.material, c, s, helmet));
    } else Object.assign(this, martialArtist(this.group, this.material, style, alternate));
    this.trailPoint = point();
    this.headPoint = point();
  }
  reset() {
    this.poseKey = null;
    this.last = null;
    this.from = null;
  }
  pose(f, t) {
    const { group, head, hip, jacket, id, style } = this,
      mirror = id % 2 ? -1 : 1;
    const { move, state, frame } = f,
      kind = move?.kind,
      rush = f.key === 'rush';
    const [stance, baseHeight, tilt, frontGuard, rearGuard, reach, spread, bounce] =
      stances[style] || stances.classic;
    const phase = t * (style === 'rio' ? 0.194 : style === 'kangho' ? 0.105 : 0.139) + id * 2;
    const pulse = sin(phase),
      step = sin(f.stride),
      edge = frame / (f.duration || 1);
    const kick = kicks.has(kind),
      knee = kind === 'knee' || kind === 'flying';
    const elbow = kind === 'elbow' || kind === 'slash',
      both = kind === 'grip' || kind === 'shove' || kind === 'scoop';
    const active = (rear.has(kind) ? -1 : 1) * mirror;
    const block = state === 'guard' ? 1 : 0;
    const throwing = state === 'throw',
      victim = state === 'thrown';
    const wind = move ? frame / move.wind : 0;
    const fire = move ? smooth((wind - 0.43) / 0.57) : 0;
    const ret = move ? 1 - smooth((frame - move.wind - 2) / (move.total - move.wind - 3)) : 0;
    const ext = fire * ret,
      pull = move ? smooth(wind / 0.55) * (1 - fire) : 0;
    const hurt = state === 'hit' && !f.grounded ? (1 - smooth(edge)) * (f.fallen ? 1 : 0.63) : 0;
    const airborne = state === 'hit' && !f.grounded ? smooth(f.y / 0.95) : 0;
    const folded = f.impact === 'knee' || f.impact === 'body' || f.impact === 'front';
    const recoil = hurt * (folded ? -0.63 : 1);
    const dash = state === 'dash' ? sin(PI * edge) : 0;
    const drive = dash * (f.dashX * sin(f.facing) + f.dashZ * cos(f.facing) || 0);
    const slip = state === 'slip' ? sin(PI * edge) : 0;
    const lose = state === 'lose' && !f.grounded ? smooth(frame / 25) : 0;
    const win = state === 'win' ? smooth(frame / 42) : 0;
    const turn = throwing ? smooth(edge / 0.45) : 0,
      drop = throwing ? smooth((edge - 0.48) / 0.46) : 0;
    const carry = victim ? smooth(edge / 0.38) : 0;
    const down = f.grounded ? -sin(f.pitch) : victim ? smooth((edge - 0.72) / 0.28) : lose;
    const roll = f.pitch - (lose * PI) / 2 - airborne * 0.97;
    const bop = f.speed * abs(step);
    const jump =
      kind === 'flying' || (rush && kind === 'spin') ? 0.28 * (move ? smooth((wind - 0.28) / 0.67) : 0) * ret : 0;
    const upper = kind === 'uppercut' || kind === 'scoop',
      curved = kind === 'hook' || elbow;
    const spin = kind === 'spin' ? -mirror * TAU * smooth(wind) : 0;
    // Blend at the hips and IK targets, then solve. Blending individual
    // bones after the solve would separate wrists and knees on a cancel.
    const key = state + ':' + f.key;
    if (this.poseKey !== key || t < this.prevTime) {
      this.from = t < this.prevTime ? null : this.last;
      this.changed = t;
      this.poseKey = key;
      this.fade =
        state === 'hit' ? 2.2 : state === 'attack' ? Math.min(5, move.wind * 0.48) : state === 'recover' ? 8 : 5;
    }
    this.prevTime = t;
    const a = this.from ? smooth((t - this.changed + 1) / this.fade) : 1;
    const next = {};
    const blend = (name, to) => {
      if (a < 1) to.lerp(this.from[name], 1 - a);
      next[name] = to.clone();
      return to;
    };
    const turnBody = active * (0.33 * pull - ext * (kick ? 0.59 : curved ? 0.96 : 0.767));
    let yaw = -mirror * stance + turnBody;
    if (both || throwing) yaw = mix(yaw, -mirror * 0.14, throwing ? 1 : ext);
    const lean =
      tilt +
      block * 0.155 +
      0.023 * pulse +
      0.064 * bop -
      0.52 * recoil +
      0.29 * drive +
      (kick ? -0.51 : knee ? -0.21 : kind === 'body' ? 0.47 : 0.25) * ext -
      0.19 * win +
      0.49 * slip +
      (upper ? 0.37 : 0.12) * pull +
      0.31 * turn +
      0.48 * drop;
    const waist =
      baseHeight -
      block * 0.106 +
      bounce * pulse +
      0.047 * bop -
      (upper ? 0.204 : 0.124) * pull -
      0.16 * slip -
      0.145 * dash -
      0.1 * hurt +
      (upper ? 0.112 : 0.044) * ext +
      0.068 * win -
      0.242 * turn +
      0.215 * drop;
    const hips = blend(
      'hips',
      point(
        kick || knee ? -active * ext * 0.111 : 0.043 * step * f.speed,
        mix(waist, 0.983, down),
        -0.133 * slip + 0.05 * bop + (kick ? 0.15 : upper ? 0.235 : 0.094) * ext,
      ),
    );
    let twist = spin,
      pitch = roll;
    if (a < 1) {
      twist = angleMix(this.from.twist, spin, a);
      pitch = angleMix(this.from.pitch, roll, a);
    }
    next.twist = twist;
    next.pitch = pitch;
    const root = blend('root', point(jump, (hurt * 0.218 + slip * 0.268) * mirror, down));
    group.rotation.set(pitch, f.facing + twist, root.y, 'YXZ');
    // Pitch about the pelvis, not the feet. The shoulder roll and get-up
    // share the same ground contact point, including a KO on landing.
    const h = mix(hips.y, 0.228, root.z) + f.y + root.x;
    group.position.set(f.x, h, f.z);
    if ((victim || f.grounded) && f.y >= 0)
      group.position.y = max(group.position.y, 0.248 - 0.89 * cos(pitch), 0.13 + 0.84 * cos(pitch));
    group.position.sub(point(0, hips.y, 0).applyQuaternion(group.quaternion));
    hip.position.copy(hips);
    const body = blend(
      'body',
      point(
        lean * (1 - down) * (1 - carry),
        (yaw + (f.impact === 'hook' || f.impact === 'round' ? 0.55 : 0.15) * hurt * mirror) *
          (1 - down) *
          (1 - carry),
        (-active * 0.158 * ext + (slip * 0.35 + hurt * 0.19) * mirror) * (1 - down),
      ),
    );
    hip.rotation.y = body.y * 0.49;
    jacket.position.copy(hips);
    jacket.rotation.set(body.x, body.y, body.z, 'ZXY');
    const torso = (x, y, z) => point(x, y, z).applyQuaternion(jacket.quaternion).add(hips);
    head.position.copy(torso(0, 0.871, 0.047));
    head.rotation.set(
      0.088 + body.x * 0.44 + 0.026 * pulse - win * 0.37 - recoil * 0.41 + 0.29 * carry,
      body.y * 0.29,
      body.z * 0.48,
      'YXZ',
    );
    if (this.tail)
      this.tail.rotation.set(
        0.14 + 0.105 * sin(phase - 0.5) + 0.26 * f.speed + 0.37 * ext + 0.37 * turn,
        0.17 * cos(phase) + 0.4 * body.y,
        0.11 * sin(0.55 * phase),
      );
    const localZ = f.walkX * sin(f.facing) + f.walkZ * cos(f.facing);
    const localX = f.walkX * cos(f.facing) - f.walkZ * sin(f.facing);
    // Triangular travel exactly opposes forward progress on the stance half.
    // The other half swings over the deck instead of sliding back through it.
    const travel = -Math.asin(step) / 4.1;
    for (const { s, upper: arm, fore, thigh, shin, shoe } of this.sides) {
      const lead = s === mirror,
        using = s === active;
      const pos = hips.clone().add(point(s * 0.134, -0.012, 0).applyAxisAngle(up, hip.rotation.y));
      const check =
        style === 'narin' && lead && state === 'free' ? 0.093 * Math.pow(max(0, pulse), 2) * (1 - f.speed) : 0;
      const lift = f.speed * max(0, -cos(f.stride) * s);
      const foot = point(
        s * (style === 'kangho' ? 0.32 : 0.228) + localX * travel * s,
        0.145 + 0.186 * lift + check,
        (lead ? spread : -spread) * (1 - 0.56 * f.speed) + localZ * travel * s + check * 0.71,
      );
      let ankle = 0.23 * lift + check * 2.5,
        toe = s * 0.27,
        bank = 0;
      if (throwing) foot.lerp(point(s * 0.28, 0.145, lead ? 0.27 : -0.12), turn);
      if ((kick || knee) && using) {
        const high = kind === 'axe' || kind === 'spin' || kind === 'round';
        const chamber = pull + max(0, ret * (1 - ret) * 2.1);
        foot.lerp(point(s * 0.22, 0.788, 0.34), chamber);
        if (knee) {
          foot.lerp(point(s * 0.14, 1.001, 0.15), ext);
          ankle += ext * 0.98;
        } else {
          const sweep = high ? sin(PI * fire) * s * 0.71 * ret : 0;
          foot.lerp(point(s * 0.038, high ? 1.694 : kind === 'rise' ? 1.51 : 1.274, high ? 1.011 : 1.157), ext);
          foot.x += sweep;
          ankle += -0.73 * ext + 0.32 * pull;
          bank = high ? active * ext * 0.98 : 0;
        }
      } else if (kick || knee) {
        toe -= active * ext * (knee ? 0.27 : 1.12);
        foot.lerp(point(s * 0.186, 0.145, -0.193), ext);
        foot.y += jump * 0.66;
      }
      foot.y += hurt * (lead ? 0.242 : 0.099);
      foot.lerp(point(s * 0.29, lead ? 0.58 : 0.28, lead ? 0.67 : 0.28), airborne);
      foot.lerp(point(s * 0.23, 0.26, lead ? -0.257 : 0.251), carry * (1 - down));
      foot.lerp(point(s * 0.221, 0.013, lead ? 0.043 : -0.029), down);
      blend('foot' + s, foot);
      solve(thigh, shin, pos, foot, point(s * (knee ? 0.12 : 0.38), 0.12, 1), 0.539, 0.5, -s * 0.24);
      shoe.position.copy(foot);
      const ankleAngles = blend('shoe' + s, point(ankle, toe, bank));
      shoe.rotation.set(ankleAngles.x, ankleAngles.y, ankleAngles.z, 'YXZ');
      const shoulder = torso(s * this.shoulderWidth, 0.544, 0.014);
      const hand = point(
        s * (lead ? 0.186 : 0.229),
        hips.y + (lead ? frontGuard : rearGuard) + 0.026 * pulse,
        (lead ? reach : reach * 0.689) + s * 0.047 * step * f.speed,
      );
      let pole = point(s * 0.49, -1, -0.43);
      if (both) {
        hand.lerp(point(s * 0.34, hips.y + (upper ? 0.08 : 0.39), 0.239), pull);
        hand.lerp(point(s * 0.175, upper ? 1.87 : lead ? 1.57 : 1.34, upper ? 0.88 : 1.08), ext);
      } else if (using && !(kick || knee)) {
        hand.lerp(point(s * (curved ? 0.604 : 0.378), hips.y + (upper ? 0.11 : 0.446), 0.187), pull);
        const arc = sin(PI * fire) * ret;
        let y = kind === 'body' ? 1.17 : upper ? 1.846 : kind === 'counter' ? 1.426 : 1.66;
        hand.lerp(
          point(curved ? -s * 0.157 : s * 0.076, y, elbow ? 0.633 : upper ? 0.89 : curved ? 0.93 : 1.38),
          ext,
        );
        if (upper) {
          hand.y -= 0.337 * arc;
          hand.z += 0.284 * arc;
        }
        if (curved) {
          hand.x += s * 0.424 * arc;
          pole.lerp(point(s * 0.544, elbow ? 0.13 : -0.198, 1), ext);
        }
      } else if (knee) hand.lerp(point(s * 0.191, 1.723, 0.701), ext);
      else
        hand.lerp(point(s * (kick ? 0.561 : 0.22), hips.y + (kick ? 0.426 : 0.675), kick ? -0.233 : 0.377), ext);
      if (block) {
        hand.set(s * 0.137, hips.y + 0.796, 0.513);
        pole.set(s * 0.228, -1, 0.194);
      }
      if (throwing) {
        hand.set(s * 0.227, lead ? 1.471 : 1.253, 0.907);
        hand.lerp(point(s * 0.274, hips.y + 0.81, -0.231), turn);
        hand.lerp(point(s * 0.217, 0.574, 1.034), drop);
      }
      hand.lerp(point(s * 0.421, 1.68, 0.35), carry);
      hand.lerp(point(s * 0.544, hips.y + 0.499, -0.132), hurt);
      hand.lerp(point(s * 0.58, hips.y + 0.856, 0.32), airborne);
      hand.lerp(point(s * 0.19, hips.y + 0.72, lead ? 0.63 : 0.32), dash);
      hand.lerp(point(s * 0.205, hips.y + 0.581, 0.46), slip);
      hand.lerp(lead ? point(s * 0.394, 2.431, 0.207) : point(s * 0.4, 0.958, 0.206), win);
      hand.lerp(point(s * 0.687, 1.27, 0.071), down);
      blend('hand' + s, hand);
      blend('pole' + s, pole);
      solve(arm, fore, shoulder, hand, pole, 0.412, 0.441, body.y * 0.12);
      if (using) this.trailPoint.copy(knee ? shin.position : elbow ? fore.position : kick ? foot : hand);
    }
    this.last = next;
    this.headPoint
      .copy(head.position)
      .add(point(0, 0.41, 0))
      .applyQuaternion(group.quaternion)
      .add(group.position);
    this.trailPoint.applyQuaternion(group.quaternion).add(group.position);
    this.material.emissive.setHex(
      f.flash > 3 ? 0x803824 : rush && ext < 0.9 ? (id % 2 ? 0x56150c : 0x0a315a) : 0,
    );
  }
}
