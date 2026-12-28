import test from 'node:test';
import assert from 'node:assert/strict';
import {SCENES} from '../src/worldStory.js';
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
  assert.equal(guideStep({seen: SCENES.length, followed: SCENES.length, stage: 121}), null);
});

test('a scene that opens a place leads there first, and every scene leads on to the next fight', () => {
  SCENES.forEach((scene, index) => {
    const seen = index + 1, stage = scene.clear + 1, step = guideStep({seen, stage});
    if (scene.action) {
      assert.equal(step.kind, 'place');
      assert.equal(step.tab, scene.action.tab);
      assert.ok(step.todo && step.why && hubFor(step.page), scene.title);
      assert.equal(storyLock(step.tab, stage), null);
    }
    const after = guideStep({seen, followed: seen, stage}), next = SCENES[index + 1];
    if (!next) { assert.equal(after, null); return; }
    assert.deepEqual([after.kind, after.stage], ['fight', stage]);
    assert.ok(after.why.startsWith(`Clear stage ${next.clear} to `) && !after.why.includes('undefined'), after.why);
  });
  assert.equal(pageOf('roster:comps'), 'roster');
});

test('the fight step names the goal, and a defeat points at the Sanctuary', () => {
  assert.equal(guideStep({seen: 2, followed: 2, stage: 3}).why, 'Clear stage 5 to open Mosswatch and Journey.');
  assert.equal(guideStep({seen: 4, followed: 4, stage: 12}).why, 'Clear stage 15 to reach the old grove.');
  assert.deepEqual([guideStep({seen: 10, stage: 45}).label, guideStep({seen: 10, stage: 45}).why], ['Face Skarn', 'Clear stage 45 to break Skarn’s crown.']);
  assert.equal(guideStep({seen: 17, stage: 95}).label, 'Face Cindra');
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
  assert.equal(guideStep({seen: 6, followed: 6, stage: 20}).why, 'Clear stage 25 to open Growth, Talents and Training Grounds.');
});
