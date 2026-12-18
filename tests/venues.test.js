import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as T from '../public/vendor/three.module.min.js';
import { Duel, EDGE } from '../public/src/combat.js';
import { FighterRig } from '../public/src/rig.js';
import { venues, venueList, venueFor } from '../public/src/venues.js';
import { lineup, resizeTeam, standardPair, notation } from '../public/src/roster.js';
import { restoreHistory, recordMatch } from '../public/src/records.js';

function frames(d, n) {
  for (let i = 0; i < n; i++) d.tick();
}
function demonstrate(d, keys) {
  let next = 6;
  const queue = [...keys];
  for (let t = 0; t < 122; t++) {
    if (queue.length && d.ticks >= next) {
      d.command(queue.shift());
      next += 10;
    }
    d.tick();
  }
}

test('three local backgrounds and a safe default for stale venue preferences', () => {
  assert.equal(venueList.length, 3);
  assert.equal(new Set(venueList.map((v) => v.image)).size, 3);
  for (const v of venueList) {
    const bytes = readFileSync('public/assets/' + v.image);
    assert.equal(bytes.toString('ascii', 8, 12), 'WEBP');
    assert.ok(bytes.length > 50000 && bytes.length < 750000);
  }
  assert.equal(EDGE, venues.seoul.edge);
  for (const invalid of [undefined, null, 'constructor', '__proto__', 'outside', {}]) {
    assert.equal(venueFor(invalid), venues.seoul);
  }
});

test('the same kick is a ring-out only on the short dock', () => {
  for (const v of venueList) {
    const d = new Duel({ practice: true, venue: v.id });
    d.player.x = 1.6;
    d.fighters[1].x = 3.13;
    d.command('k');
    d.command('k');
    frames(d, 65);
    assert.equal(d.cause, v.id === 'port' ? 'RING OUT' : '');
    assert.ok(d.fighters[1].hp > 0);
    assert.equal(d.startWallDrill(), v.wall);
    d.reset();
    assert.equal(d.venue, v);
  }
});

test('all fighters can launch and land two air attacks in every venue', () => {
  assert.equal(notation('epk'), 'E S D');
  for (const v of venueList)
    for (const x of lineup)
      for (const y of lineup) {
        const events = [];
        const game = new Duel({
          practice: true,
          pair: [x, y],
          venue: v.id,
          emit: (e, id, data) => {
            if (e === 'hit') events.push(data);
          },
        });
        demonstrate(game, 'epk');
        assert.equal(game.best, 3);
        assert.equal(events[0].launch, true);
        assert.deepEqual(
          events.map((h) => h.air),
          [false, true, true],
        );
        assert.equal(events.at(-1).finisher, true);
        assert.equal(game.totals[0].damage, 23);
      }
});

test('a held guard stops a launcher and its air extensions', () => {
  const hits = [];
  const d = new Duel({
    practice: true,
    emit: (e, id, data) => {
      if (e === 'hit') hits.push(data);
    },
  });
  for (const key of 'epk') d.command(key, 1);
  for (let i = 0; i < 120; i++) d.tick(0, 0, true);
  assert.equal(d.player.hp, 100);
  assert.equal(hits.length, 0);
  assert.ok(d.totals[0].blocks >= 1);
  assert.equal(d.fighters[1].combo, 0);
});

test('all six can follow the wall rebound once, with no ring-out', () => {
  for (const id of lineup) {
    let rebounds = 0;
    const d = new Duel({
      practice: true,
      venue: 'dojo',
      pair: [id, 'raze'],
      emit: (e) => {
        if (e === 'wall') rebounds++;
      },
    });
    d.startWallDrill();
    demonstrate(d, 'epkp');
    assert.equal(rebounds, 1);
    assert.equal(d.best, 4);
    assert.equal(d.phase, 'fight');
    assert.equal(d.fighters[1].outside, false);
    assert.ok(d.fighters.every((f) => Math.hypot(f.x, f.z) < d.edge));
  }
});
test('a judo throw into the rail lands without dropping the defender through the stage', () => {
  const d = new Duel({ practice: true, venue: 'dojo', pair: ['kangho', 'rio'] });
  d.player.x = -d.edge + 0.65;
  d.fighters[1].x = d.player.x + 1.1;
  d.command('k');
  for (let i = 0; i < 98; i++) {
    d.tick();
    assert.ok(d.fighters.every((f) => Math.hypot(f.x, f.z) < d.edge && !f.outside));
  }
  assert.equal(d.totals[0].hits, 1);
  assert.equal(d.fighters[1].hp, 81);
});
test('dash requires two aligned taps within its window and stays inside the boundary', () => {
  const d = new Duel({ practice: true, venue: 'port' });
  assert.equal(d.tap(-1, 0), false);
  frames(d, 18);
  assert.equal(d.tap(-1, 0), false);
  assert.equal(d.tap(0, 1), false);
  assert.equal(d.tap(0, 1), true);
  frames(d, 13);
  assert.ok(d.player.z > 1.1);
  assert.equal(d.tap(0, 1), false);
  assert.equal(d.tap(0, 1), false);
  frames(d, 28);
  d.player.x = 0;
  d.player.z = d.edge - 0.38;
  d.tap(0, 1);
  d.tap(0, 1);
  frames(d, 18);
  assert.ok(d.player.z < d.edge && !d.player.ko);
  d.reset();
  assert.equal(d.tap(0, 1), false);
  const team = new Duel({ pair: resizeTeam(standardPair, 2) });
  team.phase = 'fight';
  assert.equal(team.tap(1, 0), false);
  team.switchPlayer();
  assert.equal(team.tap(1, 0), false);
});

test('the body and all the joints stay finite through rising strikes, landings and dashes', () => {
  for (const id of lineup) {
    const d = new Duel({ practice: true, pair: [id, id] });
    const rigs = d.fighters.map((f) => new FighterRig(new T.Scene(), f.id, id));
    for (const k of 'epk') d.command(k);
    for (let i = 0; i < 137; i++) {
      if (i === 107) {
        d.tap(0, -1);
        d.tap(0, -1);
      }
      d.tick();
      for (const f of d.fighters) {
        const r = rigs[f.id];
        r.pose(f, d.ticks);
        r.group.updateMatrixWorld(true);
        r.group.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
      }
    }
  }
});
test('venue records migrate singles and team stats once and ignore drills', () => {
  const history = restoreHistory({ modes: { '1:1': { wins: 3, blocks: 4 }, '2:2': { losses: 2, best: 5 } } });
  assert.equal(history.venues.seoul.wins, 3);
  assert.equal(history.venues.seoul.losses, 2);
  assert.equal(history.venues.seoul.best, 5);
  const d = new Duel({ venue: 'dojo', pair: resizeTeam(standardPair, 3) });
  d.phase = 'result';
  d.winner = 0;
  recordMatch(history, d);
  recordMatch(history, d);
  recordMatch(history, new Duel({ practice: true, venue: 'port' }));
  const next = restoreHistory(JSON.parse(JSON.stringify(history)));
  assert.equal(next.venues.dojo.wins, 1);
  assert.equal(next.venues.port.wins, 0);
  assert.equal(next.venues.seoul.wins, 3);
  assert.equal(next.recent[0].venue, 'dojo');
});
