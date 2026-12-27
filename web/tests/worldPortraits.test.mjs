import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {species} from '../src/game.js';
import {WORLD_PORTRAIT_IDS, worldPortrait} from '../src/worldPortraits.js';

test('every World portrait belongs to a Web species and every picture is used', () => {
  const known = new Set(species.map(entry => entry.id));
  assert.ok(WORLD_PORTRAIT_IDS.every(id => known.has(id)));
  const files = readdirSync(new URL('../public/art/world/', import.meta.url)).sort();
  assert.deepEqual(WORLD_PORTRAIT_IDS.map(id => worldPortrait(id).split('/').pop()).sort(), files);
  assert.equal(worldPortrait('not-a-species'), null);
});
