import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES} from '../src/outpostStory.js';
import {guideStep, lostHere, pageOf} from '../src/storyGuide.js';
import {storyLock} from '../src/placeOpenings.js';
import {hubFor} from '../src/outpostNavigation.js';
import {createBattle} from '../src/combatV2.js';
import {encounters, newSave, recruitCost, species} from '../src/game.js';
import {carryStory, forgetStory, markFollowed, markStory, storyFollowed} from '../src/storyMarker.js';

const memory = () => { const map = new Map(); return {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key)}; };

test('campaigns without the story, and a finished story, have no next step', () => {
  assert.equal(guideStep({seen: null, stage: 40}), null);
  assert.equal(guideStep({seen: 0, stage: 1}), null);
  assert.equal(guideStep({seen: SCENES.length, followed: SCENES.length, stage: 151}), null);
});

test('every scene leads to an open place, says what to do there, then points at the next fight', () => {
  SCENES.forEach((scene, index) => {
    if (!scene.action.tab) return;
    const seen = index + 1, stage = scene.clear + 1, step = guideStep({seen, stage});
    assert.equal(step.kind, 'place');
    assert.equal(step.tab, scene.action.tab);
    assert.ok(step.todo && step.why && hubFor(step.page), scene.title);
    assert.equal(storyLock(step.tab, stage), null);
    const after = guideStep({seen, followed: seen, stage});
    if (index === SCENES.length - 1) assert.equal(after, null);
    else assert.deepEqual([after.kind, after.stage], ['fight', stage]);
  });
  assert.equal(pageOf('roster:comps'), 'roster');
});

test('the fight step names the goal, and a defeat points at the Sanctuary', () => {
  assert.equal(guideStep({seen: 2, followed: 2, stage: 3}).why, 'Clear stage 5 to open Outpost and Journey.');
  assert.equal(guideStep({seen: 10, followed: 10, stage: 120}).why, 'Clear stage 150 to find the last page of the journal.');
  assert.equal(guideStep({seen: 2, followed: 2, stage: 3, lost: true}).page, 'roster');
  assert.equal(guideStep({seen: 1, stage: 1, lost: true}).kind, 'fight');
  assert.equal(guideStep({seen: 2, stage: 2, waiting: false}).kind, 'fight');
});

test('Nibble costs what the card says', () => {
  assert.equal(recruitCost(species.find(entry => entry.id === 'comps')), 410);
  assert.ok(newSave().dinos.some(dino => dino.id === 'comps'));
});

test('visited places move with a campaign and are cleared by a reset', () => {
  const storage = memory();
  markStory(storage, 'guest', 3); markFollowed(storage, 'guest', 3);
  carryStory(storage, 'guest', 'a1');
  assert.equal(storyFollowed(storage, 'a1'), 3);
  markStory(storage, 'a1');
  assert.equal(storyFollowed(storage, 'a1'), 0);
  forgetStory(storage, 'guest');
  assert.equal(storyFollowed(storage, 'guest'), 0);
});

test('a real campaign battle record is recognised as a defeat', () => {
  const save = newSave(), battle = createBattle(encounters[19], save.dinos.filter(dino => dino.owned), save);
  assert.equal(lostHere(battle, 20), false);
  assert.equal(lostHere({...battle, ended: true}, 20), true);
  assert.equal(lostHere({...battle, ended: true}, 21), false);
  assert.equal(lostHere({...battle, ended: true, victory: true}, 20), false);
  assert.equal(lostHere({...battle, ended: true, primeTrialId: 'x'}, 20), false);
  assert.equal(guideStep({seen: 5, followed: 5, stage: 20}).why, 'Clear stage 25 to open Growth, Talents and Training Grounds.');
});
