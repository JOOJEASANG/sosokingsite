// Canvas rasterizer for browsers with hardware acceleration / WebGL2 disabled.
// It projects the same meshes, poses and camera as the WebGL renderer.
import * as T from '../vendor/three.module.min.js';
import { EDGE } from './combat.js';
const vec = new T.Vector3(),
  mat = new T.Matrix4(),
  normal = new T.Matrix3(),
  dir = new T.Vector3();
const light = new T.Vector3(0.34, 0.83, 0.64).normalize();
function actor(ctx, group, pv, w, h) {
  group.updateMatrixWorld(true);
  const faces = [];
  group.traverse((obj) => {
    if (!obj.isMesh) return;
    const { position, color, normal: n } = obj.geometry.attributes;
    mat.multiplyMatrices(pv, obj.matrixWorld);
    normal.getNormalMatrix(obj.matrixWorld);
    const m = obj.material,
      flash = m.emissive?.r || 0;
    for (let i = 0; i < position.count; i += 3) {
      const v = vec.fromBufferAttribute(position, i).applyMatrix4(mat);
      const x = v.x,
        y = v.y,
        z = v.z;
      v.fromBufferAttribute(position, i + 1).applyMatrix4(mat);
      const a = v.x,
        b = v.y,
        t = v.z;
      v.fromBufferAttribute(position, i + 2).applyMatrix4(mat);
      if ((a - x) * (v.y - y) - (b - y) * (v.x - x) <= 0) continue;
      dir.fromBufferAttribute(n, i).applyNormalMatrix(normal);
      const k = m.isMeshBasicMaterial ? 1 : 0.57 + 0.53 * Math.max(0, light.dot(dir));
      const channel = (c, extra) => Math.min(255, Math.floor(255 * (Math.sqrt(c) * k + flash * extra)));
      const ink =
        'rgb(' +
        channel(color.getX(i), 0.9) +
        ',' +
        channel(color.getY(i), 0.5) +
        ',' +
        channel(color.getZ(i), 0.35) +
        ')';
      faces.push({
        depth: z + t + v.z,
        ink,
        pts: [(x + 1) * w, (1 - y) * h, (a + 1) * w, (1 - b) * h, (v.x + 1) * w, (1 - v.y) * h],
      });
    }
  });
  faces.sort((a, b) => b.depth - a.depth);
  ctx.lineWidth = 0.62;
  for (const { ink, pts: p } of faces) {
    ctx.fillStyle = ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(p[2], p[3]);
    ctx.lineTo(p[4], p[5]);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}
export function software(canvas, texture, rigs, cam, duel) {
  const ctx = canvas.getContext('2d'),
    w = canvas.width / 2,
    h = canvas.height / 2;
  ctx.clearRect(0, 0, 2 * w, 2 * h);
  const pv = mat.clone().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const { x, y, z } = cam.position,
    f = h * cam.projectionMatrix.elements[5],
    c = cam.matrixWorld.elements[5],
    s = -cam.matrixWorld.elements[6];
  // Each scanline of the horizontal deck has a single depth.
  for (let r = 0; r < h * 2; r++) {
    const u = (h - r) / f;
    if (s - c * u <= 0.0001) continue;
    const dz = y / (s - c * u),
      row = z - dz * (c + s * u);
    if (Math.abs(row) > EDGE) continue;
    const k = f / dz,
      half = Math.sqrt(EDGE * EDGE - row * row),
      span = texture.width / (2 * EDGE);
    ctx.drawImage(
      texture,
      (EDGE - half) * span,
      (row + EDGE) * span,
      2 * half * span,
      2,
      w - (half + x) * k,
      r,
      2 * half * k,
      1.3,
    );
  }
  const list = duel.fighters.slice().sort((a, b) => a.z - b.z);
  for (const f of list) {
    if (f.outside) continue;
    const p = vec.set(f.x, 0, f.z).applyMatrix4(pv);
    const sz = fScale(cam, f.z);
    ctx.beginPath();
    ctx.ellipse((1 + p.x) * w, (1 - p.y) * h, sz * 0.8, sz * 0.205, 0, 0, 7);
    ctx.fillStyle = '#030617ac';
    ctx.fill();
  }
  for (const f of list) if (f.y > -0.65) actor(ctx, rigs[f.id].group, pv, w, h);
  function fScale(cam, depth) {
    return f / Math.max(1, c * (z - depth) + s * y);
  }
}
