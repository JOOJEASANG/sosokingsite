// Fallback when WebGL2 is unavailable. All actors share a single depth buffer.
// Reuse the pixels and depth storage, even when all six fighters overlap.
import * as T from '../vendor/three.module.min.js';
import { EDGE } from './combat.js';

const pv = new T.Matrix4(),
  matrix = new T.Matrix4(),
  normal = new T.Matrix3(),
  vec = new T.Vector3();
const vertexColors = new WeakMap();
const { min, max, sqrt, floor, ceil } = Math;
const toByte = (n) => min(255, n * 255) | 0;
const rgb = (r, g, b) => (255 << 24) | (toByte(b) << 16) | (toByte(g) << 8) | toByte(r);
const ink = rgb(0.037, 0.043, 0.106);
let buffer;
function prepare(canvas, texture) {
  const w = canvas.width,
    h = canvas.height;
  if (buffer && buffer.width === w && buffer.height === h && buffer.texture === texture) return buffer;
  const image = new ImageData(w, h);
  const deck = texture.getContext('2d').getImageData(0, 0, texture.width, texture.height);
  buffer = {
    width: w,
    height: h,
    image,
    pixels: new Uint32Array(image.data.buffer),
    depth: new Float32Array(w * h),
    ground: new Uint32Array(deck.data.buffer),
    texture,
  };
  return buffer;
}
function actor(group, w, h, target) {
  const { width, height, depth, pixels } = target;
  group.updateMatrixWorld(true);
  group.traverse((obj) => {
    if (!obj.isMesh || obj.userData.outline) return;
    const { position, color, normal: n } = obj.geometry.attributes;
    const p = position.array,
      ns = n.array;
    let colors = vertexColors.get(obj.geometry);
    if (!colors) {
      colors = color.array.map(sqrt);
      vertexColors.set(obj.geometry, colors);
    }
    const m = matrix.multiplyMatrices(pv, obj.matrixWorld).elements;
    const l = normal.getNormalMatrix(obj.matrixWorld).elements;
    const flash = obj.material.emissive?.r || 0;
    for (let i = 0; i < p.length; i += 9) {
      let x = p[i],
        y = p[i + 1],
        z = p[i + 2];
      const iz = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]);
      const ax = w * (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * iz),
        ay = h * (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * iz);
      x = p[i + 3];
      y = p[i + 4];
      z = p[i + 5];
      const jz = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]);
      const bx = w * (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * jz),
        by = h * (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * jz);
      x = p[i + 6];
      y = p[i + 7];
      z = p[i + 8];
      const kz = 1 / (m[3] * x + m[7] * y + m[11] * z + m[15]);
      const cx = w * (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * kz),
        cy = h * (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * kz);
      const ux = cx - ax,
        uy = cy - ay,
        vx = bx - ax,
        vy = by - ay;
      const area = ux * vy - uy * vx;
      if (area <= 0.006) continue;
      const left = max(0, ceil(min(ax, bx, cx))),
        right = min(width - 1, floor(max(ax, bx, cx))),
        top = max(0, ceil(min(ay, by, cy))),
        bottom = min(height - 1, floor(max(ay, by, cy)));
      if (left > right || top > bottom) continue;
      x = ns[i];
      y = ns[i + 1];
      z = ns[i + 2];
      const nx = l[0] * x + l[3] * y + l[6] * z,
        ny = l[1] * x + l[4] * y + l[7] * z,
        nz = l[2] * x + l[5] * y + l[8] * z;
      const light = (0.29 * nx + 0.76 * ny + 0.57 * nz) / sqrt(nx * nx + ny * ny + nz * nz);
      const k = obj.material.isMeshBasicMaterial
        ? 1
        : light > 0.56
          ? 1.11
          : light > 0.04
            ? 0.945
            : light > -0.45
              ? 0.755
              : 0.57;
      const tint = rgb(
        colors[i] * k + flash,
        colors[i + 1] * k + flash * 0.5,
        colors[i + 2] * k + flash * 0.3 + (1 - min(1, k)) * 0.145,
      );
      const dz1 = (kz - iz) / area,
        dz2 = (jz - iz) / area;
      for (let row = top; row <= bottom; row++) {
        let a = (left - ax) * vy - (row - ay) * vx;
        let b = ux * (row - ay) - uy * (left - ax);
        let index = row * width + left;
        for (let col = left; col <= right; col++, index++, a += vy, b -= uy) {
          if (a < 0 || b < 0 || a + b > area) continue;
          const d = iz + a * dz1 + b * dz2;
          if (d <= depth[index]) continue;
          depth[index] = d;
          pixels[index] = tint;
        }
      }
    }
  });
}
function outline({ width: w, height: h, depth, pixels }) {
  const r = h > 680 ? 2 : 1;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1, id = y * w + 1; x < w - 1; x++, id++) {
      const z = depth[id];
      if (!z) continue;
      const edge = z - 0.205 * z * z;
      if (depth[id - 1] < edge || depth[id + 1] < edge || depth[id - w] < edge || depth[id + w] < edge) {
        pixels[id] = ink;
        if (r === 2) pixels[id + 1] = pixels[id + w] = ink;
      }
    }
}
export function software(canvas, texture, rigs, cam, fighters) {
  const ctx = canvas.getContext('2d');
  const buf = prepare(canvas, texture);
  const { width, height, image, pixels, ground, depth } = buf;
  const w = width / 2,
    h = height / 2;
  pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const { x, y, z } = cam.position,
    f = h * cam.projectionMatrix.elements[5],
    c = cam.matrixWorld.elements[5],
    s = -cam.matrixWorld.elements[6];
  const span = texture.width / (2 * EDGE);
  pixels.fill(0);
  depth.fill(0);
  for (let row = 0; row < height; row++) {
    const u = (h - row) / f;
    if (s - c * u <= 0.0001) continue;
    const dz = y / (s - c * u),
      v = z - dz * (c + s * u);
    if (Math.abs(v) >= EDGE) continue;
    const k = f / dz,
      r = sqrt(EDGE * EDGE - v * v);
    const left = max(0, ceil(w - (r + x) * k)),
      right = min(width - 1, floor(w + (r - x) * k));
    const top = floor((v + EDGE) * span) * texture.width;
    let tx = (x + EDGE + (left - w) / k) * span;
    for (let j = left, idx = width * row + left; j <= right; j++, idx++, tx += span / k)
      pixels[idx] = ground[top + (tx | 0)];
  }
  for (const a of fighters) {
    if (a.outside || (a.ko && a.frame > 36)) continue;
    vec.set(a.x, 0, a.z).applyMatrix4(pv);
    const rad = (0.79 * f) / max(1, c * (z - a.z) + s * y),
      rx = (vec.x + 1) * w,
      ry = (1 - vec.y) * h;
    const sy = rad * max(0.235, s * 0.78);
    for (let row = max(0, ceil(ry - sy)); row < min(height, ry + sy); row++) {
      const half = rad * sqrt(max(0, 1 - ((row - ry) / sy) ** 2));
      for (let j = max(0, ceil(rx - half)); j < min(width, rx + half); j++) {
        const i = row * width + j;
        pixels[i] = 0xff000000 | ((pixels[i] & 0xfefefe) >>> 1);
      }
    }
  }
  for (const a of fighters) if (rigs[a.id].group.visible) actor(rigs[a.id].group, w, h, buf);
  outline(buf);
  ctx.putImageData(image, 0, 0);
}
