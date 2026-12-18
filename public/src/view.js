import * as T from '../vendor/three.module.min.js';
import { FighterRig } from './rig.js';
import { runway, rooftop } from './stage.js';
import { software } from './software.js';
import { EDGE, clamp } from './combat.js';
const { sin, cos, abs, max, min, hypot, exp, random, PI } = Math;
const tone = ['#3ce6ff', '#ff614f'];
export class RingView {
  constructor(canvas, effects, sky) {
    this.canvas = canvas;
    this.fx = effects;
    this.ctx = effects.getContext('2d');
    this.sky = sky;
    this.scene = new T.Scene();
    this.cam = new T.PerspectiveCamera(32, 1, 0.05, 80);
    const context = canvas.getContext('webgl2', {
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance',
    });
    if (context) {
      this.renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
      this.renderer.setClearColor(0x000000, 0);
    }
    this.mode = context ? 'webgl' : 'canvas';
    this.floor = runway();
    this.shadows = rooftop(this.scene, this.floor);
    this.scene.add(new T.HemisphereLight(0xeef6ff, 0x8b9edc, 1.76));
    for (const [x, y, z, color, intensity] of [
      [4, 8, 6, 0xfff7ec, 2.08],
      [-2, 4, -4, 0x90dfff, 2.8],
      [-5, 1, 2, 0x8095ff, 0.6],
      [9, 5, -4, 0xff6655, 0.95],
    ]) {
      let l = new T.DirectionalLight(color, intensity);
      l.position.set(x, y, z);
      this.scene.add(l);
    }
    this.rigs = [new FighterRig(this.scene, 0), new FighterRig(this.scene, 1)];
    this.reset();
    this.resize();
  }
  reset() {
    this.hard = true;
    this.sparks = [];
    this.paths = [[], []];
    this.shake = 0;
    this.burst = 0;
    this.zoom = 0;
  }
  resize() {
    const w = (this.w = innerWidth),
      h = (this.h = innerHeight);
    const scale = this.renderer
      ? min(devicePixelRatio || 1, 1.6, Math.sqrt(2350000 / (w * h)))
      : min(1, 1440 / w);
    this.dpr = min(devicePixelRatio || 1, 1.6);
    if (this.renderer) this.renderer.setSize(Math.ceil(w * scale), Math.ceil(h * scale), false);
    else {
      this.canvas.width = Math.round(w * scale);
      this.canvas.height = Math.round(h * scale);
    }
    this.fx.width = w * this.dpr;
    this.fx.height = h * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.hard = true;
  }
  project(vec) {
    const p = vec.clone().project(this.cam);
    return [(p.x + 1) * this.w * 0.5, (1 - p.y) * this.h * 0.5];
  }
  event(name, id, detail, duel) {
    if (name === 'reset') {
      this.reset();
      return;
    }
    if (!['hit', 'slip', 'counter', 'rush', 'evade'].includes(name)) return;
    const hit = name === 'hit',
      power = hit && detail.power;
    const f = duel.fighters[hit ? 1 - id : id];
    const p = new T.Vector3(
      f.x - (hit ? detail.x * 0.16 : 0),
      f.y + (hit ? 1.48 : 0.92),
      f.z - (hit ? detail.z * 0.16 : 0),
    );
    const xy = this.project(p);
    const color = hit ? '#ffbc29' : tone[id];
    const amp = hit ? (power ? 1.36 : 1) : 0.62;
    if (hit) {
      this.shake = power ? 0.072 : 0.037;
      this.zoom = power ? 0.46 : 0.17;
      this.burst = power ? 0.17 : 0.059;
    }
    if (name === 'counter') this.burst = 0.11;
    for (let i = 0; i < (hit ? 34 : 17); i++) {
      const a = random() * 2 * PI,
        k = (random() * 17 + 2) * amp * (this.h / 800);
      this.sparks.push({
        x: xy[0],
        y: xy[1],
        vx: cos(a) * k,
        vy: sin(a) * k * 0.87,
        age: 0,
        ttl: 8 + random() * 14,
        width: random() * 3.4 + 0.7,
        color: i % 3 ? color : '#fffde2',
      });
    }
    if (name !== 'slip') this.sparks.push({ x: xy[0], y: xy[1], ring: true, color, ttl: 14, age: 0, amp });
  }
  draw(duel, dt) {
    const [a, b] = duel.fighters;
    const x = (a.x + b.x) * 0.5,
      z = (a.z + b.z) * 0.5,
      dx = abs(a.x - b.x),
      dz = abs(a.z - b.z);
    const w = this.w,
      h = this.h,
      ratio = this.cam.aspect;
    const depth = clamp(dz / (dx + 1.7), 0, 1);
    // Raise the camera for north/south fights to keep both players visible.
    const angle = 0.246 + depth * 0.55 + 0.13 * clamp((1.2 - dx) / 0.95, 0, 1);
    const reach =
      max(7.86, (dx + 2.89) / (0.48 * ratio) + 0.51 * dz, (2.96 + dz * sin(angle)) / 0.447 + dz * 0.46) -
      this.zoom;
    const k = this.hard ? 1 : 1 - exp(-dt * 8.1);
    const horizon = 0.924 + (ratio < 0.85 ? -0.18 : 0);
    const target = new T.Vector3(x, horizon, z);
    const pos = new T.Vector3(x, horizon + sin(angle) * reach, z + cos(angle) * reach);
    if (this.hard) {
      this.look = target;
      this.pos = pos;
    } else {
      this.look.lerp(target, k);
      this.pos.lerp(pos, k);
    }
    this.hard = false;
    const rumble = this.shake * (random() - 0.5) * 2;
    this.cam.position.copy(this.pos);
    this.cam.position.y += rumble;
    this.cam.position.x += rumble;
    this.cam.lookAt(this.look.x + rumble, this.look.y, this.look.z);
    this.cam.updateMatrixWorld(true);
    this.sky.style.transform = 'translate3d(' + -this.look.x * 0.6 + '%, ' + -depth * 4 + '%,0)';
    this.rigs.forEach((rig, i) => {
      const f = duel.fighters[i];
      rig.pose(f, duel.ticks);
      const shade = this.shadows[i];
      shade.visible = !f.outside;
      shade.position.set(f.x, 0.013, f.z);
      shade.material.opacity = clamp(1 - f.y * 0.4, 0.15, 1);
    });
    if (this.renderer) this.renderer.render(this.scene, this.cam);
    else software(this.canvas, this.floor, this.rigs, this.cam, duel);
    const g = this.ctx;
    g.clearRect(0, 0, w, h);
    if (this.burst > 0.015) {
      g.fillStyle = 'rgba(255,234,175,' + this.burst + ')';
      g.fillRect(0, 0, w, h);
    }
    this.rigs.forEach((rig, i) => {
      const f = duel.fighters[i],
        path = this.paths[i];
      const [px, py] = this.project(rig.headPoint);
      if (!f.outside && f.state !== 'lose' && py > h * 0.135) {
        g.save();
        g.translate(px, py);
        g.scale(clamp(h / 780, 0.65, 1.25), clamp(h / 780, 0.65, 1.25));
        g.fillStyle = '#080f20';
        g.strokeStyle = tone[i];
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(-21, -16);
        g.lineTo(21, -16);
        g.lineTo(19, 4);
        g.lineTo(5, 4);
        g.lineTo(0, 11);
        g.lineTo(-5, 4);
        g.lineTo(-21, 4);
        g.closePath();
        g.fill();
        g.stroke();
        g.fillStyle = '#fff';
        g.textAlign = 'center';
        g.font = 'bold 13px Arial';
        g.fillText(i ? 'CPU' : '1P', 0, -1);
        g.restore();
      }
      const move = f.move;
      if (move && f.frame >= move.wind * 0.37 && f.frame <= move.wind + 3) {
        if (!duel.freeze) path.unshift(this.project(rig.trailPoint));
        path.splice(7);
      } else if (!duel.freeze) path.pop();
      if (path.length > 1) {
        g.save();
        g.lineCap = 'round';
        g.globalCompositeOperation = 'lighter';
        for (let j = 1; j < path.length; j++) {
          g.beginPath();
          g.moveTo(...path[j - 1]);
          g.lineTo(...path[j]);
          const weight = 1 - j / (path.length + 0.5);
          g.strokeStyle = tone[i];
          g.globalAlpha = 0.58 * weight;
          g.lineWidth = ((move?.power ? 34 : 19) * weight * h) / 800;
          g.stroke();
          g.strokeStyle = '#fff';
          g.lineWidth *= 0.33;
          g.stroke();
        }
        g.restore();
      }
    });
    const step = min(dt * 60, 2.5);
    g.save();
    g.globalCompositeOperation = 'lighter';
    for (const sp of this.sparks) {
      const t = sp.age / sp.ttl;
      g.globalAlpha = Math.max(0, 1 - t);
      g.fillStyle = sp.color;
      g.strokeStyle = sp.color;
      if (sp.ring) {
        const radius = (0.19 + Math.sqrt(t)) * sp.amp * h * 0.13;
        g.beginPath();
        g.arc(sp.x, sp.y, radius, 0, 2 * PI);
        g.lineWidth = 9 * (1 - t);
        g.stroke();
        if (t < 0.4) {
          g.fillStyle = '#fffabc';
          g.beginPath();
          for (let i = 0; i < 18; i++) {
            const a = (i * PI) / 9,
              r = i % 2 ? radius * 0.21 : radius;
            g.lineTo(sp.x + cos(a) * r, sp.y + sin(a) * r);
          }
          g.closePath();
          g.fill();
        }
      } else {
        g.beginPath();
        g.moveTo(sp.x, sp.y);
        g.lineTo(sp.x + sp.vx * 1.88, sp.y + sp.vy * 1.88);
        g.lineWidth = sp.width * (1 - t);
        g.stroke();
        sp.x += sp.vx * step;
        sp.y += sp.vy * step;
        sp.vy += 0.347 * step;
        sp.vx *= powDecay(0.94, step);
      }
      sp.age += step;
    }
    g.restore();
    this.sparks = this.sparks.filter((s) => s.age < s.ttl);
    this.shake *= powDecay(0.81, step);
    this.zoom *= powDecay(0.858, step);
    this.burst *= powDecay(0.77, step);
    this.radar(duel);
  }
  radar(duel) {
    if (this.w < 680 || this.h < 486) return;
    const g = this.ctx,
      r = clamp(this.h * 0.052, 28, 61);
    g.save();
    g.translate(this.w - r - 28, this.h - r - 20);
    g.beginPath();
    g.arc(0, 0, r, 0, 2 * PI);
    g.fillStyle = '#060b1edb';
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = '#8996af';
    g.stroke();
    g.beginPath();
    g.arc(0, 0, r * 0.84, 0, 2 * PI);
    g.strokeStyle = '#f9cf46ae';
    g.setLineDash([4, 4]);
    g.stroke();
    g.setLineDash([]);
    for (const f of duel.fighters) {
      g.beginPath();
      g.arc((f.x * r) / EDGE, (f.z * r) / EDGE, 5, 0, 2 * PI);
      g.fillStyle = tone[f.id];
      g.fill();
      g.lineWidth = 1;
      g.strokeStyle = '#fff';
      g.stroke();
    }
    g.restore();
  }
}
function powDecay(x, step) {
  return Math.pow(x, step);
}
