import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {art, encounters, newSave, recruitCost, species} from '../src/game.js';
import {OUTPOST_NAV} from '../src/outpostNavigation.js';
import {STORY_OPENINGS, storyLock} from '../src/placeOpenings.js';
import {CHAPTERS, SCENES, dueScenes, foundPages, nextRepair, sceneOpens} from '../src/outpostStory.js';
import {STORY_KEY, carryStory, forgetStory, markNote, markStory, noteSeen, storySeen} from '../src/storyMarker.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {commitGuestImport} from '../src/saveTransfer.js';
import {adoptMatchingCloud, loadCloudOnDevice} from '../src/cloudConflictClient.js';
import {recruitDinosaur} from '../src/recruitment.js';
import {trailMapView} from '../src/trailMap.js';
import {createBattle, advanceBattle} from '../src/combatV2.js';
import {awardCampaignVictory} from '../src/equipment.js';
import {trainGrowth} from '../src/growthActions.js';

const require = createRequire(import.meta.url);
class Storage {
  data = new Map();
  getItem(key) { return this.data.get(key) ?? null; }
  setItem(key, value) { this.data.set(key, String(value)); }
  removeItem(key) { this.data.delete(key); }
  get length() { return this.data.size; }
  key(index) { return [...this.data.keys()][index] ?? null; }
}
async function load(path) {
  const built = await build({entryPoints: [fileURLToPath(new URL(path, import.meta.url))], bundle: true, platform: 'node', format: 'cjs', write: false, jsx: 'automatic', external: ['react', 'react/jsx-runtime'], loader: {'.css': 'empty', '.webp': 'dataurl'}});
  const module = {exports: {}};
  new Function('require', 'module', 'exports', built.outputFiles[0].text)(require, module, module.exports);
  return module.exports;
}
const at = stage => ({...newSave(), stage});
const gateAt = stage => key => storyLock(key, stage);

test('places open at the approved stages and nothing else is locked', () => {
  const plan = {1: ['roster'], 5: ['outpost', 'journal'], 10: ['camp', 'dungeons'], 18: ['equipment'], 25: ['growth', 'talents', 'training'], 35: ['operations'], 50: ['hatchery'], 75: ['contracts'], 100: ['genetics', 'mutations']};
  const ids = OUTPOST_NAV.flatMap(group => group.items).map(item => item[0]);
  for (const [clear, places] of Object.entries(plan)) for (const id of places) {
    assert.ok(ids.includes(id), id);
    assert.equal(storyLock(id, Number(clear)).clear, Number(clear));
    assert.equal(storyLock(id, Number(clear) + 1), null);
  }
  const planned = Object.values(plan).flat();
  assert.deepEqual(Object.keys(STORY_OPENINGS).sort(), planned.sort());
  for (const id of [...ids.filter(id => !planned.includes(id)), 'legacy', 'season', 'community', 'codex', 'world', 'overview', 'resources:bones', 'events']) assert.equal(storyLock(id, 1), null, id);
});

test('links to part of a screen follow the lock on that screen', () => {
  for (const [key, id] of [['growth:rex', 'growth'], ['genetics:x', 'genetics'], ['roster:missions', 'roster'], ['facilities', 'camp'], ['milestones', 'journal'], ['ranger', 'journal']])
    assert.equal(storyLock(key, 1).clear, STORY_OPENINGS[id][1]);
  assert.match(storyLock('growth', 5).message, /Sanctuary/);
});

test('every scene is in order, has art that exists, and opens what the rules say', () => {
  assert.deepEqual([...new Set(SCENES.map(scene => scene.chapter))], [1, 2, 3, 4, 5]);
  assert.equal(CHAPTERS.length, 5);
  const known = new Set(species.map(entry => entry.id));
  for (const [index, scene] of SCENES.entries()) {
    if (index) assert.ok(scene.clear > SCENES[index - 1].clear);
    assert.ok(existsSync(new URL('../public/' + art.biome[scene.biome].slice(2), import.meta.url)));
    assert.ok(scene.cast.every(id => known.has(id)));
    assert.equal(Boolean(scene.repair), sceneOpens(scene).length > 0);
    if (scene.action.tab) assert.equal(storyLock(scene.action.tab, scene.clear + 1), null, scene.title);
  }
  const opened = SCENES.flatMap(sceneOpens);
  assert.deepEqual(opened.sort(), Object.values(STORY_OPENINGS).map(([name]) => name).sort());
  // The bosses the story names are the ones on those stages.
  for (const [stage, name] of [[10, 'alpha carnotaurus'], [20, 'grove guardian'], [50, 'prime giganotosaurus'], [100, 'ember tyrant rex'], [150, 'abyssal deinosuchus']])
    assert.equal(encounters[stage - 1].enemy.toLowerCase(), name);
});

test('scenes arrive after the stage is cleared, once each', () => {
  assert.deepEqual(dueScenes(0, 1).map(scene => scene.clear), [0]);
  assert.deepEqual(dueScenes(1, 1), []);
  assert.deepEqual(dueScenes(1, 2).map(scene => scene.clear), [1]);
  assert.deepEqual(dueScenes(2, 11).map(scene => scene.clear), [5, 10]);
  assert.deepEqual(dueScenes(SCENES.length, 10001), []);
  assert.equal(foundPages(5).length, 0);
  assert.equal(foundPages(6).length, 1);
  assert.equal(foundPages(151).length, 9);
  assert.deepEqual(nextRepair(3), {clear: 5, repair: 'The main cabin', opens: ['Outpost', 'Journey']});
  assert.equal(nextRepair(101), null);
});

test('only a brand-new game is marked, and its save is unchanged by the story', () => {
  const fresh = new Storage();
  const loaded = loadDeviceSave(fresh, 'save', 1_800_000_000_000);
  assert.equal(storySeen(fresh), 0);
  assert.deepEqual(loaded.save, newSave(1_800_000_000_000));
  for (const stage of [1, 3, 800]) {
    const old = new Storage();
    old.setItem('save', JSON.stringify(at(stage)));
    loadDeviceSave(old, 'save');
    assert.equal(storySeen(old), null);
  }
  const damaged = new Storage();
  damaged.setItem('save', '{broken');
  loadDeviceSave(damaged, 'save');
  assert.equal(storySeen(damaged), null);
  const blocked = {getItem: () => null, setItem() { throw Error('full'); }, removeItem() {}};
  assert.equal(loadDeviceSave(blocked, 'save').recovery, null);
  assert.equal(storySeen(blocked), null);
  for (const bad of ['null', '[]', 'x', '{"guest":"1"}', '{"guest":-1}']) { const store = new Storage(); store.setItem(STORY_KEY, bad); assert.equal(storySeen(store), null); }
});

test('importing another campaign opens everything', async () => {
  const storage = new Storage();
  loadDeviceSave(storage, 'save');
  storage.setItem('save', JSON.stringify(at(2)));
  await commitGuestImport(storage, 'save', at(3));
  assert.equal(storySeen(storage), null);
});

test('the story follows its own campaign into an account and never reaches another', async () => {
  const storage = new Storage();
  markStory(storage, 'guest', 3);
  carryStory(storage, null, 'player-1');
  assert.equal(storySeen(storage, 'player-1'), 3);
  forgetStory(storage);
  carryStory(storage, null, 'player-1');
  assert.equal(storySeen(storage, 'player-1'), null);
  markNote(storage);
  assert.equal(noteSeen(storage), true);
  assert.equal(noteSeen(null), true);

  const nothing = () => {};
  const context = (choice, store) => ({user: {id: 'player-1'}, cloudRecord: {data: at(4), revision: 2}, save: at(4), recovery: null, restorePhase: {current: 'idle'}, revision: {}, lastPayload: {}, queue: {}, connectedRef: {}, campaignOwner: {current: null},
    saveGuard: {write: async () => ({ok: true})}, storage: () => store, label: () => 'x', latestSave: () => at(4), syncChoice: () => choice, rememberBase: nothing, holdCloudRecord: nothing, refreshRecord: async () => {}, request: async () => ({devices: []}),
    setConnected: nothing, setSync: nothing, setChoiceNotice: nothing, setError: nothing, setOpen: nothing, setSave: nothing, setLastSynced: nothing, needsConfirmation: () => false});
  const same = new Storage();
  markStory(same, 'guest', 2);
  assert.equal(await adoptMatchingCloud(context('adopt', same)), true);
  assert.equal(storySeen(same, 'player-1'), 2);
  const other = new Storage();
  markStory(other, 'guest', 2);
  assert.equal(await loadCloudOnDevice(context('continue', other)), true);
  assert.equal(storySeen(other, 'player-1'), null, 'an existing account save stays open');
  assert.equal(storySeen(other, 'guest'), 2, 'the device game keeps its own story');
});

test('the map shows locks only when a story campaign passes them', () => {
  assert.equal(trailMapView(at(1)).sanctuary.open, true);
  const view = trailMapView(at(1), gateAt(1));
  assert.deepEqual([view.sanctuary.open, view.sanctuary.note], [false, 'Clear stage 1']);
  assert.deepEqual([view.outpost.open, view.outpost.note], [false, 'Clear stage 5']);
  assert.equal(trailMapView(at(6), gateAt(6)).outpost.open, true);
});

test('scenes and the journal draw, and an existing save sees no locks', async () => {
  const {default: Story, StoryScene} = await load('../src/OutpostStory.jsx');
  for (const scene of SCENES) {
    const html = renderToStaticMarkup(React.createElement(StoryScene, {scene, onDone() {}, onSkip() {}, onAction() {}}));
    assert.ok(html.includes(scene.title) && html.includes(scene.action.label));
  }
  assert.equal(renderToStaticMarkup(React.createElement(Story, {save: at(1), tab: 'overview', combat: null, onGate() {}})), '');
  const {default: Journal} = await load('../src/RangerJournal.jsx');
  const html = renderToStaticMarkup(React.createElement(Journal, {save: at(11)}));
  assert.match(html, /2 of 9 pages found/);
  assert.match(html, /Clear stage 18/);
});

test('start-up code writes the same mark the story reads', () => {
  const source = readFileSync(new URL('../src/deviceSaveRecovery.js', import.meta.url), 'utf8');
  assert.ok(source.includes(`"${STORY_KEY}"`));
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /import .* from ["']\.\/(outpostStory|storyMarker|placeOpenings)/);
});

test('a new player can recruit after stage 1 and reach stage 101 using only what is open', () => {
  let state = 91;
  const random = () => (state = state * 16807 % 2147483647) / 2147483647;
  let save = newSave(), losses = 0;
  while (save.stage <= 101) {
    const encounter = encounters[save.stage - 1];
    let battle = createBattle(encounter, save.active.map(id => save.dinos.find(dino => dino.id === id)), save);
    for (let turn = 0; !battle.ended && turn < 400; turn++) battle = advanceBattle(battle, encounter, random);
    if (battle.victory) {
      save = awardCampaignVictory(save, encounter, battle, [], Date.now());
      if (save.stage === 2) {
        assert.ok(save.bones >= recruitCost(species.find(entry => entry.id === 'comps')));
        const recruited = recruitDinosaur(save, 'comps');
        assert.equal(recruited.ok, true);
        save = recruited.save;
      }
      continue;
    }
    assert.ok(++losses < 60, 'stuck at stage ' + save.stage);
    // Lose, then grow the pack in the Sanctuary, which is open from stage 1.
    assert.equal(storyLock('roster', save.stage), null);
    for (let step = 0; step < 3; step++) for (const id of save.active) { const grown = trainGrowth(save, id); if (grown.ok) save = grown.save; }
  }
});
