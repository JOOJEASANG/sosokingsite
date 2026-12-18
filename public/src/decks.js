// Paint one texture per stage change. The hardware and software renderers
// use the same chart, with the playable boundary at radius 1024.
const circle = Math.PI * 2;
export function mapleLeaf(g, x, y, s, spin, color) {
  g.save();
  g.translate(x, y);
  g.rotate(spin);
  g.scale(s, s);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 0.49);
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.68,
      h = 1 - Math.abs(i) * 0.104;
    g.lineTo(Math.sin(a - 0.38) * 0.35, -Math.cos(a - 0.38) * 0.35);
    g.lineTo(Math.sin(a - 0.22) * h * 0.64, -Math.cos(a - 0.22) * h * 0.64);
    g.lineTo(Math.sin(a) * h, -Math.cos(a) * h);
    g.lineTo(Math.sin(a + 0.22) * h * 0.64, -Math.cos(a + 0.22) * h * 0.64);
  }
  g.lineTo(0.04, 0.44);
  g.lineTo(-0.11, 0.93);
  g.closePath();
  g.fill();
  g.restore();
}
export function paintDeck(venue) {
  const map = document.createElement('canvas');
  map.width = map.height = 2048;
  const g = map.getContext('2d');
  const dojo = venue.wall;
  let seed = dojo ? 44 : 83;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const rect = (c, x, y, w, h) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  const ring = (r, c, width, angle = 0, span = circle) => {
    g.beginPath();
    g.arc(0, 0, r, angle, angle + span);
    g.strokeStyle = c;
    g.lineWidth = width;
    g.stroke();
  };
  const bolt = (x, y, r) => {
    g.fillStyle = '#081216a8';
    g.beginPath();
    g.arc(x, y, r, 0, circle);
    g.fill();
    rect('#fef6ca6b', x - r / 2, y - r * 0.7, r, 2);
  };
  g.translate(1024, 1024);
  g.textAlign = 'center';
  if (dojo) {
    rect('#351f20', -1024, -1024, 2048, 2048);
    // Offset butt joints and growth rings in the timber.
    for (let i = -9; i < 9; i++) {
      const y = i * 119;
      for (let j = -2; j < 2; j++) {
        const x = j * 847 + (i % 2 === 0 ? 282 : 667);
        const c = g.createLinearGradient(x, y, x, y + 118);
        c.addColorStop(0, '#e8aa76');
        c.addColorStop(0.04, '#b07952');
        c.addColorStop(0.67, '#996040');
        c.addColorStop(1, '#7b412c');
        rect(c, x, y, 843, 115);
        rect('rgba(55,15,25,' + rand() * 0.29 + ')', x, y, 843, 115);
        for (let k = 0; k < 40; k++) {
          const t = y + rand() * 110;
          const v = x + rand() * 654;
          g.strokeStyle = rand() < 0.36 ? '#fac18135' : '#451d1d36';
          g.lineWidth = rand() * 3 + 0.6;
          g.beginPath();
          g.moveTo(v, t);
          g.quadraticCurveTo(v + 82, t + rand() * 18 - 9, v + 156, t + 1);
          g.stroke();
        }
        for (const off of [16, 827]) for (const a of [19, 96]) bolt(x + off, y + a, 4.4);
      }
    }
    // A muted inlaid swirl and hand-brushed concentric rings.
    g.save();
    g.rotate(0.39);
    g.globalAlpha = 0.58;
    for (const ink of ['#912422', '#0b3d43']) {
      g.beginPath();
      g.arc(0, 0, 264, Math.PI, 0);
      g.arc(132, 0, 132, 0, Math.PI, true);
      g.arc(-132, 0, 132, 0, Math.PI);
      g.fillStyle = ink;
      g.fill();
      g.rotate(Math.PI);
    }
    g.restore();
    for (let i = 0; i < 48; i++)
      ring(
        286 + rand() * 40,
        rand() < 0.9 ? '#391b1790' : '#ffd58583',
        rand() * 6,
        rand() * circle,
        rand() * 2.83,
      );
    for (let i = 0; i < 8; i++) {
      g.rotate(circle / 8);
      rect('#391e2080', -52, 348, 104, 12);
      rect('#391e2080', -52, 372, 40, 10);
      rect('#391e2080', 12, 372, 40, 10);
    }
    ring(804, '#48211f9c', 6);
    ring(820, '#ffd28680', 3);
    ring(929, '#452324', 165);
    ring(937, '#112d29', 95);
    ring(876, '#cf8743', 9);
    ring(997, '#ae7140', 10);
    for (let i = 0; i < 64; i++) {
      g.rotate(circle / 64);
      g.save();
      g.translate(0, 933);
      g.rotate(Math.PI / 4);
      g.strokeStyle = '#c48c47';
      g.lineWidth = 6;
      g.strokeRect(-28, -28, 56, 56);
      rect(i % 2 ? '#ba4439' : '#52a688', -17, -17, 34, 34);
      rect('#ffce75', -7, -7, 14, 14);
      g.restore();
    }
    for (let i = 0; i < 114; i++) {
      const r = 843 - rand() ** 2 * 550,
        a = circle * rand();
      mapleLeaf(
        g,
        r * Math.cos(a),
        r * Math.sin(a),
        rand() * 15 + 9,
        rand() * circle,
        ['#cd3822bc', '#f08b31c5', '#82231fbb'][i % 3],
      );
    }
  } else {
    // Welded plates on a converted freight turntable.
    rect('#091c22', -1024, -1024, 2048, 2048);
    for (let i = -4; i < 4; i++)
      for (let j = -5; j < 5; j++) {
        const x = i * 344,
          y = j * 228;
        rect(['#22515b', '#28535b', '#254954', '#1c4651'][Math.floor(rand() * 4)], x, y, 339, 223);
        rect('#abfff640', x, y, 339, 3);
        rect('#0e2638b0', x, y + 218, 339, 6);
        for (let k = 0; k < 4; k++) bolt(x + 14 + (k % 2) * 309, y + 14 + (k >> 1) * 193, 5);
        if ((i + j) % 4 === 0) {
          rect('#0c303c', x + 47, y + 177, 245, 19);
          for (let a = 0; a < 15; a++) rect('#56777b', x + 60 + 16 * a, y + 177, 5, 19);
        }
      }
    for (let i = 0; i < 8000; i++) {
      const x = rand() * 2048 - 1024,
        y = rand() * 2048 - 1024;
      rect(i % 3 ? '#00f1c90c' : '#03162725', x, y, 3 + rand() * 68, rand() * 4.5);
    }
    const stencil = '#e3f7d9a3';
    ring(384, stencil, 9);
    ring(366, stencil, 3);
    g.save();
    g.globalAlpha = 0.55;
    g.strokeStyle = '#cee5ce';
    g.lineWidth = 27;
    g.beginPath();
    g.arc(0, -168, 51, 0, circle);
    g.moveTo(0, -116);
    g.lineTo(0, 213);
    g.moveTo(-129, -54);
    g.lineTo(129, -54);
    g.moveTo(-191, 49);
    g.bezierCurveTo(-152, 264, 152, 264, 191, 49);
    g.stroke();
    for (const k of [-1, 1]) {
      g.beginPath();
      g.moveTo(192 * k, 9);
      g.lineTo(k * 253, 101);
      g.lineTo(k * 111, 80);
      g.fillStyle = '#cee5ce';
      g.fill();
    }
    g.restore();
    for (let i = 0; i < 2; i++) {
      g.rotate(Math.PI);
      g.font = '900 71px Arial';
      g.fillStyle = stencil;
      g.fillText('P O R T   0 3', 0, 583);
      rect('#e0f5dea0', -253, 615, 506, 6);
      for (let j = 0; j < 3; j++) {
        const x = 523 + 77 * j;
        g.beginPath();
        g.moveTo(x, -121);
        g.lineTo(x - 51, 0);
        g.lineTo(x, 121);
        g.strokeStyle = '#ffa52cbb';
        g.lineWidth = 36;
        g.stroke();
      }
    }
    ring(764, '#e5fedc99', 5);
    ring(803, '#68f9cd', 14);
    ring(929, '#0b2025', 202);
    ring(865, '#ef862e', 8);
    for (let i = 0; i < 72; i++) {
      g.rotate(circle / 72);
      g.save();
      if (i % 18 < 14) {
        g.translate(0, 875);
        g.transform(1, 0, -0.52, 1, 0, 0);
        rect('#ffa72d', 0, 0, 43, 74);
      } else if (i % 18 === 15) {
        g.translate(40, 913);
        g.rotate(Math.PI);
        g.fillStyle = '#ffca74';
        g.font = '900 41px Arial';
        g.fillText('RING OUT', 0, 14);
      }
      g.restore();
      ring(989, i % 3 ? '#74ffea' : '#168476', 19, 0, 0.072);
      bolt(0, 841, 6);
    }
  }
  const light = g.createRadialGradient(102, -370, 88, 0, 0, 1024);
  light.addColorStop(0, dojo ? '#ffd59c42' : '#daa17f39');
  light.addColorStop(0.58, dojo ? '#341c3017' : '#051b2410');
  light.addColorStop(1, dojo ? '#16101f59' : '#070b1b38');
  rect(light, -1024, -1024, 2048, 2048);
  for (let i = 0; i < 24000; i++)
    rect(
      i % 2 ? '#fff5ca2e' : '#06091b45',
      rand() * 2048 - 1024,
      rand() * 2048 - 1024,
      rand() * 8 + 1,
      rand() * 3,
    );
  return map;
}
