import * as T from '../vendor/three.module.min.js';
import { mapleLeaf } from './decks.js';
import { venues } from './venues.js';
const { sin, cos, PI } = Math;
const radius = venues.dojo.edge + 0.13;
const railHeights = [0.08, 0.32, 0.73];
const post = (angle, y) => new T.Vector3(cos(angle) * radius, y, sin(angle) * radius);
// The rear rail sits behind the characters even when the camera is tight.
const rails = railHeights.map((y) => Array.from({ length: 23 }, (_, j) => post((-j * PI) / 22, y)));
export function scenery(view) {
  const g = view.back,
    { w, h, phase, venue } = view;
  if (venue.id === 'seoul') return;
  g.clearRect(0, 0, w, h);
  const time = view.lowMotion.matches ? 0 : phase;
  if (venue.wall) {
    const line = (points, color, width) => {
      g.strokeStyle = color;
      g.lineWidth = width;
      g.beginPath();
      for (const a of points) g.lineTo(...a);
      g.stroke();
    };
    const projected = rails.map((row) => row.map((p) => view.project(p)));
    g.lineCap = 'round';
    for (let i = 0; i < 23; i++) {
      const [x, y] = projected[2][i],
        base = projected[0][i],
        size = (base[1] - y) * 0.13;
      if (x < -40 || x > w + 40 || size < 0.25) continue;
      const top = [x, y - size * 1.66];
      line([base, top], '#331b20', size * 1.96);
      line([base, top], '#98382a', size * 1.34);
      g.fillStyle = '#423128';
      g.fillRect(x - size, y - size * 2.3, 2 * size, 1.54 * size);
      g.fillStyle = '#c8934f';
      g.fillRect(x - size, y - size * 2.3, 2 * size, 0.38 * size);
      if (i % 4 === 1) {
        const light = 0.79 + 0.16 * sin(time * 4 + i);
        g.fillStyle = 'rgba(255,199,98,' + light + ')';
        g.fillRect(x - size * 0.81, y - size * 4.57, size * 1.62, size * 2.21);
        g.fillStyle = '#402823';
        g.fillRect(x - size * 1.31, y - size * 5.12, 2.62 * size, size * 0.65);
        const glow = g.createRadialGradient(x, y - size * 3, 0, x, y - size * 3, size * 6);
        glow.addColorStop(0, '#ffc146a0');
        glow.addColorStop(1, '#ff970000');
        g.fillStyle = glow;
        g.fillRect(x - 6 * size, y - 9 * size, 12 * size, 12 * size);
      }
    }
    for (const row of projected) {
      line(row, '#37181c', Math.max(3, h * 0.014));
      line(row, '#9c3c27', Math.max(2, h * 0.009));
      line(
        row.map(([x, y]) => [x, y - h * 0.004]),
        '#f6ae63',
        Math.max(1, h * 0.0019),
      );
    }
    for (let i = 0; i < 30; i++) {
      const t = time * (0.059 + 0.011 * (i % 4)),
        b = i * 13.51 + t * 9;
      const x = (((i * 0.731 + t * 0.4) % 1.2) - 0.1) * w + sin(b) * w * 0.034;
      const y = (((i * 0.537 + t) % 1) - 0.1) * h * 0.87;
      mapleLeaf(
        g,
        x,
        y,
        (0.005 + 0.006 * (0.5 + 0.5 * sin(b))) * h,
        b * 0.78,
        ['#ed5024', '#ffc04e', '#b62618'][i % 3],
      );
    }
  } else {
    // Distant gulls and glints in the harbor. All animation uses the match clock.
    g.lineWidth = Math.max(1, h * 0.002);
    g.strokeStyle = '#182731cd';
    for (let i = 0; i < 4; i++) {
      const x = (((i * 0.051 + time * 0.021 + 0.48) % 1.14) - 0.07) * w;
      const y = (0.227 + 0.037 * sin(i * 4 + time * 0.8)) * h,
        size = h * (0.009 + 0.002 * i);
      const dy = sin(time * 4 + i) * size * 0.44;
      g.beginPath();
      g.moveTo(x - size, y - dy);
      g.quadraticCurveTo(x - size * 0.48, y - size * 0.35, x, y + size * 0.2);
      g.quadraticCurveTo(x + size * 0.48, y - size * 0.35, x + size, y - dy);
      g.stroke();
    }
    for (let i = 1; i <= 75; i++) {
      const s = sin(i * 44.1 + time * 2.23);
      const x = ((i * 0.794) % 1) * w + 9 * s,
        y = (0.427 + 0.32 * ((i * 0.37) % 1)) * h;
      g.fillStyle = i % 2 ? '#6be5d491' : '#ffd18a94';
      g.fillRect(x, y, (s + 1) * w * 0.007, 1.6);
    }
  }
}
