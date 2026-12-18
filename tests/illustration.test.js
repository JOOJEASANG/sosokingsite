import { test } from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { atlasFrame, illustrationFrame, canIllustrate, FRAMES, ILLUSTRATION_ATLAS } from '../public/src/illustration.js';
test('the illustrated atlas contains four isolated UV frames, mirrored about each frame pivot', () => {
  assert.ok(statSync('public/'+ILLUSTRATION_ATLAS).size > 0);
  for(const name of Object.keys(FRAMES)) {
    const r=atlasFrame(name,true), l=atlasFrame(name,false);
    assert.ok(r.offset.every((v,i)=>v>=0&&v+r.repeat[i]<=1));
    assert.ok(l.offset[0]+l.repeat[0]>=0 && l.offset[0]<=1);
    assert.equal(l.center[0],1-r.center[0]);
  }
});
test('prototype selects the attack pose at contact and returns to idle during recovery', () => {
  assert.equal(illustrationFrame({state:'guard'}),'guard');
  const move={kind:'side',wind:12};
  assert.equal(illustrationFrame({state:'attack',move,frame:2}),'idle');
  assert.equal(illustrationFrame({state:'attack',move,frame:12}),'kick');
  assert.equal(illustrationFrame({state:'attack',move:{kind:'jab',wind:8},frame:8}),'punch');
  assert.equal(illustrationFrame({state:'attack',move,frame:20}),'idle');
});
test('unsupported costumes, teams and falls keep the existing rig', () => {
  const f={style:'seoyun',state:'free'};
  assert.ok(canIllustrate(f,{alt:false},{size:1}));
  assert.ok(!canIllustrate(f,{alt:true},{size:1}));
  assert.ok(!canIllustrate(f,{alt:false},{size:2}));
  assert.ok(!canIllustrate({...f,state:'thrown'},{alt:false},{size:1}));
  assert.ok(!canIllustrate({...f,ko:true},{alt:false},{size:1}));
});
