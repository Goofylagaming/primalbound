import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave, restore} from '../src/game.js';
import {encodeSave, decodeSave} from '../src/saveEncoding.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {archivePreviousFormat} from '../src/saveFormatArchive.js';
import {listDeviceSaveRecoveryCopies} from '../src/deviceSaveArchives.js';
import {WORLD_JOBS, WORLD_QUESTS, observeWorldQuests} from '../src/worldQuests.js';
import {QUESTS} from '../src/questChains.js';
import {ITEMS, WORKS, WORKS_SKILLS, freshSkillWorks, normalizeSkillWorks} from '../src/skillWorks.js';
import {credit} from '../src/worldTally.js';
import {normalizeWorld} from '../src/worldState.js';
import {denseGearBase, withGearCount, encodedGearBytes, GEAR_CLOUD_LIMIT} from '../scripts/lib/dense-gear-capacity.mjs';
import {CAMPAIGN_RACK_CAP} from '../src/facilityState.js';
import {validateCloudSave} from '../../server/account-core.mjs';

const now = Date.UTC(2026, 11, 28, 1), KEY = 'primalbound-independent-v2';
const store = raw => { const map = new Map([[KEY, raw]]); return {getItem: k => map.get(k) ?? null, setItem: (k, v) => map.set(k, String(v)), removeItem: k => map.delete(k), key: i => [...map.keys()][i] ?? null, get length() { return map.size; }}; };
/** A save as the released game writes it: format 37, before quests, field skills and World's quests. */
function released(stage) {
  const save = newSave(now); Object.assign(save, {version: 37, stage, wins: stage * 3, bones: 9.8e11, essence: 5e6});
  delete save.quests; delete save.skillWorks; delete save.campSkills.skills.tracking; delete save.campSkills.skills.beastcraft;
  return save;
}

test('format 38 is the only step from the released game', () => assert.equal(SAVE_FORMAT_VERSION, 38));

test('updating keeps one exact copy of the old save on the device and loses nothing', () => {
  for (const stage of [1, 160, 1000, 4512, 9950, 10001]) {
    const raw = JSON.stringify(released(stage)), device = store(raw);
    let save = loadDeviceSave(device, KEY, now).save;
    assert.equal(save.version, 38); assert.equal(save.stage, stage); assert.equal(save.bones, 9.8e11);
    assert.equal(save.dinos.length, JSON.parse(raw).dinos.length);
    for (let i = 0; i < 15; i += 1) {
      save = credit(observeWorldQuests(save), {herbs: 1, 'mosswood-log': 2});
      archivePreviousFormat(device, KEY, device.getItem(KEY), save);
      device.setItem(KEY, JSON.stringify(encodeSave(save)));
      const loaded = loadDeviceSave(device, KEY, now);
      assert.equal(loaded.recovery, null);
      assert.deepEqual(loaded.save.world, save.world);
      save = loaded.save;
    }
    assert.equal(save.world.tally.herbs, 15);
    const copies = listDeviceSaveRecoveryCopies(device, KEY);
    assert.deepEqual(copies.map(copy => copy.raw), [raw]);
    // Going back to the kept copy gives the save as it was.
    const back = loadDeviceSave(store(copies[0].raw), KEY, now).save;
    assert.equal(back.world, undefined); assert.equal(back.stage, stage);
  }
});

test('the largest possible quest and job record still fits the cloud with the largest save', () => {
  // Ten million of everything is where the game's own skill counters stop.
  const big = 1e7, tally = {};
  for (const [metric] of [...WORLD_QUESTS.flatMap(q => q.steps), ...WORLD_JOBS.flatMap(p => p.jobs).flatMap(j => j.step ? [j.step] : [])]) if (/^=?t\./.test(metric)) tally[metric.replace('=', '').slice(2)] = big;
  for (const region of [0, 1, 2]) for (const trip of ['explore', 'recover', 'escort']) tally[`trip-${trip}-${region}`] = big;
  for (const skill of ['fishing', 'woodcraft', 'cooking', 'firekeeping', 'fletching', 'smithing']) tally['tool-' + skill] = big;
  const world = {version: 1, tally, open: Object.fromEntries(WORLD_QUESTS.map(q => [q.id, q.steps.filter(s => /^(t\.|a\.|wins|hatched|field)/.test(s[0])).map(() => big)])), taps: Object.fromEntries(WORLD_QUESTS.filter(q => q.steps.some(s => s[0] === 'tap')).map(q => [q.id, q.steps.reduce((bits, s, i) => s[0] === 'tap' ? bits | 1 << i : bits, 0)])), done: [], jobs: Object.fromEntries(WORLD_JOBS.map((_, i) => [i, {done: 8, base: big}]))};
  assert.deepEqual(normalizeWorld(world), world, 'nothing real is cut by the limits');
  const save = withGearCount(denseGearBase(), 180 + CAMPAIGN_RACK_CAP);
  save.quests = {...save.quests, version: 1, claimed: QUESTS.map(q => q.id)};
  const fill = value => typeof value === 'number' ? 1e13 : Array.isArray(value) || value === null || typeof value !== 'object' ? value : Object.fromEntries(Object.entries(value).map(([k, v]) => [k, fill(v)]));
  save.skillWorks = normalizeSkillWorks({...fill(freshSkillWorks()), version: 1, job: 'fern-thicket', last: now, tools: Object.fromEntries(WORKS_SKILLS.map(s => [s.id, {charges: 500, auto: false}])), partial: Object.fromEntries(WORKS.map(w => [w.id, w.ms])), items: Object.fromEntries(Object.keys(ITEMS).map(id => [id, 1e13]))});
  const without = encodedGearBytes(save, SAVE_FORMAT_VERSION).bytes;
  save.world = world;
  const measured = encodedGearBytes(save, SAVE_FORMAT_VERSION);
  assert.ok(measured.bytes < GEAR_CLOUD_LIMIT, `${measured.bytes} bytes, ${without} without`);
  assert.ok(measured.bytes - without < 7000, `${measured.bytes - without} bytes for World`);
  assert.equal(validateCloudSave(measured.encoded), null);
  assert.deepEqual(restore(decodeSave(measured.encoded), now).world, world);
});
