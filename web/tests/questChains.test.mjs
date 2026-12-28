import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave, restore, biomes} from '../src/game.js';
import {freshQuests, normalizeQuests} from '../src/questState.js';
import {QUESTS, QUEST_CHAINS, BANNERS, questView, claimQuest, equipQuestCosmetic} from '../src/questChains.js';
import {xpForLevel} from '../src/campSkills.js';

const withMastery = (save, biome, wins) => ({...save, mastery: {...save.mastery, [biome]: {...save.mastery[biome], wins}}});

test('every biome has a five quest chain and quest ids are unique', () => {
  assert.equal(QUEST_CHAINS.length, biomes.length);
  for (const chain of QUEST_CHAINS) assert.equal(chain.quests.length, 5);
  assert.equal(new Set(QUESTS.map(q => q.id)).size, QUESTS.length);
  assert.ok(QUESTS.every(q => /^[a-z0-9-]{3,48}$/.test(q.id)));
});
test('every reward is a safe whole number and every banner exists', () => {
  for (const q of QUESTS) {
    for (const value of Object.values(q.reward)) assert.ok(Number.isSafeInteger(value) && value >= 0, q.id);
    if (q.banner) assert.ok(BANNERS[q.banner], q.id);
    assert.ok(q.target > 0 && q.name && q.text, q.id);
  }
});
test('a fresh save starts with no claims and only first steps open', () => {
  const view = questView(newSave(1000));
  assert.deepEqual(newSave(1000).quests, freshQuests());
  assert.equal(view.rows.filter(q => q.claimed).length, 0);
  assert.equal(view.rows.filter(q => q.chain.startsWith('biome-') && q.status === 'locked').length, 80);
});
test('a quest cannot be claimed early, out of order, or twice', () => {
  let save = newSave(1000);
  assert.equal(claimQuest(save, 'verdant-expanse-scout').ok, false);
  save = withMastery(save, 'verdant-expanse', 500);
  assert.equal(claimQuest(save, 'verdant-expanse-hunter').ok, false);
  const first = claimQuest(save, 'verdant-expanse-scout');
  assert.ok(first.ok);
  assert.equal(first.save.bones, save.bones + first.reward.bones);
  assert.equal(claimQuest(first.save, 'verdant-expanse-scout').ok, false);
  assert.equal(claimQuest(first.save, 'verdant-expanse-trail').ok, false);
  assert.equal(claimQuest(save, 'not-a-quest').ok, false);
});
test('a failed claim changes nothing', () => {
  const save = newSave(1000), before = JSON.stringify(save);
  claimQuest(save, 'verdant-expanse-scout');
  assert.equal(JSON.stringify(save), before);
});
test('stage clears and Titan clears drive the trail and warden quests', () => {
  let save = {...newSave(1000), stage: 60};
  assert.equal(questView(save).rows.find(q => q.id === 'verdant-expanse-trail').done, true);
  save = withMastery(save, 'verdant-expanse', 10);
  save = claimQuest(save, 'verdant-expanse-scout').save;
  save = claimQuest(save, 'verdant-expanse-trail').save;
  assert.equal(claimQuest(save, 'verdant-expanse-warden').ok, false);
  save = {...save, titans: {...save.titans, clears: {...save.titans.clears, 'verdant-expanse': 1}}};
  const result = claimQuest(save, 'verdant-expanse-warden');
  assert.ok(result.ok);
  assert.equal(result.save.essence, save.essence + 2);
});
test('finishing a chain earns its title and banner, which can be chosen', () => {
  let save = {...newSave(1000), stage: 10000, titans: {attempts: 1, clears: {'verdant-expanse': 3}}};
  save = withMastery(save, 'verdant-expanse', 1000);
  for (const q of QUEST_CHAINS[0].quests) { const r = claimQuest(save, q.id); assert.ok(r.ok, q.id); save = r.save; }
  const view = questView(save);
  assert.ok(view.titles.some(x => x.name === 'Verdant Expanse Warden'));
  assert.ok(view.banners.includes('banner-verdant-expanse'));
  assert.equal(equipQuestCosmetic(save, 'title', 'landmark-primordial').ok, false);
  const equipped = equipQuestCosmetic(save, 'banner', 'banner-verdant-expanse');
  assert.ok(equipped.ok);
  assert.equal(questView(equipped.save).banner, 'banner-verdant-expanse');
  assert.equal(equipQuestCosmetic(equipped.save, 'banner', null).save.quests.banner, null);
});
test('landmark quests read Tracking and Beastcraft levels', () => {
  let save = newSave(1000);
  save.campSkills.skills.tracking = {xp: xpForLevel(25), actions: 0, carry: 0};
  const row = questView(save).rows.find(q => q.id === 'landmark-trail-eyes');
  assert.equal(row.status, 'ready');
  const claimed = claimQuest(save, 'landmark-trail-eyes');
  assert.ok(claimed.ok);
  assert.equal(questView(claimed.save).title.name, 'Tracker');
});
test('quest records survive a save round trip and reject junk', () => {
  const save = {...newSave(1000), quests: {version: 1, claimed: ['landmark-first-blood'], title: 'landmark-first-blood', banner: null}};
  const loaded = restore(JSON.parse(JSON.stringify(save)), 2000);
  assert.deepEqual(loaded.quests, save.quests);
  const messy = normalizeQuests({claimed: ['ok-id', 'ok-id', 'BAD ID', 5, null, '../x'], title: {a: 1}, banner: 'x'});
  assert.deepEqual(messy, {version: 1, claimed: ['ok-id'], title: null, banner: null});
  assert.deepEqual(restore({...newSave(1000), version: 37}, 2000).quests, freshQuests());
});
test('an unearned equipped title is ignored when displayed', () => {
  const save = {...newSave(1000), quests: {version: 1, claimed: [], title: 'landmark-primordial', banner: 'banner-legend'}};
  const view = questView(save);
  assert.equal(view.title, null);
  assert.equal(view.banner, null);
});
