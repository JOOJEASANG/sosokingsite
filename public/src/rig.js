// Procedural hard-surface fighter rigs. Feet and hands are driven by two-bone IK.
import * as T from '../vendor/three.module.min.js';
import { clamp } from './combat.js';
const { sin, cos, abs, max, min, pow, PI, sqrt } = Math,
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
// Merge the geometry of each rigid part to keep the number of draw calls low.
class Piece extends T.Group {
  constructor(parent) {
    super();
    parent.add(this);
    this.vertices = [];
    this.colors = [];
  }
  addGeometry(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const col = new T.Color(color);
    geo.rotateX(rx);
    geo.rotateY(ry);
    geo.rotateZ(rz);
    geo.translate(x, y, z);
    const pts = geo.attributes.position,
      idx = geo.index;
    for (let i = 0; i < (idx ? idx.count : pts.count); i++) {
      let j = idx ? idx.getX(i) : i;
      this.vertices.push(pts.getX(j), pts.getY(j), pts.getZ(j));
      this.colors.push(col.r, col.g, col.b);
    }
    geo.dispose();
  }
  box(c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    this.addGeometry(new T.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz);
  }
  oval(c, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0, n = 10) {
    this.addGeometry(new T.SphereGeometry(1, n, 7).scale(w, h, d), c, x, y, z, rx, ry, rz);
  }
  // rows: [height, half width, half depth, depth offset, side offset]
  shell(c, rows, n = 10) {
    const v = [],
      ix = [];
    for (let [j, [y, w, d, z = 0, x = 0]] of rows.entries()) {
      for (let i = 0; i < n; i++) {
        const a = ((i + 0.5) * TAU) / n;
        v.push(x + w * sin(a), y, z + d * cos(a));
        if (j) {
          let l = j * n + i,
            r = j * n + ((i + 1) % n);
          ix.push(l - n, r - n, l, l, r - n, r);
        }
      }
    }
    const top = (rows.length - 1) * n;
    for (let i = 1; i < n - 1; i++) ix.push(0, i + 1, i, top, top + i, top + i + 1);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(v, 3));
    g.setIndex(ix);
    this.addGeometry(g, c);
  }
  seal(material) {
    const geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.Float32BufferAttribute(this.vertices, 3));
    geo.setAttribute('color', new T.Float32BufferAttribute(this.colors, 3));
    geo.computeVertexNormals();
    this.surface = new T.Mesh(geo, material);
    this.add(this.surface);
    delete this.vertices;
    delete this.colors;
    return this;
  }
}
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
const strikes = { kick: 1, axe: 1, rise: 1 };
export class FighterRig {
  constructor(scene, id) {
    this.group = new T.Group();
    scene.add(this.group);
    this.id = id;
    this.material = new T.MeshPhongMaterial({
      vertexColors: true,
      flatShading: true,
      shininess: 12,
      specular: 0x1d2032,
    });
    const c = THEMES[id];
    Object.assign(this, bodyParts(this.group, this.material, c, id));
    this.sides = [-1, 1].map((s) => limb(this.group, this.material, c, s, id));
    this.trailPoint = point();
    this.headPoint = point();
  }
  pose(f, t) {
    const { group, head, hip, jacket, id } = this,
      mirror = id ? -1 : 1;
    const pulse = sin(t * 0.128 + id * 2),
      move = f.move,
      kind = move?.kind;
    const step = sin(f.stride),
      edge = f.frame / (f.duration || 1);
    const start = move ? smooth(f.frame / (move.wind * 0.6)) : 0;
    const fire = move ? smooth((f.frame / move.wind - 0.41) / 0.59) : 0;
    const ret = move ? 1 - smooth((f.frame - move.wind - 2) / (move.total - move.wind - 3)) : 0;
    const ext = fire * ret,
      pull = start * (1 - fire);
    const kick = !!strikes[kind],
      high = kind === 'axe',
      rush = kind === 'rush';
    const active = (['cross', 'kick', 'axe', 'rush', 'counter'].includes(kind) ? -1 : 1) * mirror;
    const hurt = f.state === 'hit' ? (1 - smooth(edge)) * (f.fallen ? 1 : 0.63) : 0;
    const slip = f.state === 'slip' ? sin(PI * edge) : 0;
    const lose = f.state === 'lose' ? smooth(f.frame / 25) : 0;
    const win = f.state === 'win' ? smooth(f.frame / 42) : 0;
    const bop = f.speed * abs(step);
    let yaw = -mirror * 0.56 + active * (0.25 * pull - ext * (kick ? 0.5 : 0.72));
    let lean =
      0.143 +
      0.025 * pulse +
      0.07 * bop -
      0.68 * hurt +
      (kick ? -0.51 : 0.24) * ext -
      0.19 * win +
      0.49 * slip +
      0.07 * pull;
    const waist =
      1.01 + 0.026 * pulse + 0.064 * bop - 0.13 * pull - 0.165 * slip - 0.12 * hurt + 0.05 * ext + 0.08 * win;
    group.position.set(f.x, f.y + lose * 0.23, f.z);
    group.rotation.set(-lose * 1.56, f.yaw, (hurt * 0.22 + slip * 0.32) * mirror, 'YXZ');
    group.position.z += cos(f.yaw) * lose * 0.32;
    group.position.x += sin(f.yaw) * lose * 0.32;
    const hips = point(kick ? -active * ext * 0.12 : 0, waist, slip * -0.16 + 0.054 * bop);
    hip.position.copy(hips);
    hip.rotation.y = yaw * 0.45;
    jacket.position.copy(hips);
    jacket.rotation.set(lean, yaw, -active * 0.16 * ext + (slip * 0.35 + hurt * 0.19) * mirror, 'ZXY');
    const torso = (x, y, z) => point(x, y, z).applyQuaternion(jacket.quaternion).add(hips);
    head.position.copy(torso(0, 0.874, 0.062));
    head.rotation.set(
      0.116 + lean * 0.42 + 0.052 * pulse - win * 0.37 - hurt * 0.51,
      yaw * 0.66,
      -active * ext * 0.07,
      'YXZ',
    );
    const localZ = f.walkX * sin(f.yaw) + f.walkZ * cos(f.yaw);
    const localX = f.walkX * cos(f.yaw) - f.walkZ * sin(f.yaw);
    for (const { s, upper, fore, thigh, shin, shoe } of this.sides) {
      const lead = s === mirror,
        using = s === active;
      const pos = hips.clone().add(point(s * 0.134, -0.012, 0).applyAxisAngle(up, hip.rotation.y));
      const lift = f.speed * max(0, -cos(f.stride) * s);
      const foot = point(
        s * 0.282 + localX * step * s * 0.25,
        0.145 + 0.224 * lift,
        (lead ? 0.334 : -0.391) * (1 - 0.4 * f.speed) + localZ * step * s * 0.341,
      );
      if (kick && using) {
        foot.lerp(point(s * 0.19, 0.81, 0.424), pull);
        foot.lerp(point(s * 0.042, high ? 1.69 : kind === 'rise' ? 1.49 : 1.19, high ? 1.04 : 1.13), ext);
      }
      foot.y += hurt * (lead ? 0.25 : 0.11);
      foot.lerp(point(s * 0.225, waist - 0.958, lead ? 0.067 : -0.042), lose);
      solve(thigh, shin, pos, foot, point(s * 0.43, 0, 1), 0.539, 0.5, -s * 0.24);
      shoe.position.copy(foot);
      shoe.rotation.set(
        0.16 * lift + (kick && using ? -1.08 * ext + 0.21 * pull : 0),
        s * 0.32,
        high && using ? active * ext * 1.13 : 0,
        'YXZ',
      );
      const shoulder = torso(s * 0.316, 0.544, 0.014);
      const hand = point(
        s * (lead ? 0.183 : 0.24),
        waist + (lead ? 0.637 : 0.576) + pulse * 0.031,
        (lead ? 0.73 : 0.462) + s * 0.047 * step * f.speed,
      );
      if (using && !kick) {
        hand.lerp(point(s * 0.399, waist + 0.42, 0.124), pull);
        hand.lerp(
          point(
            kind === 'hook' ? -0.11 * s : s * 0.064,
            kind === 'jab' ? 1.71 : kind === 'counter' ? 1.414 : 1.59,
            1.47,
          ),
          ext,
        );
      } else if (kick || !using) {
        hand.lerp(point(s * 0.54, waist + 0.462, kick ? -0.28 : 0.225), ext);
      }
      hand.lerp(point(s * 0.48, waist + 0.46, -0.136), hurt);
      hand.lerp(point(s * 0.216, waist + 0.532, 0.468), slip);
      hand.lerp(lead ? point(s * 0.396, 2.41, 0.2) : point(s * 0.418, 0.994, 0.219), win);
      hand.lerp(point(s * 0.63, 1.287, 0.012), lose);
      solve(upper, fore, shoulder, hand, point(s * 0.53, -1, -0.43), 0.412, rush ? 0.489 : 0.441, yaw * 0.12);
      if (using) this.trailPoint.copy(kick ? foot : hand);
    }
    this.headPoint
      .copy(head.position)
      .add(point(0, 0.416, 0))
      .applyQuaternion(group.quaternion)
      .add(group.position);
    this.trailPoint.applyQuaternion(group.quaternion).add(group.position);
    this.material.emissive.setHex(
      f.flash > 3 ? 0x944431 : kind === 'rush' && ext < 0.9 ? (id ? 0x56150c : 0x0a315a) : 0,
    );
  }
}
