// Experimental illustrated character renderer. It only changes presentation:
// the original 60 Hz combat simulation, rig trails and collisions stay intact.
import * as T from '../vendor/three.module.min.js';

export const ILLUSTRATION_ATLAS = 'assets/fighters/seoyun-illustrated.webp';
const kicks = new Set(['kick', 'axe', 'rise', 'round', 'front', 'spin', 'side', 'teep']);
export const FRAMES = {
  idle: { col: 0, row: 0, pivot: .515, ground: .025 },
  punch: { col: 1, row: 0, pivot: .46, ground: .016 },
  kick: { col: 0, row: 1, pivot: .414, ground: .016 },
  guard: { col: 1, row: 1, pivot: .45, ground: .02 },
};
export function illustrationFrame(f) {
  if (f.state === 'guard') return 'guard';
  if (f.state === 'attack' && f.move && f.frame >= f.move.wind * .62 && f.frame <= f.move.wind + 5)
    return kicks.has(f.move.kind) ? 'kick' : 'punch';
  return 'idle';
}
export function canIllustrate(f, rig, duel) {
  // The concept has four drawings, so throws, falls, air hits and
  // mirror costumes still use their complete 3D animation.
  return duel.size === 1 && f.style === 'seoyun' && !rig.alt && !f.grounded &&
    !f.outside && !f.ko && ['free', 'attack', 'guard', 'dash', 'recover', 'slip'].includes(f.state);
}
export function atlasFrame(name, right) {
  const { col, row, pivot, ground } = FRAMES[name];
  const sx = .5 - 1/1536, sy = .5 - 1/1024;
  return {
    repeat: [right ? sx : -sx, sy],
    offset: [col*.5 + (right ? .5/1536 : .5-.5/1536), (1-row)*.5+.5/1024],
    center: [right ? pivot : 1-pivot, ground],
  };
}
export class IllustrationPreview {
  constructor(scene, enabled, webgl = true) {
    this.enabled = enabled;
    this.ready = false;
    this.right = true;
    if (!enabled) return;
    this.webgl = webgl;
    this.material = new T.SpriteMaterial({ transparent: true, alphaTest: .035, depthWrite: false });
    this.sprite = new T.Sprite(this.material);
    this.sprite.visible = false;
    if (webgl) scene.add(this.sprite);
    new T.TextureLoader().load(ILLUSTRATION_ATLAS, (texture) => {
      texture.colorSpace = T.SRGBColorSpace;
      texture.minFilter = T.LinearFilter;
      texture.generateMipmaps = false;
      this.image = texture.image;
      this.material.map = texture;
      this.material.needsUpdate = true;
      this.ready = true;
    }, undefined, () => { this.ready = false; });
  }
  draw(duel, fighters, rigs, time, render, canvas, camera) {
    if (!this.ready) return render();
    const index = fighters.findIndex((f,i) => rigs[i].group.visible && canIllustrate(f,rigs[i],duel));
    this.sprite.visible = index >= 0;
    if (index < 0) return render();
    const f = fighters[index], rig = rigs[index];
    const name = illustrationFrame(f), side = Math.sin(f.facing);
    if (Math.abs(side) > .16) this.right = side > 0;
    const { repeat, offset, center } = atlasFrame(name, this.right);
    const texture = this.material.map;
    texture.repeat.set(...repeat);
    texture.offset.set(...offset);
    this.sprite.center.set(...center);
    const breath = name === 'idle' ? Math.sin(time*.14)*.016 : 0;
    const lean = f.state === 'slip' ? Math.sin(Math.PI*f.frame/(f.duration||1))*.13 : 0;
    this.sprite.position.set(f.x, f.y+.015, f.z);
    this.sprite.scale.set(3.18*(1+lean*.1), 2.12*(1+breath-lean), 1);
    this.material.rotation = (this.right?1:-1)*lean*.25;
    this.material.color.setHex(f.flash > 3 ? 0xffb6a0 : 0xffffff);
    // Hide the original mesh only for drawing, not for effects or labels.
    rig.group.visible = false;
    try {
      render();
      if (!this.webgl && canvas && camera) this.drawCanvas(canvas, camera, f, name, breath, lean);
    } finally { rig.group.visible = true; }
  }
  drawCanvas(canvas, camera, f, name, breath, lean) {
    const { col, row, pivot, ground } = FRAMES[name];
    const base = new T.Vector3(f.x, f.y + .015, f.z).project(camera);
    const head = new T.Vector3(f.x, f.y + 2.135, f.z).project(camera);
    const h = Math.abs(head.y - base.y) * canvas.height * .5 * (1 + breath - lean);
    if (!Number.isFinite(h) || h < 1 || h > canvas.height * 3) return;
    const w = h * 1.5 * (1 + lean * .1);
    const x = (base.x + 1) * canvas.width * .5;
    const y = (1 - base.y) * canvas.height * .5;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(this.right ? 1 : -1, 1);
    ctx.rotate(lean * .25);
    // Draw only the selected atlas cell; leave the original simulation,
    // shadow, arena, HUD and attack effects untouched.
    ctx.drawImage(this.image, col * 768, row * 512, 768, 512,
      -pivot * w, -(1-ground)*h, w, h);
    ctx.restore();

  }
}
