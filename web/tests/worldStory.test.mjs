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
import {CHAPTERS, SCENES, SPEAKERS, dueScenes, readScenes, sceneOpens, turns} from '../src/worldStory.js';
import {foeLine, storyArt, storyFoe} from '../src/storyFoes.js';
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
  const plan = {1: ['roster'], 5: ['outpost', 'journal'], 10: ['camp', 'dungeons', 'quests'], 18: ['equipment'], 25: ['growth', 'talents', 'training'], 35: ['operations'], 50: ['hatchery'], 75: ['contracts'], 100: ['genetics', 'mutations']};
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
  for (const [key, id] of [['growth:rex', 'growth'], ['genetics:x', 'genetics'], ['roster:missions', 'roster'], ['facilities', 'camp'], ['milestones', 'journal'], ['story', 'journal']])
    assert.equal(storyLock(key, 1).clear, STORY_OPENINGS[id][1]);
  assert.match(storyLock('growth', 5).message, /Sanctuary/);
});

const picture = name => assert.ok(existsSync(new URL('../public/' + storyArt(name).slice(2), import.meta.url)), name);

test('the scenes arrive at the approved stages, with known speakers and art that exists', () => {
  assert.deepEqual(SCENES.map(scene => scene.clear), [0, 1, 5, 10, 15, 18, 25, 30, 35, 44, 45, 50, 60, 65, 75, 85, 94, 95, 100, 105, 110, 115, 120]);
  assert.deepEqual([...new Set(SCENES.map(scene => scene.chapter))], [1, 2, 3]);
  assert.equal(CHAPTERS.length, 3);
  for (const scene of SCENES) {
    assert.ok(existsSync(new URL('../public/' + art.biome[scene.biome].slice(2), import.meta.url)));
    if (scene.clear) assert.equal(encounters[scene.clear - 1].biome, scene.biome === 0 || scene.clear % 50 ? scene.biome : scene.biome - 1, scene.title);
    for (const [who, words] of scene.lines) { assert.ok(!who || SPEAKERS[who], who); assert.ok(words.trim()); }
    if (scene.foe) picture(scene.foe);
    // A scene that opens a place leads to one, and every other scene names a goal and leads to the next fight.
    assert.equal(Boolean(scene.action), sceneOpens(scene).length > 0, scene.title);
    if (scene.action) assert.equal(storyLock(scene.action.tab, scene.clear + 1), null, scene.title);
    else if (scene.clear) assert.ok(scene.goal, scene.title);
  }
  for (const speaker of Object.values(SPEAKERS)) if (speaker.art) picture(speaker.art);
  assert.deepEqual(SCENES.flatMap(sceneOpens).sort(), Object.values(STORY_OPENINGS).map(([name]) => name).sort());
});

test('nothing in the story mentions what Web does not have', () => {
  const words = JSON.stringify(SCENES);
  assert.doesNotMatch(words, /sword|\bblade|Hollowbane|Cinderbane|arena|\bpress\b|red lane|dodge|duel with|Side Quests/i);
});

test('story guardians change the name and picture only', () => {
  for (const [stage, name] of [[45, 'Skarn, the Hollow-Crowned'], [95, 'Cindra, the Ember-Crowned'], [120, 'Deepwater Spinosaurus']]) {
    const source = encounters[stage - 1], foe = storyFoe(source);
    assert.equal(foe.enemy, name);
    picture(foe.portrait);
    const {enemy, creature, short, portrait, ...rest} = foe, {enemy: e, creature: c, ...same} = source;
    assert.deepEqual(rest, same);
    // Trials, ladders and operations build their own copy, and keep the ordinary name.
    assert.equal(storyFoe({...source}).enemy, source.enemy);
  }
  // Saved expeditions and field opportunities check these names, so the source must not change.
  assert.equal(encounters[44].enemy, 'Wild Compys');
  assert.equal(encounters[94].enemy, 'Searing Raptor');
  assert.equal(storyFoe(encounters[0]), encounters[0]);
  assert.equal(foeLine('Wild Compys attacked Rex for 5', encounters[44], storyFoe(encounters[44])), 'Skarn attacked Rex for 5');
  assert.equal(foeLine('Rex waits', encounters[0], storyFoe(encounters[0])), 'Rex waits');
});

test('scenes arrive after the stage is cleared, once each', () => {
  assert.deepEqual(dueScenes(0, 1).map(scene => scene.clear), [0]);
  assert.deepEqual(dueScenes(1, 1), []);
  assert.deepEqual(dueScenes(1, 2).map(scene => scene.clear), [1]);
  assert.deepEqual(dueScenes(2, 11).map(scene => scene.clear), [5, 10]);
  assert.deepEqual(dueScenes(SCENES.length, 10001), []);
  assert.deepEqual([1, 5, 6, 121, 10001].map(stage => readScenes(stage).length), [1, 2, 3, 23, 23]);
  assert.deepEqual(turns([['A', '1'], ['A', '2'], ['', '3'], ['A', '4']]).map(turn => turn.words.length), [2, 1, 1]);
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
  const {default: Story, StoryScene} = await load('../src/WorldStory.jsx');
  for (const scene of SCENES) {
    const html = renderToStaticMarkup(React.createElement(StoryScene, {scene, onDone() {}, onSkip() {}, onAction() {}, onFight() {}}));
    assert.ok(html.includes(scene.title) && html.includes(scene.action?.label || scene.fight || 'Fight stage ' + (scene.clear + 1)), scene.title);
  }
  // An existing save has no story to follow. It gets a step worked out from the save, and nothing is locked.
  const card = renderToStaticMarkup(React.createElement(Story, {save: at(1), tab: 'overview', combat: null, onGate() {}}));
  assert.match(card, /What to do next/);
  assert.doesNotMatch(card, /Next in the story|locked/i);
  const {default: Journal} = await load('../src/StoryLog.jsx');
  const html = renderToStaticMarkup(React.createElement(Journal, {save: at(11)}));
  assert.match(html, /4 of 23 scenes/);
  assert.match(html, /Clear stage 15/);
});

test('start-up code writes the same mark the story reads', () => {
  const source = readFileSync(new URL('../src/deviceSaveRecovery.js', import.meta.url), 'utf8');
  assert.ok(source.includes(`"${STORY_KEY}"`));
  const app = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /import .* from ["']\.\/(worldStory|storyFoes|storyMarker|placeOpenings)/);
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
