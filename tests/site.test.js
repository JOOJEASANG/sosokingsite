import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Duel } from '../public/src/combat.js';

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

test('main page uses the illustrated renderer without loading any 3D character or puppet assets', () => {
  const html=readFileSync('public/index.html','utf8');
  const view=readFileSync('public/src/view.js','utf8');
  const main=readFileSync('public/src/main.js','utf8');
  assert.ok(!html.includes('data-size="2"')&&!html.includes('data-size="3"'));
  assert.ok(view.includes('new IllustrationRenderer'));
  assert.ok(!view.includes('FighterRig'));
  assert.ok(!main.includes('illustrationMode'));
  for(const name of ['rig.js','piece.js','martial.js','toon.js','animation-rig.js','animation-lab.js'])
    assert.ok(!existsSync('public/src/'+name),name);
});
test('fast keyboard input across a single rendered frame queues all three strokes', () => {
  const d = new Duel({ practice: true });
  for (const key of 'ppk') d.command(key);
  for (let t = 0; t < 75; t++) d.tick();
  assert.equal(d.best, 3);
  assert.equal(d.fighters[1].hp, 73);
});
