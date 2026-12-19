import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Duel, INTRO, EDGE } from '../public/src/combat.js';
import { lineup, roster, resizeTeam, assignSlot, validPair, standardPair, activePair, selectActiveFighter } from '../public/src/roster.js';
import { restoreHistory, recordMatch, summarize } from '../public/src/records.js';
import { Motion, blendAngle } from '../public/src/motion.js';

const run = (d, n, hold = false) => {
  for (let i = 0; i < n; i++) d.tick(0, 0, hold);
};
const train = (a = 'seoyun', b = 'rio', emit = () => {}) =>
  new Duel({ practice: true, pair: [a, b], emit, seed: 11 });
const match = (pair = lineup) => {
  const g = new Duel({ pair, seed: 16 });
  g.ai = () => [0, 0];
  run(g, INTRO);
  return g;
};
test('team slots keep order, swap taken cards and resolve singles mirrors', () => {
  const ids = resizeTeam(['seoyun', 'seoyun'], 3);
  assert.deepEqual(ids, lineup);
  assert.deepEqual(resizeTeam(ids, 1), standardPair);
  assert.deepEqual(assignSlot(ids, 0, 'narin'), ['narin', 'kangho', 'rio', 'seoyun', 'volt', 'raze']);
  assert.deepEqual(assignSlot(standardPair, 0, 'kangho'), ['kangho', 'kangho']);
  for (const bad of [
    null,
    [],
    ['rio'],
    ['unknown', 'volt'],
    ['__proto__', 'volt'],
    ['rio', 'rio', 'volt', 'raze'],
  ])
    assert.equal(validPair(bad), false);
});
test('all 36 matchups can perform both recommended strings and a special', () => {
  for (const a of lineup)
    for (const b of lineup)
      for (const [seq] of [...roster[a].combos, ['rush']]) {
        const hits = [];
        const d = train(a, b, (event, id, info) => {
          if (event === 'hit') hits.push(info.damage);
        });
        const keys = seq === 'rush' ? ['rush'] : [...seq];
        for (const k of keys) {
          d.command(k);
          run(d, 10);
        }
        run(d, 96);
        assert.equal(hits.length, keys.length, a + ' vs ' + b + ' ' + seq);
        assert.equal(d.best, keys.length);
        assert.equal(d.fighters[1].hp, 100 - hits.reduce((s, k) => s + k, 0));
      }
});
test('a held guard blocks damage, consumes guard and regenerates only after release', () => {
  const d = train('seoyun', 'raze');
  d.command('p', 1);
  run(d, 38, true);
  assert.equal(d.player.hp, 100);
  assert.equal(d.player.guard, 76);
  assert.equal(d.totals[0].blocks, 1);
  run(d, 88, true);
  assert.equal(d.player.guard, 76);
  run(d, 45);
  assert.equal(d.player.guard, 100);
});
test('a late guard repels a strike with no gauge loss', () => {
  const d = train('seoyun', 'raze');
  d.command('p', 1);
  run(d, 6);
  run(d, 5, true);
  assert.equal(d.totals[0].perfect, 1);
  assert.equal(d.player.hp, 100);
  assert.equal(d.player.guard, 100);
  assert.equal(d.fighters[1].state, 'recover');
});
test('a broken guard admits the strike and keeps defense unavailable', () => {
  const d = train('seoyun', 'raze');
  d.player.guard = 14;
  d.command('p', 1);
  run(d, 12, true);
  assert.equal(d.player.guard, 0);
  assert.equal(d.player.hp, 94);
  assert.equal(d.player.state, 'hit');
  run(d, 44, true);
  assert.equal(d.player.state, 'free');
});
test('judo crosses a held guard and deals damage only once at landing', () => {
  const d = train('seoyun', 'kangho');
  d.attack(d.fighters[1], d.fighters[0], 'ppk');
  run(d, 26, true);
  assert.ok(d.grapple);
  assert.equal(d.player.hp, 100);
  assert.equal(d.player.state, 'thrown');
  run(d, 30, true);
  assert.ok(!d.grapple);
  assert.equal(d.player.hp, 81);
  assert.ok(d.player.x > d.fighters[1].x);
  assert.equal(d.player.grounded, true);
  run(d, 49);
  assert.equal(d.player.hp, 81);
  assert.equal(d.player.pitch, 0);
  assert.equal(d.player.state, 'free');
});
test('throws can whiff, be dodged or be interrupted by a strike', () => {
  let g = train('kangho', 'rio');
  g.player.x = -3;
  g.attack(g.fighters[0], g.fighters[1], 'ppk');
  run(g, 74);
  assert.equal(g.fighters[1].hp, 100);
  g = train('rio', 'kangho');
  g.attack(g.fighters[1], g.fighters[0], 'ppk');
  run(g, 11);
  g.command('a');
  run(g, 55);
  assert.equal(g.player.hp, 100);
  assert.ok(g.fighters[1].hp < 100);
  g = train('kangho', 'rio');
  g.attack(g.fighters[0], g.fighters[1], 'ppk');
  run(g, 6);
  g.command('p', 1);
  run(g, 62);
  assert.equal(g.fighters[1].hp, 100);
  assert.equal(g.player.hp, 95);
});
test('simultaneous judo grips break, and resetting a lift cancels both participants', () => {
  const g = train('kangho', 'kangho');
  g.attack(g.fighters[0], g.fighters[1], 'ppk');
  g.attack(g.fighters[1], g.fighters[0], 'ppk');
  run(g, 18);
  assert.ok(!g.grapple);
  assert.ok(g.fighters.every((f) => f.state === 'recover'));
  g.reset();
  g.attack(g.fighters[0], g.fighters[1], 'ppk');
  run(g, 33);
  assert.ok(g.grapple);
  g.reset();
  run(g, 85);
  assert.ok(g.fighters.every((f) => f.state === 'free' && f.hp === 100 && f.pitch === 0));
});
test('a judo throw can reverse a ring out. A KO stays grounded', () => {
  const g = train('kangho', 'rio');
  g.player.x = -EDGE + 0.6;
  g.fighters[1].x = g.player.x + 1.2;
  g.attack(g.fighters[0], g.fighters[1], 'ppk');
  run(g, 38);
  assert.equal(g.cause, '');
  run(g, 27);
  assert.equal(g.cause, 'RING OUT');
  assert.equal(g.winner, 0);
  g.reset();
  g.fighters[1].hp = 10;
  g.attack(g.fighters[0], g.fighters[1], 'ppk');
  run(g, 68);
  assert.equal(g.cause, 'K.O.');
  assert.equal(g.fighters[1].grounded, true);
  assert.equal(g.fighters[1].state, 'lose');
});
test('team members fight concurrently, never target an ally and can still act during another throw', () => {
  const g = match(['kangho', 'seoyun', 'rio', 'narin']);
  g.fighters.forEach((f) => (f.x = f.team ? 0.67 : -0.67));
  g.attack(g.fighters[0], g.fighters[1], 'ppk');
  run(g, 16);
  assert.ok(g.grapple);
  g.command('p', 2);
  run(g, 13);
  assert.ok(g.fighters[3].hp < 100);
  assert.equal(g.fighters[1].hp, 100);
  assert.ok(g.fighters.every((f) => g.fighters[f.focus].team !== f.team));
  assert.ok(g.grapple);
});
test('manual and forced changes preserve fighter state and skip KO slots', () => {
  const g = match();
  g.player.hp = 43;
  assert.ok(g.switchPlayer());
  assert.equal(g.active, 2);
  assert.ok(!g.switchPlayer());
  g.player.hp = 0;
  g.tick();
  assert.equal(g.active, 4);
  assert.equal(g.phase, 'fight');
  run(g, 25);
  assert.ok(g.switchPlayer());
  assert.equal(g.active, 0);
  assert.equal(g.player.hp, 43);
  g.player.hp = 0;
  g.tick();
  assert.equal(g.active, 4);
  assert.ok(!g.switchPlayer());
  g.player.hp = 0;
  g.tick();
  assert.equal(g.winner, 1);
  assert.deepEqual(g.score, [0, 1]);
  run(g, 130);
  assert.equal(g.active, 0);
  assert.ok(g.fighters.every((f) => f.hp === 100 && !f.ko));
});
test('timeout sums only surviving health and a team tie repeats the round', () => {
  const g = match();
  g.clock = 1;
  g.fighters[3].hp = 99;
  g.player.hp = 99;
  g.tick();
  assert.equal(g.winner, -1);
  assert.equal(g.cause, 'TIME UP');
  run(g, 130 + INTRO);
  assert.equal(g.round, 1);
  g.clock = 1;
  g.player.hp = 50;
  const red = g.fighters[3];
  red.x = 5.45;
  red.z = 0;
  red.state = 'hit';
  red.duration = 12;
  g.tick();
  assert.equal(g.winner, 0);
  assert.equal(red.outside, true);
});
test('seeded six-player and four-player games finish on all difficulty levels', () => {
  for (const size of [2, 3])
    for (const level of [0, 1, 2]) {
      const d = new Duel({ pair: resizeTeam(standardPair, size), level, seed: 123 + level });
      for (let t = 0; t < 29000 && d.phase !== 'result'; t++) {
        if (t % 19 === 0) d.command(t % 38 ? 'p' : 'k');
        if (t % 160 === 0) d.switchPlayer();
        d.tick(Math.sin(t * 0.12), 0.2, t % 100 > 79);
        for (const f of d.fighters)
          assert.ok(Number.isFinite(f.x + f.y + f.z + f.yaw + f.facing + f.pitch + f.hp));
      }
      assert.equal(d.phase, 'result');
      assert.equal(d.score[d.winner], 2);
    }
});
test('history keeps previous singles data and counts each completed match only once', () => {
  const h = restoreHistory(null, { wins: 7, losses: 3 });
  const d = match();
  recordMatch(h, d);
  recordMatch(h, train());
  assert.equal(h.recent.length, 0);
  assert.equal(h.modes['1:1'].wins, 7);
  d.fighters.forEach((f) => (f.x = f.team ? 0.65 : -0.65));
  d.command('p', 2);
  d.command('p');
  run(d, 25);
  assert.equal(summarize(d).damage, 5);
  d.switchPlayer();
  d.score[0] = 1;
  d.clock = 1;
  d.tick();
  run(d, 130);
  recordMatch(h, d);
  recordMatch(h, d);
  assert.equal(h.recent.length, 1);
  assert.equal(h.modes['3:3'].wins, 1);
  assert.equal(h.fighters.seoyun.wins, 1);
  assert.equal(h.fighters.rio.wins, 1);
  assert.equal(h.fighters.volt.wins, 0);
  assert.equal(h.fighters.rio.damage, 0);
  assert.equal(h.fighters.seoyun.damage, 5);
  assert.deepEqual(restoreHistory(JSON.parse(JSON.stringify(h))), h);
});
test('interpolation wraps angles via the shortest arc and respects freezes and resets', () => {
  const d = train(),
    motion = new Motion();
  assert.ok(Math.abs(Math.abs(blendAngle(Math.PI - 0.05, -Math.PI + 0.05, 0.5)) - Math.PI) < 1e-6);
  const start = d.player.x;
  motion.capture(d);
  d.tick(1, 0);
  assert.ok(d.player.x > start && d.player.x - start < roster.seoyun.pace);
  assert.equal(motion.at(d, 0.5)[0].x, (d.player.x + start) / 2);
  d.freeze = 1;
  assert.equal(motion.at(d, 0), d.fighters);
  d.reset();
  assert.equal(motion.at(d, 0.4), d.fighters);
});
test('live selection contains exactly two distinct fighters and either can be player', () => {
  assert.ok(activePair(['seoyun','kangho']));
  assert.ok(activePair(['kangho','seoyun']));
  assert.deepEqual(selectActiveFighter(0,'kangho'),['kangho','seoyun']);
  assert.deepEqual(selectActiveFighter(1,'seoyun'),['kangho','seoyun']);
  assert.ok(!activePair(['seoyun','seoyun']));
  assert.ok(!activePair(['seoyun','rio']));
  assert.ok(!activePair(resizeTeam(standardPair,2)));
  assert.throws(()=>selectActiveFighter(0,'rio'));
});

test('both selectable fighters chain the same three fast inputs into their own finishers', () => {
  for (const pair of [standardPair, [...standardPair].reverse()]) {
    const style = roster[pair[0]];
    assert.deepEqual(style.combos.map(([seq]) => seq), ['pkk', 'pkp', 'ppk']);
    for (const [seq, name] of style.combos) {
      const hits = [];
      const d = train(...pair, (event, id, data) => { if (event === 'hit') hits.push(data); });
      for (const key of seq) d.command(key);
      run(d, 120);
      assert.equal(hits.length, 3);
      assert.equal(hits[2].technique, name);
      assert.equal(d.best, 3);
    }
  }
});

test('a fresh guard counters once while a continuously held guard only blocks', () => {
  for (const pair of [standardPair, [...standardPair].reverse()]) {
    for (const timed of [true, false]) {
      const counters = [];
      const d = train(...pair, (event, id) => { if (event === 'counter') counters.push(id); });
      d.command('p', 1);
      run(d, 6, !timed);
      run(d, 65, true);
      assert.deepEqual(counters, timed ? [0] : []);
      assert.equal(d.player.hp, 100);
      assert.equal(d.fighters[1].hp, timed ? 100 - roster[pair[0]].moves.counter.damage : 100);
    }
  }
});
