// Two-fighter illustrated experiment. Combat still runs at 60 Hz; all poses,
// including hits, throws and knockdowns, remain illustrated in this mode.
import * as T from '../vendor/three.module.min.js';

export const ILLUSTRATION_ATLASES = {
  seoyun: 'assets/fighters/seoyun-motion.webp',
  kangho: 'assets/fighters/kangho-motion.webp',
};
const WIDTH = 640, HEIGHT = 512, COLS = 4, ROWS = 3, GROUND = 12 / HEIGHT;
const kicks = new Set(['kick', 'axe', 'rise', 'round', 'front', 'spin', 'side', 'teep']);
export const FRAMES = {
  idle: 0, stepA: 1, stepB: 2, guard: 3, hit: 4, down: 5,
  handPrep: 6, handContact: 7, handRecover: 8,
  heavyPrep: 9, heavyContact: 10, heavyRecover: 11,
};
const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const phase = (f) => clamp((f.frame || 0) / (Number.isFinite(f.duration) && f.duration > 0 ? f.duration : 1));

export function illustrationFrame(f) {
  if (f.grounded) return phase(f) > .85 && !f.ko ? 'guard' : 'down';
  if (f.ko || f.state === 'lose') return 'down';
  switch (f.state) {
    case 'guard': case 'slip': return 'guard';
    case 'hit': case 'thrown': return 'hit';
    case 'throw': return phase(f) < .3 ? 'heavyPrep' : phase(f) < .73 ? 'heavyContact' : 'heavyRecover';
    case 'attack': {
      const m = f.move;
      if (!m) return 'guard';
      const heavy = kicks.has(m.kind) || m.throwTicks;
      // The striking drawing coincides with the active hit window, not the
      // start of the command. Both the wind-up and return have their own pose.
      const prefix = heavy ? 'heavy' : 'hand';
      if (m.throwTicks) return 'heavyPrep'; // a successful grip enters the shared throw timeline
      const tick = f.frame || 0;
      if (tick < m.wind - 1) return prefix + 'Prep';
      if (tick <= m.wind + 3) return prefix + 'Contact';
      return tick < Math.max(m.wind + 6, (m.total || f.duration) - 3) ? prefix + 'Recover' : 'guard';
    }
    case 'recover': return 'guard';
    case 'dash': case 'free':
      if (f.state === 'dash' || f.speed > .08) {
        const step = Math.cos(f.stride || 0);
        return step > .42 ? 'stepA' : step < -.42 ? 'stepB' : 'idle';
      }
      return 'idle';
    default: return 'idle';
  }
}

// Never enable a single illustrated actor while its opponent is a mesh.
export function canIllustrateMatch(fighters, rigs, duel) {
  return duel.size === 1 && fighters.length === 2 && rigs.length === 2 &&
    new Set(fighters.map(f => f.style)).size === 2 &&
    fighters.every((f,i) => Object.hasOwn(ILLUSTRATION_ATLASES, f.style) && !rigs[i].alt);
}
export function atlasFrame(name, right) {
  const index = FRAMES[name], col = index % COLS, row = Math.floor(index / COLS);
  const sx = (WIDTH-1)/(WIDTH*COLS), sy = (HEIGHT-1)/(HEIGHT*ROWS);
  return {
    col, row,
    repeat: [right ? sx : -sx, sy],
    offset: [col/COLS + (right ? .5/(WIDTH*COLS) : 1/COLS-.5/(WIDTH*COLS)),
      (ROWS-1-row)/ROWS + .5/(HEIGHT*ROWS)],
    center: [.5, GROUND],
  };
}
export function illustrationTransform(f, name, time) {
  const p = phase(f), active = Math.sin(Math.PI*p);
  const baseHeight = f.style === 'kangho' ? 2.23 : 2.13;
  let stretch = 0, lean = 0;
  if (f.state === 'slip') { stretch = -.065*active; lean = -.10*active; }
  else if (f.state === 'dash' || (f.state === 'free' && f.speed > .08)) {
    stretch = .012*Math.sin(2*(f.stride||0)); lean = .035;
  } else if (f.state === 'attack') {
    stretch = .018*active;
    lean = .04*active;
  } else if (f.state === 'thrown') {
    lean = clamp((f.pitch || 0)*.45, -.8, 1.15);
  } else if (f.state === 'hit' && !f.grounded) {
    lean = -.11*active;
  } else if (name === 'idle' || name === 'guard') {
    stretch = .009*Math.sin(time*.13);
  }
  return { height: baseHeight*(1+stretch), width: baseHeight*WIDTH/HEIGHT*(1-.4*stretch), lean };
}

export class IllustrationPreview {
  constructor(scene, enabled, webgl = true) {
    this.enabled = enabled;
    this.ready = false;
    this.webgl = webgl;
    this.actors = {};
    if (!enabled) { this.loading = Promise.resolve(false); return; }
    const load = (style, path) => new Promise(resolve => {
      const material = new T.SpriteMaterial({ transparent: true, alphaTest: .035, depthWrite: false, toneMapped: false });
      const sprite = new T.Sprite(material);
      sprite.visible = false;
      if (webgl) scene.add(sprite);
      const actor = this.actors[style] = { material, sprite, right: true };
      new T.TextureLoader().load(path, texture => {
        texture.colorSpace = T.SRGBColorSpace;
        texture.minFilter = T.LinearFilter;
        texture.generateMipmaps = false;
        actor.image = texture.image;
        material.map = texture;
        material.needsUpdate = true;
        resolve(true);
      }, undefined, () => resolve(false));
    });
    this.loading = Promise.all(Object.entries(ILLUSTRATION_ATLASES).map(([style,path]) => load(style,path)))
      .then(results => (this.ready = results.every(Boolean)));
  }

  draw(duel, fighters, rigs, time, render, canvas, camera) {
    for (const actor of Object.values(this.actors)) actor.sprite.visible = false;
    if (!this.ready || !canIllustrateMatch(fighters, rigs, duel)) return render();
    const visible = rigs.map(rig => rig.group.visible);
    const paint = [];
    for (const [i, f] of fighters.entries()) {
      const actor = this.actors[f.style];
      if (!visible[i]) continue;
      const side = Math.sin(f.facing);
      if (Math.abs(side) > .16) actor.right = side > 0;
      const name = illustrationFrame(f);
      const transform = illustrationTransform(f, name, time);
      const { repeat, offset, center } = atlasFrame(name, actor.right);
      const { material, sprite } = actor;
      material.map.repeat.set(...repeat);
      material.map.offset.set(...offset);
      sprite.center.set(...center);
      sprite.position.set(f.x, f.y+.015, f.z);
      sprite.scale.set(transform.width, transform.height, 1);
      material.rotation = (actor.right ? 1 : -1)*transform.lean;
      material.color.setHex(f.flash > 3 ? 0xffc5bc : 0xffffff);
      sprite.visible = true;
      paint.push({ f, actor, name, transform });
    }
    // The rig only supplies hit geometry, trails and markers; both meshes are
    // hidden during the render pass, even when airborne or knocked out.
    for (const rig of rigs) rig.group.visible = false;
    try {
      render();
      if (!this.webgl && canvas && camera) {
        const depth = ({f}) => new T.Vector3(f.x,f.y,f.z).applyMatrix4(camera.matrixWorldInverse).z;
        paint.sort((a,b) => depth(a) - depth(b));
        for (const {f,actor,name,transform} of paint) this.drawCanvas(canvas,camera,f,actor,name,transform);
      }
    } finally {
      rigs.forEach((rig,i) => { rig.group.visible = visible[i]; });
    }
  }

  drawCanvas(canvas, camera, f, actor, name, transform) {
    const {col,row} = atlasFrame(name,actor.right);
    const base = new T.Vector3(f.x,f.y+.015,f.z).project(camera);
    const head = new T.Vector3(f.x,f.y+.015+transform.height,f.z).project(camera);
    const h = Math.abs(head.y-base.y)*canvas.height*.5;
    if (!Number.isFinite(h) || h < 1 || h > canvas.height*3) return;
    const w = h*transform.width/transform.height;
    const x = (base.x+1)*canvas.width*.5, y = (1-base.y)*canvas.height*.5;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(actor.right ? 1 : -1,1);
    ctx.rotate(-transform.lean);
    ctx.drawImage(actor.image,col*WIDTH,row*HEIGHT,WIDTH,HEIGHT,-w*.5,-h*(1-GROUND),w,h);
    ctx.restore();
  }
}
