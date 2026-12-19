import test from 'node:test';
import assert from 'node:assert/strict';
import { Duel, INTRO, CLOCK, EDGE, HZ } from '../public/src/combat.js';
const advance = (g, n, x = 0, z = 0) => {
  for (let k = 0; k < n; k++) g.tick(x, z);
};
const practice = () => new Duel({ practice: true, seed: 11 });
test('countdown, normalized diagonal movement, edge stop and auto-facing', () => {
  const d = new Duel({ seed: 2 });
  d.command('rush');
  advance(d, INTRO);
  assert.equal(d.phase, 'fight');
  assert.equal(d.clock, CLOCK * HZ);
  assert.equal(d.fighters[0].charge, 0);
  const g = practice(),
    a = g.fighters[0],
    start = a.x;
  g.tick(-1, 1);
  assert.ok(Math.abs(Math.hypot(a.x - start, a.z) - 0.078) < 1e-8);
  advance(g, 180, -1, 1);
  assert.ok(Math.hypot(a.x, a.z) < EDGE);
  assert.ok(Math.cos(a.yaw) < 0 && Math.sin(a.yaw) > 0);
  assert.equal(g.phase, 'fight');
});
for (const [seq, damage] of Object.entries({ ppp: 24, ppk: 27, pkp: 27, pkk: 28, kpk: 30, kk: 22 })) {
  test('chain ' + seq + ' lands at training distance and HP regenerates', () => {
    let g = practice();
    for (const key of seq) {
      g.command(key);
      advance(g, 10);
    }
    advance(g, 58);
    assert.equal(g.best, seq.length);
    assert.equal(g.fighters[1].hp, 100 - damage);
    assert.deepEqual(g.score, [0, 0]);
    advance(g, 151);
    assert.equal(g.fighters[1].hp, 100);
  });
}
test('a fast three-hit command can be buffered immediately after the jab starts', () => {
  const g = practice();
  g.command('p');
  g.tick();
  g.command('p');
  g.command('k');
  advance(g, 90);
  assert.equal(g.fighters[1].hp, 73);
});
test('an attack that misses does not earn energy', () => {
  const g = practice();
  g.fighters[0].x = -4;
  g.command('k');
  advance(g, 60);
  assert.equal(g.fighters[1].hp, 100);
  assert.equal(g.fighters[1].charge, 0);
});
test('a well-timed slip parries a kick, a premature one is punished', () => {
  const g = practice();
  g.command('k', 1);
  advance(g, 10);
  g.command('a');
  advance(g, 25);
  assert.equal(g.fighters[0].hp, 100);
  assert.equal(g.fighters[1].hp, 83);
  const early = practice();
  early.command('a');
  advance(early, 6, 1, 0);
  early.command('k', 1);
  advance(early, 25, 1, 0);
  assert.ok(early.fighters[0].hp < 100);
});
test('simultaneous punches trade and can yield a double KO', () => {
  const g = practice();
  g.fighters.forEach((f) => {
    f.hp = 6;
    g.command('p', f.id);
  });
  advance(g, 12);
  assert.equal(g.cause, 'K.O.');
  assert.equal(g.winner, -1);
  assert.deepEqual(g.score, [0, 0]);
});
test('rush needs full energy, spends once and does not strike twice', () => {
  const g = new Duel();
  g.phase = 'fight';
  g.ai = () => [0, 0];
  g.command('rush');
  advance(g, 3);
  assert.equal(g.fighters[0].state, 'free');
  g.fighters[0].charge = 100;
  g.command('rush');
  advance(g, 55);
  assert.equal(g.fighters[1].hp, 76);
  assert.equal(g.fighters[0].charge, 0);
});
test('a finishing kick knocks a healthy opponent off the roof', () => {
  const g = practice();
  g.fighters[0].x = 3;
  g.fighters[1].x = 4.5;
  g.command('k');
  advance(g, 10);
  g.command('k');
  advance(g, 48);
  assert.equal(g.cause, 'RING OUT');
  assert.equal(g.winner, 0);
  assert.ok(g.fighters[1].hp > 0);
  advance(g, 110);
  assert.equal(g.phase, 'fight');
  assert.deepEqual(g.score, [0, 0]);
  assert.equal(g.fighters[1].hp, 100);
});
test('timeout tie is replayed and two wins end the match once', () => {
  const events = [];
  const g = new Duel({ emit: (event) => events.push(event) });
  g.phase = 'fight';
  g.clock = 1;
  g.tick();
  assert.equal(g.cause, 'TIME UP');
  assert.equal(g.winner, -1);
  advance(g, 130);
  assert.equal(g.round, 1);
  for (let i = 0; i < 2; i++) {
    advance(g, INTRO);
    g.fighters[1].hp = 38;
    g.clock = 1;
    g.tick();
    assert.equal(g.winner, 0);
    advance(g, 130);
  }
  advance(g, 120);
  assert.equal(g.phase, 'result');
  assert.deepEqual(g.score, [2, 0]);
  assert.equal(events.filter((s) => s === 'result').length, 1);
});
test('CPU completes matches on all difficulty levels', () => {
  for (const level of [0, 1, 2]) {
    const d = new Duel({ seed: 34, level });
    advance(d, 17000);
    assert.equal(d.phase, 'result');
    assert.equal(d.score[1], 2);
  }
});
test('seeded match can be replayed independently of render speed', () => {
  const a = new Duel({ seed: 771 }),
    b = new Duel({ seed: 771 });
  for (let i = 0; i < 1500; i++)
    for (const d of [a, b]) {
      if (i % 15 === 0) d.command('ppk'[(i / 15) % 3]);
      d.tick(Math.sin(i * 0.02), Math.cos(i * 0.021));
      for (const f of d.fighters) {
        assert.ok(Number.isFinite(f.x + f.y + f.z + f.yaw));
        assert.ok(f.hp >= 0 && f.hp <= 100 && f.charge <= 100 && f.charge >= 0);
      }
    }
  assert.deepEqual(a.fighters, b.fighters);
});

test('Seoyun scores the front-kick spacing bonus only on a clean outer-range contact', () => {
  for (const [gap, mode, damage] of [[1.5, 'idle', 7], [2.12, 'idle', 9], [2.12, 'guard', 0], [3, 'idle', 0]]) {
    const events = [];
    const d = new Duel({pair:['seoyun','kangho'], practice:true, emit:(...event) => events.push(event)});
    d.dummy = mode;
    d.player.x = 0;
    d.fighters[1].x = gap;
    d.command('k');
    advance(d, 50);
    assert.equal(100 - d.fighters[1].hp, damage);
    assert.equal(events.filter(([name]) => name === 'whiff').length, gap === 3 ? 1 : 0);
    assert.equal(events.some(([name,, data]) => name === 'hit' && data.tip), damage === 9);
  }
});

test('a recovery punish is decided at contact, capped at +2 and preserved through a throw', () => {
  for (const [style, key, gap] of [['seoyun','k',2.12], ['kangho','ppk',1.15]]) {
    const hits = [];
    const opponent = style === 'seoyun' ? 'kangho' : 'seoyun';
    const d = new Duel({pair:[style,opponent], practice:true, emit:(name,id,data) => {
      if (name === 'hit' && id === 0) hits.push(data);
    }});
    const [a,b] = d.fighters;
    b.x = 4;
    b.charge = 100;
    d.command('rush',1);
    advance(d, b.style === 'seoyun' ? 24 : 21);
    a.x = b.x - gap;
    d.attack(a,b,key);
    const expected = a.move.damage + 2;
    advance(d,90);
    assert.equal(hits.length,1);
    assert.equal(hits[0].punish,true);
    assert.equal(hits[0].tip,style==='seoyun');
    assert.equal(hits[0].damage,expected);
  }
});

test('Kangho can finish a blocked hand string with a guard throw', () => {
  const events = [];
  const d = new Duel({pair:['kangho','seoyun'], practice:true, emit:(...event) => events.push(event)});
  d.dummy = 'guard';
  for (const key of 'ppk') d.command(key);
  advance(d,115);
  assert.equal(events.filter(([e]) => e === 'block').length, 2);
  const hits = events.filter(([e]) => e === 'hit');
  assert.equal(hits.length, 1);
  assert.equal(hits[0][2].guardThrow, true);
  assert.equal(hits[0][2].damage, 19);
});
