import * as T from '../vendor/three.module.min.js';
import { addInk } from './toon.js';
import { Motion } from './motion.js';
import { IllustrationPreview } from './illustration.js';
import { FighterRig } from './rig.js';
import { runway, platform } from './stage.js';
import { software } from './software.js';
import { scenery } from './scenery.js';
import { clamp } from './combat.js';
const { sin, cos, abs, max, min, hypot, exp, random, PI } = Math;
const tone = ['#3ce6ff', '#ff614f'];
export class RingView {
  constructor(canvas, effects, sky) {
    this.canvas = canvas;
    this.fx = effects;
    this.ctx = effects.getContext('2d');
    this.sky = sky;
    this.decor = document.createElement('canvas');
    this.decor.setAttribute('aria-hidden', 'true');
    this.canvas.before(this.decor);
    this.back = this.decor.getContext('2d');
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
    this.illustration = new IllustrationPreview(this.scene,
      new URLSearchParams(location.search).get('illustration') === '1', Boolean(context));
    this.shadows = [];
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
    this.rigs = [];
    this.motion = new Motion();
    this.phase = 0;
    this.lowMotion = matchMedia('(prefers-reduced-motion: reduce)');
    this.reset();
    this.resize();
  }
  setVenue(venue) {
    if (this.venue === venue) return;
    if (this.ground) {
      this.scene.remove(this.ground);
      const disposables = new Set();
      this.ground.traverse((o) => {
        if (!o.isMesh) return;
        disposables.add(o.geometry);
        disposables.add(o.material);
        if (o.material.map) disposables.add(o.material.map);
      });
      for (const item of disposables) item.dispose();
    }
    this.venue = venue;
    this.decor.hidden = venue.id === 'seoul';
    this.sky.style.backgroundImage = 'url("assets/' + venue.image + '")';
    this.sky.dataset.stage = venue.id;
    this.canvas.setAttribute('aria-label', venue.name + ' 격투 경기장');
    this.ground = new T.Group();
    this.scene.add(this.ground);
    this.floor = runway(venue);
    this.shadows = platform(this.ground, this.floor, venue);
    this.hard = true;
  }
  setPair(pair) {
    this.rigs.forEach((rig, i) => {
      if (pair[i] === rig.style && rig.alt === (i === 1 && pair[0] === pair[1])) return;
      this.scene.remove(rig.group);
      const materials = new Set(),
        geometries = new Set();
      rig.group.traverse((obj) => {
        if (obj.isMesh) {
          geometries.add(obj.geometry);
          materials.add(obj.material);
        }
      });
      materials.forEach((m) => m.dispose());
      geometries.forEach((g) => g.dispose());
      this.rigs[i] = null;
    });
    this.shadows.forEach((s) => (s.visible = false));
    this.rigs = pair.map((style, i) => {
      if (this.rigs[i]) return this.rigs[i];
      const alt = i === 1 && pair[0] === style;
      const rig = new FighterRig(this.scene, i, style, alt);
      if (this.renderer) addInk(rig.group);
      rig.alt = alt;
      return rig;
    });
    this.reset();
  }
  reset() {
    this.motion.reset();
    this.rigs.forEach((r) => r.reset());
    this.hard = true;
    this.sparks = [];
    this.paths = this.rigs.map(() => []);
    this.stamps = [];
    this.rays = null;
    this.shake = 0;
    this.burst = 0;
    this.zoom = 0;
    this.impact = 0;
  }
  resize() {
    const w = (this.w = innerWidth),
      h = (this.h = innerHeight);
    const scale = this.renderer
      ? min(devicePixelRatio || 1, 1.6, Math.sqrt(2350000 / (w * h)))
      : min(1.5, Math.sqrt(1120000 / (w * h)));
    this.dpr = min(devicePixelRatio || 1, 1.6);
    if (this.renderer) this.renderer.setSize(Math.ceil(w * scale), Math.ceil(h * scale), false);
    else {
      this.canvas.width = Math.round(w * scale);
      this.canvas.height = Math.round(h * scale);
    }
    this.fx.width = w * this.dpr;
    this.fx.height = h * this.dpr;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const scaleBack = min(1, Math.sqrt(1150000 / (w * h)));
    this.decor.width = Math.round(w * scaleBack);
    this.decor.height = Math.round(h * scaleBack);
    this.back.setTransform(scaleBack, 0, 0, scaleBack, 0, 0);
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
    if (name === 'dash') {
      if (this.lowMotion.matches) return;
      const f = duel.fighters[id];
      const [x, y] = this.project(new T.Vector3(f.x, 0.09, f.z));
      const [u, v] = this.project(new T.Vector3(f.x - detail.x, 0.09, f.z - detail.z));
      for (let i = 0; i < 10; i++)
        this.sparks.push({
          x,
          y: y - random() * this.h * 0.07,
          vx: (u - x) * 0.085 + random() * 2 - 1,
          vy: (v - y) * 0.08 - random() * 3,
          age: 0,
          ttl: 7 + random() * 6,
          width: 1 + random() * 2,
          color: tone[f.team],
        });
      return;
    }
    if (!['hit', 'slip', 'counter', 'rush', 'evade', 'perfect', 'block', 'crack', 'wall'].includes(name)) return;
    const wall = name === 'wall';
    const hit = name === 'hit',
      power = wall || (hit && detail.power);
    const f = duel.fighters[hit ? detail.victim : id];
    const p = new T.Vector3(
      f.x - (hit ? detail.x * 0.16 : 0),
      f.y + (hit ? (detail.kind === 'grip' ? 0.24 : 1.48) : 0.92),
      f.z - (hit ? detail.z * 0.16 : 0),
    );
    const xy = this.project(p);
    const color = wall ? '#ffe1a2' : hit ? (detail.air ? '#a5edff' : '#ffbc29') : tone[id % 2];
    const amp = (hit ? (power ? 1.2 : 0.85) : 0.53) * (duel.size > 1 ? 0.62 : 1);
    const highlight = duel.size === 1 || duel.active === id || detail?.victim === duel.active;
    const word = wall
      ? 'WALL!'
      : hit && detail.launch
        ? 'UP!'
        : hit && detail.air && power
          ? 'CRASH!'
          : name === 'perfect'
            ? 'JUST!'
            : name === 'crack'
              ? 'BREAK!'
              : name === 'block'
                ? 'BLOCK!'
                : power
                  ? detail.kind === 'grip'
                    ? 'SLAM!'
                    : 'BAM!'
                  : '';
    if (word && highlight) this.stamps.push({ word, x: xy[0], y: xy[1], life: 1, color });
    if ((hit || wall) && highlight && !this.lowMotion.matches) {
      if (power) this.rays = { x: xy[0], y: xy[1], life: 1 };
      this.shake = power ? 0.065 : 0.033;
      this.zoom = power ? 0.46 : 0.17;
      this.burst = power ? 0.105 : 0.036;
      if (duel.size === 1 && detail.finisher) this.impact = 1;
    }
    if (name === 'counter' && !this.lowMotion.matches) this.burst = 0.11;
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
  draw(duel, dt, alpha = 1) {
    this.setVenue(duel.venue);
    if (!this.rigs.length) this.setPair(duel.pair);
    const fighters = this.motion.at(duel, alpha);
    const live = fighters.filter((f) => !f.ko || f.frame < 16);
    const tracked = live.length >= 2 ? live : fighters.filter((f) => !f.ko || f.frame < 128);
    const subjects = tracked.length ? tracked : fighters;
    const xs = subjects.map((f) => f.x),
      zs = subjects.map((f) => f.z);
    const x = (min(...xs) + max(...xs)) * 0.5,
      z = (min(...zs) + max(...zs)) * 0.5,
      dx = max(...xs) - min(...xs),
      dz = max(...zs) - min(...zs);
    const multi = duel.size > 1;
    const w = this.w,
      h = this.h,
      ratio = this.cam.aspect;
    const depth = clamp(dz / (dx + 1.7), 0, 1);
    // Raise the camera for north/south fights to keep both players visible.
    const angle = multi ? 0.48 + depth * 0.31 : 0.246 + depth * 0.55 + 0.13 * clamp((1.2 - dx) / 0.95, 0, 1);
    const aerial = multi ? 0 : clamp(max(...subjects.map((f) => f.y)), 0, 1);
    const impact = this.lowMotion.matches ? 0 : this.impact;
    const reach =
      max(
        multi ? 9.6 : 7.48 + 0.74 * aerial,
        (dx + (ratio < 0.9 ? 1.97 + 0.76 * aerial : 2.64)) / (0.48 * ratio) + 0.51 * dz,
        (2.96 + dz * sin(angle)) / (multi ? 0.4 : 0.447) + dz * 0.46,
      ) -
      this.zoom -
      (ratio > 1.1 ? 0.62 * impact : 0);
    const k = this.hard ? 1 : 1 - exp(-dt * (8.1 + 8 * aerial));
    const horizon = 0.935 + (duel.grapple ? 0.23 : 0) + (ratio < 0.85 ? -0.24 : 0) + aerial * 0.42;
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
    this.phase += dt;
    const rumble = this.shake * sin(this.phase * 108) * 0.61;
    this.cam.position.copy(this.pos);
    this.cam.position.y += rumble;
    this.cam.position.x += rumble;
    this.cam.lookAt(this.look.x + rumble, this.look.y, this.look.z);
    this.cam.updateMatrixWorld(true);
    scenery(this);
    this.sky.style.transform = 'translate3d(' + -this.look.x * 0.6 + '%, ' + -depth * 4 + '%,0)';
    this.rigs.forEach((rig, i) => {
      const f = fighters[i];
      rig.group.visible = f.y > -0.72 && !(multi && f.ko && f.frame > 36);
      if (rig.group.visible) rig.pose(f, this.motion.time);
      const shade = this.shadows[i];
      shade.visible = rig.group.visible && !f.outside;
      shade.position.set(f.x, 0.013, f.z);
      shade.material.opacity = clamp(1 - f.y * 0.4, 0.15, 1);
    });
    if (this.renderer) this.illustration.draw(duel, fighters, this.rigs, this.motion.time, () => this.renderer.render(this.scene, this.cam));
    else this.illustration.draw(duel, fighters, this.rigs, this.motion.time,
      () => software(this.canvas, this.floor, this.rigs, this.cam, fighters, duel.edge), this.canvas, this.cam);
    const g = this.ctx;
    g.clearRect(0, 0, w, h);
    if (impact > 0.015) {
      const shade = g.createRadialGradient(
        w * 0.5,
        h * 0.48,
        h * 0.25,
        w * 0.5,
        h * 0.48,
        Math.max(w * 0.57, h * 0.62),
      );
      shade.addColorStop(0, '#10091900');
      shade.addColorStop(1, 'rgba(14,5,26,' + impact * 0.74 + ')');
      g.fillStyle = shade;
      g.fillRect(0, 0, w, h);
      this.impact = max(0, impact - dt * 2.43);
    }
    if (this.burst > 0.015) {
      g.fillStyle = 'rgba(255,234,175,' + this.burst + ')';
      g.fillRect(0, 0, w, h);
    }
    this.rigs.forEach((rig, i) => {
      const f = fighters[i],
        path = this.paths[i];
      if (!rig.group.visible) return;
      const controlled = i === duel.active;
      const teamColor = tone[f.team];
      const [px, py] = this.project(rig.headPoint);
      const [cx, cy] = this.project(new T.Vector3(f.x, 1.34 + f.y, f.z));
      const [gx, gy] = this.project(new T.Vector3(f.x, 0.03, f.z));
      const size = clamp(h / (this.pos.distanceTo(new T.Vector3(f.x, 0.85, f.z)) * 0.66), 32, 395);
      if (multi && !f.ko) {
        g.save();
        g.strokeStyle = controlled ? '#ffe247' : teamColor;
        g.globalAlpha = controlled ? 1 : 0.73;
        g.lineWidth = controlled ? 3 : 1.65;
        g.beginPath();
        g.ellipse(gx, gy, size * 0.67, size * 0.67 * sin(angle), 0, 0, 2 * PI);
        g.stroke();
        g.restore();
      }
      if (f.state === 'guard' || f.guardFlash > 4) {
        const radius = size * 0.59;
        g.save();
        g.translate(cx, cy);
        g.strokeStyle = f.guardFlash ? '#fff' : teamColor;
        g.fillStyle = f.guardFlash ? '#68e6ff60' : '#5cbdff31';
        g.lineWidth = f.guardFlash ? 4 : 2;
        g.beginPath();
        for (let j = 0; j <= 8; j++) g.lineTo(radius * cos((PI * j) / 4), radius * 1.35 * sin((PI * j) / 4));
        g.fill();
        g.stroke();
        g.fillStyle = '#020514';
        g.fillRect(-22, -radius * 1.36, 44, 6);
        g.fillStyle = f.guard < 35 ? '#ff7a34' : teamColor;
        g.fillRect(-21, 1 - radius * 1.36, 0.42 * f.guard, 4);
        g.restore();
      }
      if (!f.outside && !f.grounded && f.state !== 'lose' && f.state !== 'thrown' && py > h * 0.135) {
        g.save();
        g.translate(px, py);
        const scale = clamp(size / 157, 0.69, 1.18) * (controlled ? 1.1 : 1);
        g.scale(scale, scale);
        g.fillStyle = controlled ? '#ffde2e' : '#080f20';
        g.strokeStyle = tone[i % 2];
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
        g.fillStyle = controlled ? '#060d18' : '#fff';
        g.textAlign = 'center';
        g.font = 'bold 13px Arial';
        g.fillText(controlled ? '1P' : multi ? (f.team ? 'R' : 'B') + (1 + (i >> 1)) : 'CPU', 0, -1);
        if (multi) {
          g.fillStyle = '#090e1f';
          g.fillRect(-21, -23, 42, 6);
          g.fillStyle = teamColor;
          g.fillRect(-20, -22, f.hp * 0.4, 4);
        }
        g.restore();
      }
      const move = f.move;
      if (!this.lowMotion.matches && move && f.frame >= move.wind * 0.37 && f.frame <= move.wind + 3) {
        if (!duel.freeze && path.last !== duel.ticks) {
          path.unshift(this.project(rig.trailPoint));
          path.last = duel.ticks;
        }
        path.splice(7);
      } else if (!duel.freeze && path.last !== duel.ticks) {
        path.pop();
        path.last = duel.ticks;
      }
      if (path.length > 1) {
        g.save();
        g.lineCap = 'round';
        g.globalCompositeOperation = 'lighter';
        for (let j = 1; j < path.length; j++) {
          g.beginPath();
          g.moveTo(...path[j - 1]);
          g.lineTo(...path[j]);
          const weight = 1 - j / (path.length + 0.5);
          g.strokeStyle = tone[i % 2];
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
    if (this.rays) {
      const rays = this.rays;
      g.save();
      g.translate(rays.x, rays.y);
      g.globalAlpha = rays.life * 0.54;
      g.fillStyle = '#fff5c2';
      for (let n = 0; n < 23; n++) {
        const length = h * (0.26 + 0.091 * sin(n * 14)) * (1.09 - rays.life * 0.36);
        g.rotate((2 * PI) / 23);
        g.beginPath();
        g.moveTo(length * 0.48, 0);
        g.lineTo(length, 2.6);
        g.lineTo(length * 1.39, -0.4);
        g.fill();
      }
      g.restore();
      if ((rays.life -= step / 13) <= 0) this.rays = null;
    }
    for (const stamp of this.stamps) {
      g.save();
      const life = stamp.life;
      g.translate(clamp(stamp.x + 21, 71, w - 71), max(h * 0.22, stamp.y - h * (0.125 + (1 - life) * 0.083)));
      g.globalAlpha = min(1, life * 2);
      g.rotate(-0.19);
      g.font = 'italic 800 ' + clamp(h * (multi ? 0.055 : 0.077), 27, 86) + 'px Score';
      g.textAlign = 'center';
      g.strokeStyle = '#0c0921';
      g.lineWidth = 7;
      g.lineJoin = 'round';
      g.strokeText(stamp.word, 0, 0);
      g.fillStyle = stamp.color;
      g.fillText(stamp.word, 0, 0);
      g.restore();
      stamp.life -= step / 23;
    }
    this.stamps = this.stamps.filter((s) => s.life > 0);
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
    g.strokeStyle = duel.venue.color;
    if (!duel.venue.wall) g.setLineDash([4, 4]);
    g.stroke();
    g.setLineDash([]);
    for (const f of duel.fighters) {
      if (f.ko) continue;
      g.beginPath();
      g.arc((f.x * r) / duel.edge, (f.z * r) / duel.edge, 5, 0, 2 * PI);
      g.fillStyle = f.id === duel.active ? '#ffde32' : tone[f.team];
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
