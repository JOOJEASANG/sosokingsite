import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ATLAS,REST,CLIPS,WALK_PERIOD,WALK_STANCE,WALK_SPEED,blendPose,idlePose,walkPose,sampleClip,solveIK,skeleton,paintFighter} from '../public/src/animation-rig.js';
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const close=(actual,expected,tolerance=1e-6)=>assert.ok(Math.abs(actual-expected)<=tolerance,`${actual} != ${expected}`);

test('the 2D rig art is a separate transparent WebP atlas and the preview is opt-in',()=>{
  const webp=readFileSync('public/'+ATLAS);
  assert.equal(webp.toString('ascii',8,12),'WEBP');
  assert.equal(webp.toString('ascii',12,16),'VP8X');
  assert.ok(webp[20]&16);
  assert.equal(webp.readUIntLE(24,3)+1,1448);
  assert.equal(webp.readUIntLE(27,3)+1,1086);
  assert.ok(readFileSync('public/animation.html','utf8').includes('src/animation-lab.js'));
  assert.ok(!readFileSync('public/index.html','utf8').includes('src/animation-lab.js'));
});
test('analytic limbs retain their bone lengths for reachable and unreachable targets',()=>{
  for(const target of [{x:0,y:0},{x:70,y:90},{x:-40,y:10},{x:800,y:-200}]){
    const l=solveIK({x:0,y:0},target,55,50,-1);
    close(dist(l.a,l.b),55);close(dist(l.b,l.c),50);
    assert.ok([l.a,l.b,l.c].every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
  }
});
test('every animation is continuous and preserves the same skeleton',()=>{
  for(const [name,clip] of Object.entries(CLIPS)){
    const start=sampleClip(name,0);
    assert.deepEqual(start,REST);
    let previous=start;
    for(let n=1;n<=240;n++){
      const p=sampleClip(name,clip.duration*n/240),s=skeleton(p);
      assert.ok(Object.values(p).every(Number.isFinite));
      for(const [i,l] of [...s.hips,...s.arms].entries()){
        close(dist(l.a,l.b),i<2?86:51);
        close(dist(l.b,l.c),i<2?93:48);
      }
      for(const key of Object.keys(p))assert.ok(Math.abs(p[key]-previous[key])<12,`${name} jumps in ${key}`);
      previous=p;
    }
  }
});
test('standing, punching, blocking, dodging and taking hits keep both feet planted',()=>{
  for(const name of ['idle','punch','guard','dodge','hit']){
    for(let i=0;i<=120;i++){
      const p=name==='idle'?idlePose(i/30):sampleClip(name,CLIPS[name].duration*i/120);
      const s=skeleton(p);
      for(const [j,l] of s.hips.entries()){
        close(l.c.x,j?p.frontX:p.backX,.05);close(l.c.y,-30,.05);
      }
    }
  }
});
test('the support leg stays planted throughout the kick, and the striking leg chambers and extends',()=>{
  for(let i=0;i<=120;i++){
    const p=sampleClip('kick',CLIPS.kick.duration*i/120);
    const l=skeleton(p).hips[0];
    close(l.c.x,REST.backX,.05);close(l.c.y,-30,.05);
  }
  const chamber=sampleClip('kick',.38),impact=sampleClip('kick',.53),finish=sampleClip('kick',1.22);
  assert.ok(chamber.frontY<-100&&impact.frontX>120&&impact.frontY<-200);
  assert.deepEqual(finish,REST);
});
test('walk stance cancels root translation and the lifted leg follows an arc',()=>{
  const t0=.03,t1=WALK_PERIOD*WALK_STANCE-.02;
  const p0=walkPose(t0),p1=walkPose(t1);
  close(p0.frontY,-30);close(p1.frontY,-30);
  close(p0.frontX+WALK_SPEED*t0,p1.frontX+WALK_SPEED*t1);
  assert.ok(walkPose(WALK_PERIOD*.8).frontY<-45);
  const before=walkPose(WALK_PERIOD-1e-7),after=walkPose(WALK_PERIOD+1e-7);
  for(const key of Object.keys(REST))close(before[key],after[key],.001);
});
test('transition starts at the current pose, with no jump at a new command',()=>{
  const current=sampleClip('kick',.55),next=sampleClip('punch',0);
  assert.deepEqual(blendPose(current,next,0),current);
  assert.deepEqual(blendPose(current,next,1),next);
});
test('paint draws multiple independent art parts and restores all transforms',()=>{
  let stack=0,draws=0;
  const ctx={save:()=>stack++,restore:()=>stack--,translate(){},rotate(){},scale(){},
    beginPath(){},ellipse(){},fill(){},moveTo(){},lineTo(){},stroke(){},arc(){},
    drawImage(...args){assert.ok(args.slice(1).every(Number.isFinite));draws++;}};
  paintFighter(ctx,{},sampleClip('kick',.53),{x:300,y:400},.9,-1,true);
  assert.equal(stack,0);assert.ok(draws>=12);
});
