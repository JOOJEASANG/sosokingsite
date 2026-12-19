import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Duel,HZ} from '../public/src/combat.js';
import {roster} from '../public/src/roster.js';
import {selectCel,TKD_CEL_ATLASES} from '../public/src/illustration.js';

const run=(key, setup=()=>{}, n=95, guard=false)=>{
  const events=[];
  const d=new Duel({pair:['seoyun','kangho'],practice:true,emit:(...x)=>events.push(x)});
  setup(d);d.command(key);
  const samples=[];
  for(let i=0;i<n;i++){d.tick(0,0,guard);samples.push({...d.player});}
  return {d,samples,events, hits:events.filter(x=>x[0]==='hit').map(x=>x[2].kind)};
};
test('the combat runs at a fixed 60 Hz, new techniques have distinct registered 12-cell atlases',()=>{
  assert.equal(HZ,60);
  for(const file of Object.values(TKD_CEL_ATLASES)){
    const bytes=readFileSync('public/'+file);
    assert.equal(bytes.toString('ascii',8,12),'WEBP');
    assert.equal(bytes.readUIntLE(24,3)+1,2560);
    assert.equal(bytes.readUIntLE(27,3)+1,1536);
  }
});
test('three distinct commands attack at their actual illustrated contact frames and recover',()=>{
  for(const [key,kind,damage,clip,contact] of [['z','spin',15,'spin',6],['x','jumpSide',13,'air',6],['c','vault',20,'vault',7]]){
    const {d,samples,hits}=run(key);
    assert.equal(d.fighters[1].hp,100-damage);
    assert.equal(hits.at(-1),kind);
    const active=samples.find(f=>f.frame===roster.seoyun.moves[key].wind && f.state==='attack');
    assert.equal(selectCel(active).key,clip);
    assert.equal(selectCel(active).index,contact);
    assert.equal(d.player.state,'free');
    assert.equal(d.player.y,0);
    assert.equal(samples.some(f=>f.y>.15),key!=='z');
  }
});
test('chest-step attack has two separate contacts only after the first lands',()=>{
  const {hits,samples}=run('c');
  assert.deepEqual(hits,['vaultPlant','vault']);
  assert.equal(selectCel(samples.find(f=>f.move?.kind==='vault' && f.frame===14)).index,3);
  const miss=run('c',d=>{d.player.x=-4;d.fighters[1].x=2;});
  assert.deepEqual(miss.hits,[]);
  const blocked=run('c',d=>{d.dummy=true;d.ai=()=>[0,0];d.fighters[1].guardUntil=200;});
  assert.deepEqual(blocked.hits,[]);
});
test('front kick recovery can be cancelled by moving away but not during windup',()=>{
  const d=new Duel({pair:['seoyun','kangho'],practice:true});
  d.command('k');for(let i=0;i<6;i++)d.tick(-1);
  assert.equal(d.player.state,'attack');
  let retreat=false;
  for(let i=0;i<35;i++){d.tick(-1);if(d.player.state==='dash'){retreat=true;assert.equal(selectCel(d.player).key,'step');}}
  assert.ok(retreat);
  assert.ok(d.player.x<-1.5);
});
test('the three taekwondo-only commands are ignored by judo and can be safely used by CPU',()=>{
  const d=new Duel({pair:['kangho','seoyun'],practice:true});
  for(const cmd of ['z','x','c'])d.command(cmd);
  assert.equal(d.player.buffer.length,0);
  d.command('x',1);
  for(let i=0;i<65;i++)d.tick();
  assert.ok(d.player.hp<100);
});
