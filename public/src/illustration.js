// The live renderer contains only hand-drawn whole-body cel art. No meshes,
// body-part puppets or 3D character fallback are created.
import * as T from '../vendor/three.module.min.js';
import { activePair } from './roster.js';

export const ILLUSTRATION_ATLASES = {
  seoyun: 'assets/fighters/seoyun-motion.webp',
  kangho: 'assets/fighters/kangho-motion.webp',
};
export const FRONT_CEL_ATLAS = 'assets/fighters/seoyun-front-cel.webp';
export const TKD_CEL_ATLASES = Object.freeze(Object.fromEntries(['spin','air','vault','step'].map(key=>[key,`assets/fighters/seoyun-${key}-cel.webp`])));
export const THROW_ATLAS = 'assets/fighters/kangho-throw.webp';
export const SWEEP_ATLAS = 'assets/fighters/kangho-sweep.webp';
const dedicated = {spin:'spin',jumpSide:'air',vault:'vault'};

const WIDTH=640, HEIGHT=512, COLS=4, GROUND=12/HEIGHT;
const kicks = new Set(['kick','axe','rise','round','front','spin','side','teep','jumpSide','vault']);
export const FRAMES = {
  idle:0,stepA:1,stepB:2,guard:3,hit:4,down:5,
  handPrep:6,handContact:7,handRecover:8,heavyPrep:9,heavyContact:10,heavyRecover:11,
};
const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
const phase=f=>clamp((f.frame||0)/(Number.isFinite(f.duration)&&f.duration>0?f.duration:1));

export function illustrationFrame(f){
  if(f.grounded)return phase(f)>.85&&!f.ko?'guard':'down';
  if(f.ko||f.state==='lose')return 'down';
  switch(f.state){
    case 'guard':case 'slip':return 'guard';
    case 'hit':case 'thrown':return 'hit';
    case 'throw':return phase(f)<.3?'heavyPrep':phase(f)<.73?'heavyContact':'heavyRecover';
    case 'attack':{
      const m=f.move;if(!m)return 'guard';
      const prefix=kicks.has(m.kind)||m.throwTicks?'heavy':'hand';
      if(m.throwTicks)return 'heavyPrep';
      const tick=f.frame||0;
      if(tick<m.wind-1)return prefix+'Prep';
      if(tick<=m.wind+3)return prefix+'Contact';
      return tick<Math.max(m.wind+6,(m.total||f.duration)-3)?prefix+'Recover':'guard';
    }
    case 'recover':return 'guard';
    case 'dash':case 'free':
      if(f.state==='dash'||f.speed>.08){
        const step=Math.cos(f.stride||0);return step>.42?'stepA':step<-.42?'stepB':'idle';
      }
      return 'idle';
    default:return 'idle';
  }
}
export function canIllustrateMatch(fighters,duel){
  return duel.size===1&&activePair(fighters.map(f=>f.style));
}
export function frontCelFrame(f){
  // Match the combat's active window exactly. Every drawing has the same
  // registered support foot; no interpolated rubber-limb deformation.
  const tick=f.frame||0,wind=f.move.wind,total=f.move.total||f.duration;
  if(tick<wind-1)return Math.min(3,Math.floor(4*clamp(tick/Math.max(1,wind-1))));
  if(tick<=wind+3)return 4;
  const recovery=clamp((tick-wind-4)/Math.max(1,total-wind-4));
  if(recovery>=.91)return 0;
  return 5+Math.min(2,Math.floor(recovery*3));
}
// 60 Hz simulation drives the drawing index. Contacts are pinned on
// the exact active ticks; anticipation and recovery have independent timing.
export function strikeCelFrame(f) {
  const {kind,wind,total}=f.move, t=f.frame||0;
  // Once an airborne attack touches the ground, show landing and guard,
  // not another suspended pose. The simulation remains the authority.
  if((kind==='jumpSide'||kind==='vault')&&t>f.move.jumpAt+8&&f.y<=0)return t<total-6?10:11;
  if (kind==='vault') {
    const plant=f.move.plantAt;
    if(t<plant)return Math.min(3,Math.floor(4*clamp(t/plant)));
    if(t<=plant+2)return 3;
    if(t<wind)return 4+Math.min(2,Math.floor(3*clamp((t-plant-3)/Math.max(1,wind-plant-3))));
    if(t<=wind+3)return 7;
    return 8+Math.min(3,Math.floor(4*clamp((t-wind-4)/Math.max(1,total-wind-4))));
  }
  if(kind==='jumpSide'&&t<f.move.jumpAt)return t<2?0:1;
  if(kind==='jumpSide'&&t<wind)return 2+Math.min(3,Math.floor(4*clamp((t-f.move.jumpAt)/Math.max(1,wind-f.move.jumpAt))));
  if(t<wind) return Math.min(5,Math.floor(6*clamp(t/wind)));
  if(t<=wind+3)return 6;
  return 7+Math.min(4,Math.floor(5*clamp((t-wind-4)/Math.max(1,total-wind-4))));
}
export function footworkCelFrame(f) {
  const dx=f.state==='dash'?f.dashX:f.slipX, dz=f.state==='dash'?f.dashZ:f.slipZ;
  const retreat=(dx||0)*Math.sin(f.yaw||f.facing||0)+(dz||0)*Math.cos(f.yaw||f.facing||0)<-.25;
  const progress=clamp((f.frame||0)/(f.duration||12));
  return retreat ? [0,1,7,8,9,10,11][Math.min(6,Math.floor(progress*7))] : [0,1,2,3,4,5,6,7,11][Math.min(8,Math.floor(progress*9))];
}
export function selectCel(f){
  const name=illustrationFrame(f);
  if (f.style==='kangho' && (f.state==='throw' || (f.state==='attack' && f.move?.throwTicks))) {
    const t=phase(f);
    const index=f.state==='throw' ? Math.min(7,2+Math.floor(t*6)) : (f.frame<4?0:1);
    return {key:'throw',index,rows:2,name};
  }
  if(f.style==='kangho' && f.state==='attack' && f.move?.kind==='sweep') {
    const {wind,total}=f.move;
    const index=f.frame<3?0:f.frame<wind?1:f.frame<=wind+3?2:f.frame<total-3?3:0;
    return {key:'sweep',index,rows:1,name};
  }
  if(f.style==='seoyun'&&!f.grounded&&!f.ko) {
    if(f.state==='attack'&&f.move?.kind==='front')return {key:'front',index:frontCelFrame(f),rows:2,name};
    if(f.state==='attack'&&dedicated[f.move?.kind])return {key:dedicated[f.move.kind],index:strikeCelFrame(f),rows:3,name};
    if(f.state==='free' && f.speed>.08) {
      const cycle=[0,1,2,3,4,3,2,1];
      const step=Math.floor((f.stride||0)*1.35)%cycle.length;
      return {key:'step',index:cycle[step],rows:3,name};
    }
    if(f.state==='dash'||f.state==='slip')return {key:'step',index:footworkCelFrame(f),rows:3,name};
    if(name==='idle')return {key:'front',index:0,rows:2,name};
  }
  return {key:'base',index:FRAMES[name],rows:3,name};
}
export function atlasFrame(name,right,rows=3){
  const index=typeof name==='number'?name:FRAMES[name],col=index%COLS,row=Math.floor(index/COLS);
  const sx=(WIDTH-1)/(WIDTH*COLS),sy=(HEIGHT-1)/(HEIGHT*rows);
  return {col,row,repeat:[right?sx:-sx,sy],
    offset:[col/COLS+(right?.5/(WIDTH*COLS):1/COLS-.5/(WIDTH*COLS)),(rows-1-row)/rows+.5/(HEIGHT*rows)],
    center:[.5,GROUND]};
}
export function illustrationTransform(f,name,time){
  const p=phase(f),active=Math.sin(Math.PI*p),baseHeight=f.style==='kangho'?2.23:2.13;
  let stretch=0,lean=0;
  if(f.style==='seoyun' && (f.state==='dash'||f.state==='slip'||(f.state==='attack'&&(dedicated[f.move?.kind]||f.move?.kind==='front')))){}
  else if(f.state==='slip'){stretch=-.065*active;lean=-.10*active;}
  else if(f.state==='dash'||(f.state==='free'&&f.speed>.08)){stretch=.012*Math.sin(2*(f.stride||0));lean=.035;}
  else if(f.state==='attack'&&!(f.style==='seoyun'&&f.move?.kind==='front')){stretch=.018*active;lean=.04*active;}
  else if(f.state==='thrown'){lean=(f.pitch||0)*.97;}
  else if(f.state==='hit'&&!f.grounded){lean=-.11*active;}
  else if(name==='idle'||name==='guard'){stretch=.009*Math.sin(time*.13);}
  return {height:baseHeight*(1+stretch),width:baseHeight*WIDTH/HEIGHT*(1-.4*stretch),lean};
}
export class IllustrationRenderer{
  constructor(scene,webgl=true){
    this.ready=false;this.webgl=webgl;this.actors={};
    const load=path=>new Promise(resolve=>new T.TextureLoader().load(path,texture=>{
      texture.colorSpace=T.SRGBColorSpace;texture.minFilter=T.LinearFilter;texture.generateMipmaps=false;resolve(texture);
    },undefined,()=>resolve(null)));
    const actors=Object.entries(ILLUSTRATION_ATLASES).map(async([style,path])=>{
      const material=new T.SpriteMaterial({transparent:true,alphaTest:.035,depthWrite:false,toneMapped:false});
      const sprite=new T.Sprite(material);sprite.visible=false;if(webgl)scene.add(sprite);
      const actor=this.actors[style]={material,sprite,right:true,base:null,front:null};
      const assets={base:path,...(style==='seoyun'?{front:FRONT_CEL_ATLAS,...TKD_CEL_ATLASES}:style==='kangho'?{sweep:SWEEP_ATLAS,throw:THROW_ATLAS}:{})};
      const entries=await Promise.all(Object.entries(assets).map(async([key,url])=>[key,await load(url)]));
      Object.assign(actor,Object.fromEntries(entries));return entries.every(([,texture])=>Boolean(texture));
    });
    this.loading=Promise.all(actors).then(results=>(this.ready=results.every(Boolean)));
  }
  draw(duel,fighters,time,render,canvas,camera){
    for(const actor of Object.values(this.actors))actor.sprite.visible=false;
    if(!this.ready||!canIllustrateMatch(fighters,duel))return render();
    const paint=[];
    for(const f of fighters){
      const actor=this.actors[f.style];
      if(f.y<=-.72)continue;
      const side=Math.sin(f.state==='throw'?f.gripHeading:f.facing);
      if(Math.abs(side)>.16)actor.right=side>0;
      const cel=selectCel(f), transform=illustrationTransform(f,cel.name,time);
      const {repeat,offset,center}=atlasFrame(cel.index,actor.right,cel.rows);
      const {material,sprite}=actor,texture=actor[cel.key];
      if(material.map!==texture){material.map=texture;material.needsUpdate=true;}
      texture.repeat.set(...repeat);texture.offset.set(...offset);
      const pivot=f.state==='thrown'?.5:center[1];
      const anchorY=f.y+.015+(pivot-GROUND)*transform.height;
      sprite.center.set(center[0],pivot);sprite.position.set(f.x,anchorY,f.z);
      sprite.scale.set(transform.width,transform.height,1);
      material.rotation=(actor.right?1:-1)*transform.lean;
      material.color.setHex(f.flash>3?0xffc5bc:0xffffff);
      sprite.visible=true;paint.push({f,actor,cel,transform,pivot,anchorY});
    }
    render();
    if(!this.webgl&&canvas&&camera){
      const depth=({f})=>new T.Vector3(f.x,f.y,f.z).applyMatrix4(camera.matrixWorldInverse).z;
      paint.sort((a,b)=>depth(a)-depth(b));
      for(const {f,actor,cel,transform,pivot,anchorY} of paint)this.drawCanvas(canvas,camera,f,actor,cel,transform,pivot,anchorY);
    }
  }
  drawCanvas(canvas,camera,f,actor,cel,transform,pivot,anchorY){
    const {col,row}=atlasFrame(cel.index,actor.right,cel.rows);
    const base=new T.Vector3(f.x,anchorY,f.z).project(camera);
    const head=new T.Vector3(f.x,anchorY+transform.height,f.z).project(camera);
    const h=Math.abs(head.y-base.y)*canvas.height*.5;
    if(!Number.isFinite(h)||h<1||h>canvas.height*3)return;
    const w=h*transform.width/transform.height,x=(base.x+1)*canvas.width*.5,y=(1-base.y)*canvas.height*.5;
    const ctx=canvas.getContext('2d');if(!ctx)return;
    ctx.save();ctx.translate(x,y);ctx.scale(actor.right?1:-1,1);ctx.rotate(-transform.lean);
    ctx.drawImage(actor[cel.key].image,col*WIDTH,row*HEIGHT,WIDTH,HEIGHT,-w*.5,-h*(1-pivot),w,h);
    ctx.restore();
  }
}
