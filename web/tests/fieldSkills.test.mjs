import test from 'node:test';
import assert from 'node:assert/strict';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {newSave, restore} from '../src/game.js';
import {SKILLS, SKILL_CAP, skillProgress, normalizeCampSkills, xpForLevel} from '../src/campSkills.js';
import {applyTracking, applyBeastcraft, perkPercent} from '../src/fieldSkills.js';
import {trainGrowth, trainGrowthBulk} from '../src/growthActions.js';
import {awardCampaignVictory} from '../src/campaignRewards.js';
import {encounters} from '../src/game.js';

const withXp = (save, skill, xp) => ({...save, campSkills: {...save.campSkills, skills: {...save.campSkills.skills, [skill]: {xp, actions: 0, carry: 0}}}});

test('save format is 38 and the skill cap is 99 with six skills', () => {
  assert.equal(SAVE_FORMAT_VERSION, 38);
  assert.equal(SKILL_CAP, 99);
  assert.deepEqual(SKILLS.map(s => s.id), ['fossils', 'forage', 'stone', 'crafting', 'tracking', 'beastcraft']);
});
test('a format 37 save loads with the new skills at zero and keeps existing experience', () => {
  const old = newSave(1000);
  old.version = 37;
  old.campSkills = {version: 1, skills: {fossils: {xp: 61250, actions: 400, carry: 0}, forage: {xp: 10, actions: 1, carry: 0}, stone: {xp: 0, actions: 0, carry: 0}, crafting: {xp: 0, actions: 0, carry: 0}}, nodes: {}, partial: {}};
  const loaded = restore(old, 2000);
  assert.equal(loaded.version, 38);
  assert.equal(loaded.campSkills.version, 2);
  assert.equal(loaded.campSkills.skills.tracking.xp, 0);
  assert.equal(loaded.campSkills.skills.beastcraft.xp, 0);
  assert.equal(loaded.campSkills.skills.fossils.xp, 61250);
});
test('experience above the old level 50 cap is kept and reaches level 99', () => {
  const state = normalizeCampSkills({skills: {fossils: {xp: xpForLevel(99), actions: 1, carry: 0}}});
  assert.equal(skillProgress(state.skills.fossils).level, 99);
  assert.equal(skillProgress({xp: xpForLevel(99) * 5}).level, 99);
});
test('each ten levels adds one percent, up to nine', () => {
  assert.deepEqual([0, 9, 10, 55, 99].map(perkPercent), [0, 0, 1, 5, 9]);
});
test('Tracking pays nothing when the campaign result is unchanged', () => {
  const save = newSave(1000);
  assert.equal(applyTracking(save, save, encounters[0]), save);
});
test('Tracking adds XP and bonus Bones to a win, more XP on a first clear', () => {
  const save = withXp(newSave(1000), 'tracking', xpForLevel(50));
  const e = {reward: 1000, global: save.stage};
  const won = {...save, bones: save.bones + 1000};
  const first = applyTracking(save, won, e);
  assert.equal(first.bones, save.bones + 1000 + 50);
  assert.equal(first.campSkills.skills.tracking.xp, xpForLevel(50) + 60);
  const again = applyTracking(save, won, {...e, global: save.stage - 1});
  assert.equal(again.campSkills.skills.tracking.xp, xpForLevel(50) + 30);
});
test('Beastcraft adds XP per growth level and refunds Bones', () => {
  let save = withXp(newSave(1000), 'beastcraft', xpForLevel(30));
  save.bones = 100000;
  const dino = save.dinos.find(d => d.owned);
  const result = trainGrowth(save, dino.id);
  assert.ok(result.ok);
  const refund = Math.floor(result.cost * 3 / 100);
  assert.equal(result.save.bones, 100000 - result.cost + refund);
  assert.equal(result.save.campSkills.skills.beastcraft.xp, xpForLevel(30) + 10);
});
test('a refused growth purchase gives no experience', () => {
  const save = {...newSave(1000), bones: 0};
  const result = trainGrowth(save, save.dinos.find(d => d.owned).id);
  assert.equal(result.ok, false);
  assert.equal(result.save, undefined);
});
test('bulk growth credits one XP bundle for every level bought', () => {
  const save = {...newSave(1000), bones: 1e9};
  const ids = save.dinos.filter(d => d.owned).map(d => d.id);
  const result = trainGrowthBulk(save, ids, 10);
  assert.ok(result.ok);
  assert.equal(result.save.campSkills.skills.beastcraft.xp, 10 * result.levels);
  assert.equal(result.save.campSkills.skills.beastcraft.actions, result.levels);
});
test('a defeat or an unfinished battle does not change the save', () => {
  const save = newSave(1000);
  assert.equal(awardCampaignVictory(save, encounters[0], {ended: false}, [], 1000), save);
});
