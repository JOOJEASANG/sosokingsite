import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../public/vendor/three.module.min.js';
import { atlasFrame, illustrationFrame, illustrationTransform, canIllustrateMatch, FRAMES, ILLUSTRATION_ATLASES, FRONT_CEL_ATLAS, selectCel, frontCelFrame, IllustrationRenderer } from '../public/src/illustration.js';

const fighters = [{style:'seoyun',state:'free',facing:Math.PI/2,x:-1,y:0,z:0}, {style:'kangho',state:'free',facing:-Math.PI/2,x:1,y:0,z:0}];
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
  assert.ok(canIllustrateMatch(fighters,{size:1}));
  assert.ok(canIllustrateMatch(fighters.map(f=>({...f,state:'thrown',ko:true,grounded:true})),{size:1}));
  assert.ok(!canIllustrateMatch(fighters,{size:2}));
  assert.ok(!canIllustrateMatch([fighters[0],fighters[0]],{size:1}));
  assert.ok(!canIllustrateMatch([fighters[0],{style:'volt'}],{size:1}));
});
test('the first dedicated 8-cel kick follows preparation, contact, recovery, and return', () => {
  const bytes=readFileSync('public/'+FRONT_CEL_ATLAS);
  assert.equal(bytes.toString('ascii',8,12),'WEBP');
  assert.equal(bytes.readUIntLE(24,3)+1,2560);
  assert.equal(bytes.readUIntLE(27,3)+1,1024);
  const f={style:'seoyun',state:'attack',move:{kind:'front',wind:12,total:31},duration:31};
  const frames=Array.from({length:32},(_,frame)=>frontCelFrame({...f,frame}));
  assert.deepEqual([...new Set(frames)],[0,1,2,3,4,5,6,7]);
  assert.equal(selectCel({...f,frame:12}).index,4);
  assert.equal(selectCel({...f,frame:15}).index,4);
  assert.equal(selectCel({...f,frame:31}).index,0);
  assert.equal(selectCel({...f,state:'free',speed:0}).key,'front');
  assert.equal(selectCel({...f,style:'kangho',frame:12}).key,'base');
  assert.equal(selectCel({...f,grounded:true,frame:12}).key,'base');
  for(let i=0;i<8;i++)for(const right of [true,false]){
    const {repeat,offset}=atlasFrame(i,right,2);
    assert.ok(offset[0]+repeat[0]>=0&&offset[0]+repeat[0]<=1);
    assert.ok(offset[1]>=0&&offset[1]+repeat[1]<=1);
  }
});
test('Canvas draws both hand-painted fighters directly, including the new strike and down cel', () => {
  const calls=[];
  const ctx=Object.fromEntries(['save','restore','translate','scale','rotate','drawImage'].map(k=>[k,(...args)=>calls.push([k,...args])]));
  const canvas={width:1280,height:720,getContext:()=>ctx};
  const cam=new T.PerspectiveCamera(32,1280/720,.05,80);
  cam.position.set(0,2.8,8);cam.lookAt(0,1,0);cam.updateMatrixWorld(true);
  const preview=Object.create(IllustrationRenderer.prototype);
  preview.ready=true;preview.webgl=false;
  preview.actors=Object.fromEntries(fighters.map(({style})=>{
    const material=new T.SpriteMaterial(),sprite=new T.Sprite(material);
    return [style,{sprite,material,base:new T.Texture({style,clip:'base'}),front:new T.Texture({style,clip:'front'}),right:true}];
  }));
  let groundPainted=false;
  preview.draw({size:1},[{...fighters[0],state:'attack',move:{kind:'front',wind:12,total:31},frame:12},{...fighters[1],state:'hit',grounded:true}],0,()=>{groundPainted=true},canvas,cam);
  assert.ok(groundPainted);
  const draws=calls.filter(x=>x[0]==='drawImage');
  assert.equal(draws.length,2);
  const kick=draws.find(x=>x[1].style==='seoyun'),down=draws.find(x=>x[1].style==='kangho');
  assert.equal(kick[1].clip,'front');
  assert.deepEqual(kick.slice(2,6),[0,512,640,512]);
  assert.deepEqual(down.slice(2,6),[640,512,640,512]);
  assert.ok(draws.every(x=>x.slice(6).every(Number.isFinite)));
  assert.ok(calls.some(x=>x[0]==='scale' && x[1]===-1));
  assert.equal(calls.at(-1)[0],'restore');
  calls.length=0;
  preview.draw({size:2},fighters,0,()=>{},canvas,cam);
  assert.ok(!calls.some(c=>c[0]==='drawImage'));
  assert.ok(Object.values(preview.actors).every(a=>!a.sprite.visible));
});

test('judo sweep and throw artwork tracks the hit frame and the shared throw timeline', () => {
  const actor = {style:'kangho', state:'attack', duration:29, move:{kind:'sweep', wind:11, total:29}};
  for (const [frame, index] of [[0,0],[5,1],[11,2],[16,3],[27,0]]) {
    const cel = selectCel({...actor, frame});
    assert.deepEqual([cel.key, cel.index, cel.rows], ['sweep', index, 1]);
  }
  for (const frame of [0,7,14,21,28,35]) {
    const cel = selectCel({...actor, state:'throw', duration:42, frame});
    assert.deepEqual([cel.key, cel.index, cel.rows], ['throw', 2+frame/7, 2]);
  }
  for (const [name,height] of [['sweep',512],['throw',1024]]) {
    const bytes = readFileSync('public/assets/fighters/kangho-'+name+'.webp');
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(bytes.readUIntLE(24,3)+1,2560);
    assert.equal(bytes.readUIntLE(27,3)+1,height);
  }
});
