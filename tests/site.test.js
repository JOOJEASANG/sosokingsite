import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as T from '../public/vendor/three.module.min.js';
import { FighterRig } from '../public/src/rig.js';
import { Duel, MOVES } from '../public/src/combat.js';

test('Hosting serves the local game without a Firebase SDK or external asset requests', () => {
  const { hosting } = JSON.parse(readFileSync('firebase.json', 'utf8'));
  const target = JSON.parse(readFileSync('.firebaserc', 'utf8')).projects.default;
  assert.match(target, /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/);
  assert.equal(hosting.public, 'public');
  const html = readFileSync('public/index.html', 'utf8');
  const css = readFileSync('public/style.css', 'utf8');
  for (const ref of [...html.matchAll(/(?:src|href)="([^"#][^"]*)"/g), ...css.matchAll(/url\(([^)]+)\)/g)]) {
    assert.ok(!ref[1].includes('://'));
    assert.ok(statSync(join('public', ref[1])).size > 0, ref[1]);
  }
  const ids = Array.from(html.matchAll(/\bid="([^"]+)"/g), (m) => m[1]);
  assert.equal(ids.length, new Set(ids).size);
  for (const match of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(match[1]));
});

test('both 3D rigs have finite joints in every attack, dodge and fall', () => {
  const scene = new T.Scene();
  const rigs = [0, 1].map((id) => new FighterRig(scene, id));
  const d = new Duel({ practice: true });
  for (const f of d.fighters) {
    const r = rigs[f.id];
    for (const move of [...Object.values(MOVES), null]) {
      f.move = move;
      f.duration = move?.total || 25;
      for (f.frame = 0; f.frame <= f.duration; f.frame += 2) {
        f.state = move ? 'attack' : f.frame < 10 ? 'slip' : 'lose';
        r.pose(f, f.frame);
        r.group.updateMatrixWorld(true);
        r.group.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
        assert.ok(r.headPoint.toArray().every(Number.isFinite));
      }
    }
  }
});
test('fast keyboard input across a single rendered frame queues all three strokes', () => {
  const d = new Duel({ practice: true });
  for (const key of 'ppk') d.command(key);
  for (let t = 0; t < 75; t++) d.tick();
  assert.equal(d.best, 3);
  assert.equal(d.fighters[1].hp, 73);
});
