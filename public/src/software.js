// Canvas fallback projects the arena and shadows; characters are 2D cels.
import * as T from '../vendor/three.module.min.js';
const pv = new T.Matrix4(), vec = new T.Vector3();
const { min, max, sqrt, floor, ceil } = Math;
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
    ground: new Uint32Array(deck.data.buffer),
    texture,
  };
  return buffer;
}
export function software(canvas, texture, cam, fighters, EDGE) {
  const ctx = canvas.getContext('2d');
  const buf = prepare(canvas, texture);
  const { width, height, image, pixels, ground } = buf;
  const w = width / 2,
    h = height / 2;
  pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const { x, y, z } = cam.position,
    f = h * cam.projectionMatrix.elements[5],
    c = cam.matrixWorld.elements[5],
    s = -cam.matrixWorld.elements[6];
  const span = texture.width / (2 * EDGE);
  pixels.fill(0);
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
  ctx.putImageData(image, 0, 0);
}
