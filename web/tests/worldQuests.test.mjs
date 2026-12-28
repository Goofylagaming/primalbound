import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {biomes, encounters, newSave, restore, species} from '../src/game.js';
import {decodeSave, encodeSave} from '../src/saveEncoding.js';
import {WORLD_JOBS, WORLD_QUESTS, claimWorldQuest, finishJob, keepsakes, observeWorldQuests, questRow, stepPlace, tapQuestStep, townJobs, trustLevel, worldQuestRows} from '../src/worldQuests.js';
import {normalizeWorld} from '../src/worldState.js';
import {creditBattles} from '../src/worldTally.js';
import {creditCrafted, creditFloor, creditProduced, creditTool, creditTrip} from '../src/worldCredits.js';
import {TOWNS} from '../src/worldTowns.js';
import {QUESTS, equipQuestCosmetic, questView} from '../src/questChains.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
import {gearDefinition} from '../src/equipmentCatalog.js';
import {ITEMS, WORKS_SKILLS, collectWorks, startWorks} from '../src/skillWorks.js';
import {SKILLS} from '../src/campSkills.js';
import {normalizeWorkshop} from '../src/craftingState.js';
import {validateCloudSave} from '../../server/account-core.mjs';
import {storyLock} from '../src/placeOpenings.js';

const now = Date.UTC(2026, 11, 28, 1), quest = id => WORLD_QUESTS.find(q => q.id === id);
const at = (stage, extra = {}) => observeWorldQuests({...newSave(now), stage, ...extra});
const tallied = (save, adds) => ({...save, world: {...normalizeWorld(save.world), tally: {...normalizeWorld(save.world).tally, ...adds}}});
const doc = readFileSync(new URL('../../docs/WEB-QUEST-LIST.md', import.meta.url), 'utf8').replaceAll('\r', '').replaceAll("'", '’');
const rows = doc.split('\n').filter(line => /^\| \d+ \|/.test(line)).map(line => line.split('|').slice(1, -1).map(cell => cell.trim()));
const number = value => value.toLocaleString('en-US');

test('all 66 quests match the approved list: name, giver, opening stage and reward', () => {
  const listed = rows.filter(row => row.length === 6);
  assert.equal(WORLD_QUESTS.length, 66);
  assert.equal(listed.length, 66);
  const joined = [];
  WORLD_QUESTS.forEach(q => {
    const row = listed.find(r => r[1].replace(' †', '') === q.name);
    assert.ok(row, q.name);
    assert.equal(row[2], q.giver, q.name);
    assert.equal(Number(row[3].match(/^\d+/)[0]), q.opens, q.name);
    for (const id of q.after || []) assert.ok(row[3].includes(quest(id).name), q.name + ' needs ' + id);
    assert.equal(row[3].includes('any '), Boolean(q.any), q.name);
    if (q.any) assert.ok(row[3].includes('any ' + q.any), q.name);
    assert.ok(row[5].startsWith(number(q.reward.bones) + ' Bones'), q.name);
    assert.ok(row[5].includes(number(q.reward.xp) + ' XP'), q.name);
    const names = q.reward.skills.map(id => [...SKILLS, ...WORKS_SKILLS].find(s => s.id === id).name);
    for (const name of names) assert.ok(row[5].includes(name), `${q.name}: ${name}`);
    assert.equal(row[5].includes('title'), Boolean(q.reward.title), q.name);
    if (q.reward.title) assert.ok(row[5].includes(q.reward.title));
    for (const [id, n] of Object.entries(q.reward.items || {})) assert.ok(row[5].includes(String(n)) && (id === 'tonic' || id === 'shards' || ITEMS[id] || gearDefinition(id)), q.name + id);
    // Every amount the list asks for is in the steps.
    const asked = q.steps.map(s => s[2]).join(' ');
    if ((row[4].match(/\d+/g) || []).some(n => !asked.includes(n))) joined.push(`${q.name}: ${row[4]} => ${asked}`);
  });
  // Its two digs and two species counts were joined into one step each, with the same totals.
  assert.deepEqual(joined.map(line => line.split(':')[0]), ['The Bone Library']);
  assert.deepEqual(quest('the-bone-library').steps.slice(0, 2).map(step => step[1]), [50 + 60, 8]);
});

test('all 92 jobs match the approved list: title, order, trust and pay', () => {
  const listed = rows.filter(row => row.length === 5);
  assert.equal(WORLD_JOBS.length, 20);
  assert.equal(listed.length, 92);
  const trust = {'–': 0, Known: 1, Trusted: 2, Friend: 3};
  WORLD_JOBS.flatMap(p => p.jobs).forEach((job, i) => {
    const row = listed[i];
    assert.equal(row[1], job.title);
    assert.equal(trust[row[3].split(/[ ,]/)[0]] ?? row[3], job.level, job.title);
    assert.ok(row[4].startsWith(number(job.bones) + ' Bones'), job.title);
    if (job.keepsake) assert.ok(row[4].includes(job.keepsake), job.title);
    assert.equal(row[4].includes('keepsake'), Boolean(job.keepsake), job.title);
    const text = job.step?.[2] || job.give?.[2] || job.showText || '';
    for (const n of (text && row[2].replace(/\(World.*?\)/, '').match(/\d+/g)) || []) assert.ok(text.includes(n), `${job.title}: ${n} in "${text}"`);
    assert.equal([job.step, job.give, job.show, job.to !== undefined].filter(Boolean).length, 1, job.title);
    assert.ok(job.offer && job.done, job.title);
  });
});

test('every quest can be reached and every counter is one that something fills', () => {
  const ids = new Set(WORLD_QUESTS.map(q => q.id));
  assert.equal(new Set([...ids, ...QUESTS.map(q => q.id)]).size, 66 + QUESTS.length);
  for (const q of WORLD_QUESTS) for (const id of q.after || []) assert.ok(ids.has(id) && quest(id).opens <= q.opens, q.id);
  const filled = new Set(['herbs', 'stones']);
  let save = {};
  for (const e of encounters) { save = creditBattles(save, e, 1, 1); }
  for (const id of Object.keys(ITEMS)) save = creditProduced(save, {[id]: 1});
  for (const id of ['razor-claws', 'scale-guard', 'iron-kit', 'lava-kit']) save = creditCrafted(save, {id}, 1);
  save = creditCrafted(save, {id: 'field-tonic', output: 'tonic'}, 1);
  for (const biome of biomes.slice(0, 3)) for (const typeId of ['explore', 'recover', 'escort', 'hunt']) save = creditTrip(save, {biomeId: biome.id, typeId});
  for (const dungeon of DUNGEONS.slice(0, 3)) save = creditFloor(save, dungeon.id, 3);
  Object.keys(save.world.tally).forEach(key => filled.add(key));
  const metrics = [...WORLD_QUESTS.flatMap(q => q.steps), ...WORLD_JOBS.flatMap(p => p.jobs).filter(j => j.step).map(j => j.step)].map(s => s[0].replace('=', ''));
  for (const metric of metrics) {
    if (metric.startsWith('t.')) assert.ok(filled.has(metric.slice(2)), metric);
    if (metric.startsWith('a.')) assert.ok([...SKILLS, ...WORKS_SKILLS].some(s => s.id === metric.slice(2)), metric);
    if (metric.startsWith('has.')) assert.ok(species.some(s => s.id === metric.slice(4)), metric);
    if (metric !== 'tap') assert.ok(stepPlace(metric), metric);
  }
  // Job animals can be met in the region that asks for them.
  WORLD_JOBS.forEach((person, region) => person.jobs.filter(j => j.step?.[0].startsWith('t.foe-')).forEach(job => {
    const key = job.step[0].slice(2);
    assert.ok(encounters.slice(region * 50, region * 50 + 50).some(e => creditBattles({}, e).world?.tally[key]), job.title);
  }));
});

test('work counts from when a quest opens, and is paid once', () => {
  let save = tallied({...newSave(now), stage: 5}, {'mosswood-log': 50, stones: 50});
  save = observeWorldQuests(save);
  assert.equal(questRow(save, quest('stick-and-stone')).status, 'locked');
  assert.equal(claimWorldQuest(save, 'stick-and-stone', now).ok, false);
  save = observeWorldQuests({...save, stage: 16});
  assert.deepEqual(questRow(save, quest('stick-and-stone')).steps.map(s => s.have), [0, 0]);
  assert.equal(observeWorldQuests(save), save, 'nothing new means the same save');
  save = tallied(save, {'mosswood-log': 55, stones: 54});
  assert.equal(claimWorldQuest(save, 'stick-and-stone', now).ok, false);
  save = tallied(save, {stones: 55});
  const paid = claimWorldQuest(save, 'stick-and-stone', now);
  assert.equal(paid.ok, true, paid.reason);
  assert.equal(paid.save.bones, save.bones + 1000);
  assert.equal(paid.save.skillWorks.skills.woodcraft.xp, 200);
  assert.equal(paid.save.campSkills.skills.stone.xp, (save.campSkills.skills.stone.xp || 0) + 200);
  assert.equal(claimWorldQuest(paid.save, 'stick-and-stone', now).ok, false);
  assert.equal(paid.save.world.open['stick-and-stone'], undefined);
});

test('one-tap steps wait for the steps before them', () => {
  let save = at(150, {wins: 5});
  save = {...save, world: {...save.world, done: WORLD_QUESTS.filter(q => q.id !== 'arena-of-cinders').map(q => q.id)}};
  save = observeWorldQuests(save);
  const id = 'arena-of-cinders', steps = quest(id).steps, first = steps.findIndex(s => s[0] === 'tap');
  assert.equal(first, 0);
  assert.equal(questRow(save, quest(id)).steps[0].canTap, true);
  const tapped = tapQuestStep(save, id, 0);
  assert.equal(tapped.ok, true);
  assert.equal(tapQuestStep(tapped.save, id, 0).ok, false);
  const last = at(200), locked = questRow(last, quest('ring-and-ash'));
  assert.ok(locked.steps.every(s => !s.canTap));
  const three = quest('two-lamps-down');
  const waiting = observeWorldQuests({...save, stage: 60, world: {...save.world, done: three.after || []}});
  assert.equal(tapQuestStep(waiting, 'two-lamps-down', 2).ok, false);
});

test('every quest can be finished in order and pays exactly its reward', () => {
  let save = at(200, {stage: 200});
  const left = new Set(WORLD_QUESTS.map(q => q.id));
  save.dinos = save.dinos.map(d => ({...d, owned: true}));
  save.mastery = Object.fromEntries(biomes.map(b => [b.id, {wins: 500}]));
  save.titans = {...save.titans, clears: Object.fromEntries(biomes.map(b => [b.id, 1]))};
  save.dungeons = {...save.dungeons, clears: Object.fromEntries(DUNGEONS.map(d => [d.id, 50]))};
  save.difficultyLadder = {...save.difficultyLadder, veteran: 20};
  save.facilities = {version: 1, levels: {storehouse: 3, workbench: 3, nursery: 3}};
  save.world.jobs = {0: {done: 6}, 1: {done: 6}, 2: {done: 6}};
  for (const skill of WORKS_SKILLS) save = creditTool(save, skill.id);
  let guard = 0;
  while (left.size && guard++ < 70) {
    save = observeWorldQuests(save);
    const id = [...left].find(q => questRow(save, quest(q)).status !== 'locked');
    assert.ok(id, 'stuck with ' + [...left]);
    const q = quest(id);
    for (const [metric, need] of q.steps) {
      const key = metric.replace('=', '').split('.')[1];
      if (/^=?t\./.test(metric)) save = tallied(save, {[key]: (save.world.tally[key] || 0) + need});
      else if (metric.startsWith('places')) save = tallied(save, {'trip-explore-0': 3, 'trip-explore-1': 3, 'trip-explore-2': 3});
      else if (metric.startsWith('a.')) { const box = save.campSkills.skills[key] ? 'campSkills' : 'skillWorks'; const base = save[box] || {skills: {}}; save = {...save, [box]: {...base, skills: {...base.skills, [key]: {xp: 0, ...base.skills[key], actions: (base.skills[key]?.actions || 0) + need}}}}; }
      else if (metric === 'wins') save = {...save, wins: save.wins + need};
      else if (metric === 'hatched') save = {...save, hatchery: {...save.hatchery, totalHatched: (save.hatchery.totalHatched || 0) + need}};
      else if (metric.includes('field')) save = {...save, fieldOpportunities: {...save.fieldOpportunities, steps: {...save.fieldOpportunities?.steps, survey: (save.fieldOpportunities?.steps?.survey || 0) + need}}};
    }
    q.steps.forEach(([metric], i) => { if (metric === 'tap') { const r = tapQuestStep(save, id, i); assert.ok(r.ok, id + ' tap ' + i + JSON.stringify(questRow(save, q).steps)); save = r.save; } });
    const before = save, paid = claimWorldQuest(save, id, now);
    assert.ok(paid.ok, `${id}: ${paid.reason} ${JSON.stringify(questRow(save, q).steps)}`);
    save = paid.save; left.delete(id);
    assert.equal(save.bones - before.bones, q.reward.bones, id);
    assert.equal((save.shards || 0) - (before.shards || 0), q.reward.items?.shards || 0, id);
    assert.equal(normalizeWorkshop(save.workshop).tonics - normalizeWorkshop(before.workshop).tonics, q.reward.items?.tonic || 0, id);
    assert.deepEqual(save.world.tally, before.world.tally, 'a reward is not work: ' + id);
  }
  assert.equal(left.size, 0);
  assert.ok(save.inventory.items.some(item => item.baseId === 'fern-talisman' && item.uid.startsWith('quest-')));
  const titles = questView(save).titles.map(t => t.name);
  for (const name of ['Warden of the Verdant', 'Warden of the Ashes', 'Warden of Three Lands', 'Keeper of Three Doors']) assert.ok(titles.includes(name), name);
  assert.ok(equipQuestCosmetic(save, 'title', 'three-doors').ok);
  save.difficultyLadder = newSave(now).difficultyLadder;
  // The whole of it survives the packed save, twice.
  const once = restore(decodeSave(JSON.parse(JSON.stringify(encodeSave(save)))), now), twice = restore(decodeSave(JSON.parse(JSON.stringify(encodeSave(once)))), now);
  assert.deepEqual(once.world, save.world);
  assert.deepEqual(twice.world, save.world);
  assert.ok(once.inventory.items.some(item => item.uid.startsWith('quest-')));
});

test('a full gear bag keeps the quest waiting and changes nothing', () => {
  let save = at(120);
  const q = WORLD_QUESTS.find(entry => entry.reward.items?.['fern-talisman']);
  save.world.done = q.after || [];
  save = observeWorldQuests(save);
  for (const [metric, need] of q.steps) if (metric.startsWith('t.')) save = tallied(save, {[metric.slice(2)]: need});
  q.steps.forEach(([metric], i) => { if (metric === 'tap') save = tapQuestStep(save, q.id, i).save; });
  assert.equal(questRow(save, q).status, 'ready');
  const full = {...save, inventory: {...save.inventory, items: Array.from({length: 5000}, (_, i) => ({uid: 'x' + i, baseId: 'fern-talisman', level: 1}))}};
  assert.match(claimWorldQuest(full, q.id, now).reason, /gear slot/);
  assert.ok(claimWorldQuest(save, q.id, now).ok);
});

test('townspeople give one job at a time, take what they ask for, and trust grows with battles', () => {
  let save = at(10);
  assert.equal(trustLevel(save, 0), 0);
  let view = townJobs(save, 0);
  assert.equal(view.open, true);
  assert.equal(finishJob(save, 0, 0, now).ok, false);
  assert.equal(townJobs(save, 1).open, false, 'Cinderrest is not reached');
  assert.equal(finishJob(save, 1, 1, now).ok, false);
  save = {...at(1000), mastery: Object.fromEntries(biomes.map(b => [b.id, {wins: 250}])), dungeons: {...save.dungeons, clears: {[DUNGEONS[0].id]: 1}}};
  save = {...save, idle: {...save.idle, herbs: 500, stones: 500}, workshop: {...normalizeWorkshop(save.workshop), tonics: 200}, skillWorks: {...save.skillWorks, items: Object.fromEntries(Object.keys(ITEMS).map(id => [id, 500]))}};
  save.dinos = save.dinos.map(d => ({...d, owned: true}));
  assert.equal(trustLevel(save, 0), 3);
  let finished = 0;
  for (let round = 0; round < 12; round += 1) for (let region = 0; region < 20; region += 1) {
    save = observeWorldQuests(save);
    view = townJobs(save, region);
    if (!view.job || !view.open) continue;
    if (view.job.step) {
      const [metric, need] = view.job.step, key = metric.split('.')[1];
      if (metric.startsWith('t.')) save = tallied(save, {[key]: (save.world.tally[key] || 0) + need});
      else if (metric.startsWith('a.')) { const box = save.campSkills.skills[key] ? 'campSkills' : 'skillWorks'; save = {...save, [box]: {...save[box], skills: {...save[box].skills, [key]: {xp: 0, ...save[box].skills?.[key], actions: (save[box].skills?.[key]?.actions || 0) + need}}}}; }
    }
    if (view.job.show) save = {...save, formation: [save.dinos.find(d => view.job.show.includes(species.find(s => s.id === (d.speciesId || d.id))?.role)).id]};
    const before = save;
    if (view.letter) {
      assert.equal(finishJob(save, region, region, now).ok, false, 'a letter is handed over where it is going');
      assert.ok(townJobs(save, view.job.to).letters.some(l => l.from === region));
    }
    const result = finishJob(save, region, view.letter ? view.job.to : region, now);
    assert.ok(result.ok, `${region} ${view.job.title}: ${result.reason}`);
    save = result.save; finished += 1;
    assert.equal(save.bones - before.bones, view.job.bones, view.job.title);
    if (view.job.give?.[0] === 'herbs') assert.equal(before.idle.herbs - save.idle.herbs, view.job.give[1]);
    if (ITEMS[view.job.give?.[0]]) assert.equal(before.skillWorks.items[view.job.give[0]] - save.skillWorks.items[view.job.give[0]], view.job.give[1]);
  }
  assert.equal(finished, 92);
  assert.equal(keepsakes(save).length, WORLD_JOBS.flatMap(p => p.jobs).filter(j => j.keepsake).length);
  assert.ok(keepsakes(save).every(k => TOWNS.some(t => t.person === k.from)));
  const loaded = restore(JSON.parse(JSON.stringify(encodeSave(save))), now);
  assert.deepEqual(loaded.world, save.world);
  assert.equal(validateCloudSave(encodeSave(save)), null);
});

test('handing goods over keeps a working crew’s finished work', () => {
  let save = at(60, {idle: {...newSave(now).idle, stones: 0}});
  const begun = startWorks(save, 'fern-thicket', now);
  assert.ok(begun.ok, begun.reason);
  const collected = collectWorks(begun.save, now + 3600000);
  const made = collected.save.world.tally['mosswood-log'];
  assert.ok(made > 0 && made === collected.save.skillWorks.items['mosswood-log']);
});

test('damaged quest records are tidied and never stop a save loading', () => {
  assert.deepEqual(normalizeWorld(null), normalizeWorld({}));
  assert.deepEqual(normalizeWorld({tally: {ok: 3.7, 'BAD KEY': 4, neg: -1, inf: Infinity}, done: ['a-quest', 'a-quest', 5, '<b>'], open: {x: 1, 'a-quest': [1, 'z']}, taps: {'a-quest': 1e9}, jobs: {0: {done: 99}, 40: {done: 1}, 2: null}}),
    {version: 1, tally: {ok: 3}, open: {'a-quest': [1, 0]}, taps: {'a-quest': 4095}, done: ['a-quest'], jobs: {0: {done: 20}}});
  for (const world of ['x', 5, [], {done: 'no'}, {jobs: [], tally: 'no', open: null}]) {
    const save = restore({...newSave(now), stage: 200, world}, now);
    assert.equal(worldQuestRows(save).length, 66);
    questView(save); keepsakes(save); townJobs(save, 0); observeWorldQuests(save);
  }
  assert.equal(newSave(now).world, undefined);
  assert.equal(restore(newSave(now), now).world, undefined);
});

test('the first three dungeons have World’s names and the board opens with the Homestead', () => {
  assert.deepEqual(DUNGEONS.slice(0, 3).map(d => [d.id, d.name]), [['fangwood-depths', 'Rootbound Catacombs'], ['sunken-catacombs', 'The Embervault'], ['obsidian-trials', 'The Sunken Archive']]);
  assert.equal(storyLock('quests', 10).clear, 10);
  assert.equal(storyLock('quests', 11), null);
});
