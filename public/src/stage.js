// Hand-drawn runway markings, weathered tiles and safety lights on the rooftop.
import * as T from '../vendor/three.module.min.js';
import { paintDeck } from './decks.js';
const PI = Math.PI;
export function runway(venue) {
  if (venue.id !== 'seoul') return paintDeck(venue);
  const map = document.createElement('canvas');
  map.width = map.height = 2048;
  const g = map.getContext('2d');
  g.translate(1024, 1024);
  const ink = (c, w = 1) => {
    g.fillStyle = c;
    g.strokeStyle = c;
    g.lineWidth = w;
  };
  const arc = (r, a = 0, b = 2 * PI) => {
    g.beginPath();
    g.arc(0, 0, r, a, b);
    g.stroke();
  };
  const line = (x, y, a, b) => {
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(a, b);
    g.stroke();
  };
  let seed = 24;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const light = g.createRadialGradient(0, -127, 0, 0, 0, 1032);
  light.addColorStop(0, '#475876');
  light.addColorStop(0.6, '#283757');
  light.addColorStop(1, '#0d142b');
  ink(light);
  g.fillRect(-1024, -1024, 2048, 2048);
  for (let i = -5; i < 5; i++)
    for (let j = -5; j < 5; j++) {
      const x = i * 220,
        y = j * 220;
      ink('rgba(120,148,179,' + rand() * 0.125 + ')');
      g.fillRect(x, y, 220, 220);
      ink('#111e34', 4);
      g.strokeRect(x, y, 220, 220);
      ink('#647a9b80', 2);
      g.strokeRect(x + 4, y + 4, 213, 213);
      for (let k = 0; k < 4; k++) {
        ink('#121d38');
        g.fillRect(x + 10 + (k % 2) * 195, y + 10 + 195 * (k >> 1), 6, 6);
      }
      if (rand() < 0.35) {
        ink('#12203a80');
        for (let k = 0; k < 8; k++) g.fillRect(x + 22 + k * 9, y + 195, 5, 10);
      }
    }
  g.save();
  g.scale(1, 0.93);
  ink('#a2c2d557', 10);
  arc(390);
  ink('#b4cbec99', 3);
  arc(368);
  for (let i = 0; i < 4; i++) {
    g.rotate(PI / 2);
    ink('#b2cde493', 17);
    arc(390, 0.18, 1.39);
    ink('#c8dbeea8', 7);
    line(0, 335, 0, 433);
  }
  g.restore();
  ink('#cdddf790');
  g.save();
  g.transform(1, 0, -0.345, 1, 0, 0);
  for (let j = -1; j < 2; j++) {
    g.beginPath();
    g.moveTo(j * 123 - 47, -162);
    g.lineTo(j * 123 + 48, -162);
    g.lineTo(j * 123 + 48, 98);
    g.lineTo(j * 123 - 47, 165);
    g.fill();
  }
  g.restore();
  for (let i = 0; i < 2; i++) {
    g.rotate(PI);
    ink(i ? '#219df7a8' : '#ff5540a8');
    g.fillRect(-568, -149, 12, 298);
    for (let k = 0; k < 13; k++) g.fillRect(-585, -145 + 23 * k, 10, 7);
    ink('#c0d5fc70');
    g.save();
    g.translate(0, -530);
    g.textAlign = 'center';
    g.font = 'italic 900 55px sans-serif';
    g.fillText('R U S H D O W N', 0, 0);
    g.restore();
  }
  ink('#8eacdb90', 3);
  arc(790);
  arc(805);
  arc(865);
  for (let i = 0; i < 180; i++) {
    g.rotate(PI / 90);
    ink('#99bfe488');
    g.fillRect(-2, 805, 5, i % 5 === 0 ? 53 : 22);
  }
  ink('#0b1224', 126);
  arc(959);
  ink('#ffb52b', 16);
  arc(898);
  ink('#fff29d', 3);
  arc(892);
  ink('#51618f', 5);
  arc(980);
  ink('#092447', 14);
  arc(1014);
  for (let i = 0; i < 96; i++) {
    g.rotate(PI / 48);
    g.save();
    if (i % 12 < 8) {
      g.translate(0, 920);
      g.transform(1, 0, -0.65, 1, 0, 0);
      ink('#ffc933');
      g.fillRect(0, 0, 30, 44);
    } else if (i % 12 === 9) {
      g.translate(29, 945);
      g.rotate(PI);
      g.font = '900 32px sans-serif';
      g.textAlign = 'center';
      ink('#ffe756');
      g.fillText('RING OUT', 0, 9);
    }
    g.restore();
    ink(i % 8 < 6 ? '#c4eeff' : '#257eff', 12);
    arc(997, 0, PI / 53);
  }
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 18; i++) {
    g.rotate(PI / 9);
    const a = g.createRadialGradient(0, 948, 0, 0, 948, 412);
    a.addColorStop(0, i % 3 ? '#0e60edaa' : '#e2135a80');
    a.addColorStop(1, '#0000');
    ink(a);
    g.fillRect(-413, 505, 825, 529);
  }
  g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 45000; i++) {
    ink(rand() < 0.86 ? '#0916352c' : '#d2e2ff21');
    g.fillRect(rand() * 2048 - 1024, rand() * 2048 - 1024, rand() * 6 + 1, rand() * 2 + 1);
  }
  for (let i = 0; i < 500; i++) {
    const x = rand() * 2048 - 1024,
      y = rand() * 2048 - 1024;
    ink('#0d153235', rand() * 2);
    line(x, y, x + rand() * 100 - 50, y + rand() * 30);
  }
  return map;
}
export function platform(scene, canvas, venue) {
  const EDGE = venue.edge;
  const object = (g, m, x, y, z) => {
    const o = new T.Mesh(g, m);
    o.position.set(x, y, z);
    scene.add(o);
    return o;
  };
  const dark = new T.MeshBasicMaterial({ color: venue.base });
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const disc = object(new T.CircleGeometry(EDGE, 96), new T.MeshBasicMaterial({ map }), 0, 0, 0);
  disc.rotation.x = -PI / 2;
  object(new T.CylinderGeometry(EDGE, EDGE - 0.09, 0.57, 96), dark, 0, -0.295, 0);
  object(
    new T.CylinderGeometry(EDGE - 0.006, EDGE - 0.017, 0.056, 96),
    new T.MeshBasicMaterial({ color: venue.rim }),
    0,
    -0.121,
    0,
  );
  const m = new T.MeshBasicMaterial({ color: venue.id === 'seoul' ? 0x172844 : venue.base });
  object(new T.CylinderGeometry(EDGE - 0.33, EDGE - 0.53, 9, 48), m, 0, -5, 0);
  const unit = new T.BoxGeometry(1, 1, 1);
  for (let i = 0; i < 28; i++) {
    const a = (i * PI) / 14;
    const col = new T.MeshBasicMaterial({ color: i % 4 === 0 ? (venue.wall ? 0xc63827 : 0xff6134) : venue.rim });
    const h = i % 3 ? 0.54 : 1.93;
    const x = Math.cos(a) * (EDGE + 0.16),
      z = Math.sin(a) * (EDGE + 0.16);
    if (z < 0.3) {
      object(unit, dark, x, -0.39, z).scale.set(0.184, 0.67, 0.184);
      object(unit, col, x, -0.019, z).scale.set(0.152, 0.088, 0.152);
    }
    if (venue.id === 'seoul' && z < 0.3 && Math.abs(x) > 3.15) {
      const px = x * 1.87,
        pz = z * 1.43;
      object(unit, m, px, -3, pz).scale.set(1.68, 5.6, 1.4);
      object(unit, dark, px, h * 0.5 - 0.26, pz).scale.set(0.075, h, 0.075);
      object(unit, col, px, h - 0.26, pz).scale.set(0.09, 0.073, 0.08);
    }
  }
  const sc = document.createElement('canvas');
  sc.width = sc.height = 128;
  const brush = sc.getContext('2d'),
    g = brush.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, '#010612f0');
  g.addColorStop(0.51, '#00061cbb');
  g.addColorStop(0.86, '#00061c46');
  g.addColorStop(1, '#00061c00');
  brush.fillStyle = g;
  brush.fillRect(0, 0, 128, 128);
  const shadowMap = new T.CanvasTexture(sc);
  return [0, 1, 2, 3, 4, 5].map(() => {
    const o = object(
      new T.PlaneGeometry(2.36, 1.36),
      new T.MeshBasicMaterial({ map: shadowMap, transparent: true, depthWrite: false }),
      0,
      0.009,
      0,
    );
    o.rotation.x = -PI / 2;
    return o;
  });
}
