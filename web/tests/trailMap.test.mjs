import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {EXPEDITION_TIERS, biomes, encounters, newSave} from '../src/game.js';
import {HUBS, OUTPOST_NAV, hubEntry, hubFor, pageOnShow} from '../src/outpostNavigation.js';
import {hubReady, readyMarks} from '../src/railReady.js';
import {storyLock} from '../src/placeOpenings.js';
import {placeOpening} from '../src/placeOpenings.js';
import {MAP_HEIGHT, MAP_WIDTH, REGION_COLOURS, TRAIL_POINTS, trailMapView} from '../src/trailMap.js';
import {expeditionMapRegions} from '../src/expeditionWorldMap.js';
import {outpostReadiness} from '../src/outpostReadiness.js';
import {loginRewardView} from '../src/dailyLogin.js';
import {journeyView} from '../src/journey.js';
import {weeklyView} from '../src/weeklyContracts.js';
import {outpostView} from '../src/outpostView.js';

const require = createRequire(import.meta.url);
const now = Date.UTC(2026, 11, 24, 1, 0, 0);
async function loadComponent(path) {
  const built = await build({
    entryPoints: [fileURLToPath(new URL(path, import.meta.url))],
    bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic',
    external: ['react', 'react/jsx-runtime'], loader: {'.css': 'empty', '.webp': 'dataurl'},
  });
  const module = {exports: {}};
  new Function('require', 'module', 'exports', built.outputFiles[0].text)(require, module, module.exports);
  return module.exports.default;
}
const at = stage => ({...newSave(now), stage});
const page = await loadComponent('../src/TrailMapPage.jsx');
const render = save => renderToStaticMarkup(React.createElement(page, {
  save, now, party: save.dinos.filter(dino => dino.owned).slice(0, 3), preparing: false, onFight() {}, onNavigate() {},
}));

test('the map screen offers a fight and four places at every point in the campaign', () => {
  for (const stage of [1, 38, 50, 51, 1000, 1001, 4512, 10000, 10001]) {
    const html = render(at(stage));
    const buttons = html.match(/<button/g);
    assert.equal(buttons.length, 5, 'stage ' + stage);
    assert.doesNotMatch(html, /<(a|input|select|summary) /);
    assert.match(html, stage > encounters.length ? /Revisit the trail/ : /Fight stage/);
  }
});

test('Outpost and Sanctuary stay open for every save because the game does not gate them', () => {
  for (const stage of [1, 2, 51, 10001]) {
    const view = trailMapView(at(stage));
    assert.equal(view.outpost.open, true);
    assert.equal(view.sanctuary.open, true);
  }
});

test('the next region uses the same opening stage as the expedition screen', () => {
  for (const stage of [1, 50, 51, 999, 1000, 1001, 9950]) {
    const save = at(stage), view = trailMapView(save);
    const opens = view.region.last + 1;
    assert.equal(view.next.open, false);
    assert.equal(view.next.note, 'Opens at stage ' + opens.toLocaleString('en-AU'));
    const tier = Math.floor((opens - 1) / 1000), index = Math.floor(((opens - 1) % 1000) / 50);
    assert.equal(expeditionMapRegions(at(opens - 1), tier)[index].unlocked, false);
    assert.equal(expeditionMapRegions(at(opens), tier)[index].unlocked, true);
    assert.equal(view.next.name, index ? biomes[index].name : EXPEDITION_TIERS[tier].title);
    assert.equal(view.nextIsland, index === 0);
  }
  assert.equal(trailMapView(at(9951)).next, null);
});

test('a locked place says when it opens and opens on that exact stage', () => {
  assert.deepEqual(placeOpening('outpost', {stage: 11}, {stage: 12}), {id: 'outpost', name: 'Outpost', open: false, note: 'Opens at stage 12'});
  assert.deepEqual(placeOpening('outpost', {stage: 12}, {stage: 12}), {id: 'outpost', name: 'Outpost', open: true, note: ''});
});

test('the trail holds all fifty stages of the region and marks progress', () => {
  const view = trailMapView(at(38));
  assert.equal(view.stages.length, 50);
  assert.equal(view.stages.filter(stage => stage.state === 'cleared').length, 37);
  assert.deepEqual(view.stages.filter(stage => stage.state === 'current').map(stage => stage.number), [38]);
  assert.deepEqual(view.stages.filter(stage => stage.landmark).map(stage => stage.number), [10, 20, 30, 40, 50]);
  assert.equal(trailMapView(at(10001)).stages.every(stage => stage.state === 'cleared'), true);
  for (const [index, point] of TRAIL_POINTS.entries()) {
    assert.ok(point.x > 0 && point.x < MAP_WIDTH && point.y > 0 && point.y < MAP_HEIGHT);
    if (index) assert.ok(Math.hypot(point.x - TRAIL_POINTS[index - 1].x, point.y - TRAIL_POINTS[index - 1].y) > 8.5, 'stages overlap at ' + index);
  }
});

test('every region has its own colours for the shared map', () => {
  assert.deepEqual(Object.keys(REGION_COLOURS), biomes.map(biome => biome.id));
  assert.equal(new Set(Object.values(REGION_COLOURS).map(String)).size, biomes.length);
  assert.ok(Object.values(REGION_COLOURS).flat().every(colour => /^#[0-9a-f]{6}$/.test(colour)));
});

test('every screen keeps a place in the menu, and five hubs hold all but help and the account pages', () => {
  const ids = OUTPOST_NAV.flatMap(group => group.items).map(item => item[0]);
  const before = ['world', 'operations', 'rift', 'training', 'camp', 'contracts', 'resources', 'dungeons', 'hunts', 'roster', 'codex', 'growth', 'equipment', 'hatchery', 'talents', 'community', 'profile', 'journal', 'mutations', 'genetics', 'forge', 'legacy'];
  assert.deepEqual([...ids].sort(), ['overview', 'outpost', 'season', 'quests', 'help', ...before].sort());
  assert.deepEqual(HUBS.map(hub => hub.label), ['World', 'Quests', 'Pack', 'Town & Home', 'Challenges']);
  assert.deepEqual(ids.filter(id => !hubFor(id)), ['help', 'community', 'profile', 'legacy']);
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  for (const id of ids) if (id !== 'season') assert.ok(app.includes(`tab==="${id}"&&<`), id + ' has a screen');
});

test('a hub opens with its first place, and Quests always has Season Zero', () => {
  const opens = stage => HUBS.filter(hub => !hubEntry(hub, key => storyLock(key, stage)).lock).map(hub => hub.id);
  assert.deepEqual(opens(1), ['world', 'quests']);
  assert.deepEqual(opens(2), ['world', 'quests', 'pack']);
  assert.deepEqual(opens(6), ['world', 'quests', 'pack', 'town']);
  assert.deepEqual(opens(11), HUBS.map(hub => hub.id));
  const quests = HUBS[1];
  assert.equal(hubEntry(quests, key => storyLock(key, 1)).target, 'season');
  assert.equal(hubEntry(quests, null).target, 'journal');
  assert.equal(pageOnShow('operations', undefined, null), 'operations');
  assert.equal(pageOnShow('operations', 'season', null), 'season');
  assert.equal(pageOnShow('operations', undefined, key => storyLock(key, 1)), 'season');
  assert.equal(hubReady(HUBS[3], {camp: '2', outpost: '3'}), '5');
  assert.equal(hubReady(HUBS[3], {camp: '9+'}), '9+');
  assert.equal(hubReady(HUBS[3], null), '');
  assert.deepEqual(Object.keys(readyMarks(at(38), now).hubs), HUBS.map(hub => hub.id));
});

test('Outpost counts match the figures its tabs showed before', () => {
  for (const save of [at(1), at(38), at(4512)]) {
    const view = outpostView(save, now);
    assert.deepEqual(outpostReadiness(save, now), {
      rewards: view.readyContracts + Number(loginRewardView(save, now).ready) + journeyView(save).ready.length + weeklyView(save, now).ready,
      supplies: Number(view.hasSupplies) + Number(!view.restDisabled) + Number(!view.brewDisabled),
    });
  }
});

test('opening the map does not change the save', () => {
  const save = at(163), before = JSON.stringify(save);
  render(save);
  assert.equal(JSON.stringify(save), before);
});
