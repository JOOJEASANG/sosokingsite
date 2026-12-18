import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../public/vendor/three.module.min.js';
import { atlasFrame, illustrationFrame, illustrationTransform, canIllustrateMatch, FRAMES, ILLUSTRATION_ATLASES, IllustrationPreview } from '../public/src/illustration.js';

const fighters = [{style:'seoyun',state:'free',facing:Math.PI/2,x:-1,y:0,z:0}, {style:'kangho',state:'free',facing:-Math.PI/2,x:1,y:0,z:0}];
const rigs = () => [{group:{visible:true},alt:false},{group:{visible:true},alt:false}];
test('two WebP atlases contain twelve isolated, foot-registered mirrored frames', () => {
  for (const path of Object.values(ILLUSTRATION_ATLASES)) {
    const bytes = readFileSync('public/'+path);
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(bytes.toString('ascii',12,16),'VP8X');
    assert.equal(bytes.readUIntLE(24,3)+1,2560);
    assert.equal(bytes.readUIntLE(27,3)+1,1536);
  }
  const cells = new Set();
  for (const name of Object.keys(FRAMES)) {
    const r=atlasFrame(name,true), l=atlasFrame(name,false);
    cells.add(r.col+','+r.row);
    assert.ok(r.offset.every((v,i)=>v>=0&&v+r.repeat[i]<=1));
    assert.ok(l.offset[0]+l.repeat[0]>=0 && l.offset[0]<=1);
    assert.deepEqual(l.center,r.center);
    assert.ok(Math.abs(l.offset[0]+l.repeat[0]-r.offset[0])<1e-9);
  }
  assert.equal(cells.size,12);
});
test('attack phases track the active game timing rather than switching to a single contact pose', () => {
  const move={kind:'side',wind:12,total:35};
  assert.equal(illustrationFrame({state:'attack',move,frame:2}),'heavyPrep');
  assert.equal(illustrationFrame({state:'attack',move,frame:12}),'heavyContact');
  assert.equal(illustrationFrame({state:'attack',move,frame:18}),'heavyRecover');
  assert.equal(illustrationFrame({state:'attack',move,frame:34}),'guard');
  assert.equal(illustrationFrame({state:'attack',move:{kind:'palm',wind:8,total:24},frame:8}),'handContact');
  assert.equal(illustrationFrame({state:'attack',move:{kind:'grip',wind:13,total:35,throwTicks:42},frame:13}),'heavyPrep');
  assert.equal(illustrationFrame({state:'throw',frame:21,duration:42}),'heavyContact');
  assert.equal(illustrationFrame({state:'throw',frame:39,duration:42}),'heavyRecover');
});
test('every combat state has an illustrated pose, including hit, dodge, throw and KO', () => {
  for (const state of ['free','guard','dash','slip','attack','hit','throw','thrown','recover','win','lose']) {
    const f={style:'seoyun',state,frame:4,duration:16,stride:0,speed:0};
    const name=illustrationFrame(f);
    assert.ok(Object.hasOwn(FRAMES,name));
    assert.ok(Object.values(illustrationTransform(f,name,1)).every(Number.isFinite));
  }
  assert.equal(illustrationFrame({state:'free',stride:0,speed:1}),'stepA');
  assert.equal(illustrationFrame({state:'free',stride:Math.PI,speed:1}),'stepB');
  assert.equal(illustrationFrame({state:'guard'}),'guard');
  assert.equal(illustrationFrame({state:'hit'}),'hit');
  assert.equal(illustrationFrame({state:'thrown'}),'hit');
  assert.equal(illustrationFrame({state:'hit',grounded:true,frame:2,duration:30}),'down');
  assert.equal(illustrationFrame({state:'lose',ko:true}),'down');
});
test('only the two different supported fighters can enter illustrated mode as a pair', () => {
  assert.ok(canIllustrateMatch(fighters,rigs(),{size:1}));
  assert.ok(canIllustrateMatch(fighters.map(f=>({...f,state:'thrown',ko:true,grounded:true})),rigs(),{size:1}));
  assert.ok(!canIllustrateMatch(fighters,rigs(),{size:2}));
  assert.ok(!canIllustrateMatch([fighters[0],fighters[0]],rigs(),{size:1}));
  assert.ok(!canIllustrateMatch([fighters[0],{style:'volt'}],rigs(),{size:1}));
});
test('Canvas paints registered mirrored poses and keeps both original rigs hidden throughout rendering', () => {
  const calls=[];
  const ctx=Object.fromEntries(['save','restore','translate','scale','rotate','drawImage'].map(k=>[k,(...args)=>calls.push([k,...args])]));
  const canvas={width:1280,height:720,getContext:()=>ctx};
  const cam=new T.PerspectiveCamera(32,1280/720,.05,80);
  cam.position.set(0,2.8,8);cam.lookAt(0,1,0);cam.updateMatrixWorld(true);
  const preview=Object.create(IllustrationPreview.prototype);
  preview.ready=true;preview.webgl=false;
  preview.actors=Object.fromEntries(fighters.map(({style})=>{
    const material=new T.SpriteMaterial({map:new T.Texture()}),sprite=new T.Sprite(material);
    return [style,{sprite,material,image:{width:2560,height:1536,style},right:true}];
  }));
  const rs=rigs();
  preview.draw({size:1},[{...fighters[0],state:'attack',move:{kind:'side',wind:12,total:35},frame:12},{...fighters[1],state:'hit',grounded:true}],rs,0,()=>{
    assert.ok(rs.every(r=>!r.group.visible));
  },canvas,cam);
  const draws=calls.filter(x=>x[0]==='drawImage');
  assert.equal(draws.length,2);
  const kick=draws.find(x=>x[1].style==='seoyun'),down=draws.find(x=>x[1].style==='kangho');
  assert.deepEqual(kick.slice(2,6),[1280,1024,640,512]);
  assert.deepEqual(down.slice(2,6),[640,512,640,512]);
  assert.ok(draws.every(x=>x.slice(6).every(Number.isFinite)));
  assert.ok(calls.some(x=>x[0]==='scale' && x[1]===-1));
  assert.ok(rs.every(r=>r.group.visible));
  assert.equal(calls.at(-1)[0],'restore');
  assert.throws(()=>preview.draw({size:1},fighters,rs,0,()=>{throw new Error('render failure');}),/render failure/);
  assert.ok(rs.every(r=>r.group.visible));
});
