import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {EXPEDITION_TIERS, biomes, campaignPosition} from '../src/game.js';
import {TOWNS, placeArt, townLines, townsReached} from '../src/worldTowns.js';
import {CHART_HEIGHT, CHART_WIDTH, boatScene, sailsNow, seaChartView} from '../src/seaChart.js';
import {STORY_KEY, carryStory, forgetStory, islandKnown, markIsland, markStory, storySeen} from '../src/storyMarker.js';

const require = createRequire(import.meta.url);
async function load(path, name = 'default') {
  const built = await build({entryPoints: [fileURLToPath(new URL(path, import.meta.url))], bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
    external: ['react', 'react/jsx-runtime'], loader: {'.css': 'empty', '.webp': 'dataurl'}});
  const module = {exports: {}};
  new Function('require', 'module', 'exports', built.outputFiles[0].text)(require, module, module.exports);
  return module.exports[name];
}
const store = (value = {}) => { const data = {[STORY_KEY]: JSON.stringify(value)}; return {data, getItem: key => data[key] ?? null, setItem: (key, text) => { data[key] = text; }, removeItem: key => { delete data[key]; }}; };

test('every region has its own town, townsperson, special place and picture', () => {
  assert.equal(TOWNS.length, biomes.length);
  for (const key of ['town', 'person', 'first', 'after', 'special', 'about']) assert.equal(new Set(TOWNS.map(town => town[key])).size, 20, key);
  TOWNS.forEach((town, index) => {
    assert.ok(town.role && town.hello.length, town.town);
    assert.ok(existsSync(fileURLToPath(new URL('../public/' + placeArt(index), import.meta.url))), placeArt(index));
  });
  assert.ok(existsSync(fileURLToPath(new URL('../public/' + placeArt('boat'), import.meta.url))));
});

test('a townsperson greets a newcomer, and speaks of the guardian only once it has fallen', () => {
  TOWNS.forEach((town, index) => {
    const start = index * 50 + 1;
    assert.equal(townLines(index, start)[0], town.first);
    assert.ok(!townLines(index, start + 49).includes(town.after), town.town);
    assert.equal(townLines(index, start + 50)[0], town.after);
    assert.equal(townLines(index, start + 1000)[0], town.after);
  });
});

test('towns open with their region and never close again', () => {
  for (const [stage, count] of [[1, 1], [50, 1], [51, 2], [951, 20], [1001, 20], [10001, 20]]) assert.equal(townsReached(stage).length, count, 'stage ' + stage);
});

test('islands open exactly when tiers do', () => {
  for (const stage of [1, 999, 1000, 1001, 2000, 2001, 4512, 9001, 10000, 10001]) {
    const islands = seaChartView(stage);
    assert.deepEqual(islands.map(island => island.open), EXPEDITION_TIERS.map(tier => stage >= tier.min), 'stage ' + stage);
    assert.deepEqual(islands.filter(island => island.here).map(island => island.index), [campaignPosition(stage).tierIndex]);
    for (const island of islands) assert.ok(island.x > 24 && island.x < CHART_WIDTH - 24 && island.y > 24 && island.y < CHART_HEIGHT - 24);
  }
  assert.equal(seaChartView(10001).at(-1).cleared, 1000);
});

test('the boat sails once for each new island, and never for a save that was already there', () => {
  assert.equal(sailsNow(null, 4512), false);
  assert.equal(sailsNow(0, 1000), false);
  assert.equal(sailsNow(0, 1001), true);
  assert.equal(sailsNow(1, 1001), false);
  assert.equal(sailsNow(0, 4512), false);
  assert.equal(sailsNow(4, 1), false);
  assert.equal(sailsNow(9, 10001), false);
  for (let tier = 1; tier < 10; tier += 1) assert.equal(boatScene(tier).lines.flat().every(text => typeof text === 'string'), true);
  assert.equal(new Set(EXPEDITION_TIERS.slice(1).map((_, index) => boatScene(index + 1).lines[2][1])).size, 9);
});

test('the island mark belongs to one campaign and leaves with it', () => {
  const storage = store();
  markStory(storage, 'guest', 4);
  markIsland(storage, 'guest', 2);
  assert.equal(islandKnown(storage), 2);
  assert.equal(islandKnown(storage, 'a1'), null);
  carryStory(storage, 'guest', 'a1');
  assert.equal(islandKnown(storage, 'a1'), 2);
  assert.equal(storySeen(storage, 'a1'), 4);
  forgetStory(storage, 'a1');
  assert.equal(islandKnown(storage, 'a1'), null);
  // A save without the story keeps its island too, and gains no locks from it.
  const older = store();
  markIsland(older, 'guest', 3);
  carryStory(older, 'guest', 'a1');
  assert.equal(islandKnown(older, 'a1'), 3);
  assert.equal(storySeen(older, 'a1'), null);
  forgetStory(older);
  assert.equal(islandKnown(older), null);
});

test('the town, sea chart and boat scene draw at every point in the campaign', async () => {
  const [Townsperson, SeaChart, BoatScene] = [await load('../src/Townsperson.jsx'), await load('../src/SeaChart.jsx'), await load('../src/WorldStory.jsx', 'BoatScene')];
  for (const stage of [1, 51, 1000, 1001, 10001]) {
    const {biome} = campaignPosition(stage);
    const html = renderToStaticMarkup(React.createElement(Townsperson, {save: {stage}, region: biome, commit() {}}));
    assert.ok(html.includes(TOWNS[biome].person));
    assert.equal((html.match(/<option/g) || []).length, stage === 1 ? 0 : townsReached(stage).length);
    const chart = renderToStaticMarkup(React.createElement(SeaChart, {stage, onClose() {}, onExplore() {}}));
    assert.equal((chart.match(/You are here/g) || []).length, 1);
    assert.equal((chart.match(/Not reached yet/g) || []).length, EXPEDITION_TIERS.filter(tier => stage < tier.min).length);
  }
  for (let tier = 1; tier < 10; tier += 1) assert.ok(renderToStaticMarkup(React.createElement(BoatScene, {tier, onDone() {}})).includes(EXPEDITION_TIERS[tier].title));
});
