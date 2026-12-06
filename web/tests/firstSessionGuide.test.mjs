import test from 'node:test';
import assert from 'node:assert/strict';
import {nextStep} from '../src/nextStep.js';
import {navigationHidden,EARLY_HIDDEN} from '../src/navigationReveal.js';
import {newSave} from '../src/game.js';

test('a new save is pointed at the first fight', () => {
  assert.equal(nextStep(newSave(1000)).to, 'world');
});
test('after a win with all companions at level 1 the guide asks to grow one', () => {
  const save = {...newSave(1000), wins: 1, stage: 2, bones: 450};
  assert.equal(nextStep(save).id, 'grow');
});
test('after growing, an untouched camp points to the Homestead', () => {
  const save = newSave(1000);
  save.wins = 3; save.stage = 4; save.dinos[0].level = 3;
  assert.equal(nextStep(save).id, 'gather');
});
test('a player who has done the basics sees no card', () => {
  const save = newSave(1000);
  save.wins = 20; save.stage = 30; save.dinos[0].level = 5;
  save.campSkills.skills.forage ? (save.campSkills.skills.forage.xp = 10) : Object.values(save.campSkills.skills)[0].xp = 10;
  assert.equal(nextStep(save), null);
});
test('late activities are hidden early, but never the open one, and Show all reveals them', () => {
  const early = newSave(1000);
  assert.deepEqual(navigationHidden(early, 'overview', false), EARLY_HIDDEN);
  assert.ok(!navigationHidden(early, 'forge', false).includes('forge'));
  assert.deepEqual(navigationHidden(early, 'overview', true), []);
  assert.deepEqual(navigationHidden({...early, stage: 6}, 'overview', false), []);
});
