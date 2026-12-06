import test from 'node:test';
import assert from 'node:assert/strict';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {newSave, restore, biomes, encounters} from '../src/game.js';
import {formationOrder} from '../src/packPresets.js';
import {operationReview} from '../src/expeditionOperations.js';
import {reviewExploration, applyExploration} from '../src/explorationActions.js';
import {
  CONTROLLER_ACCESS_KEY, DEFAULT_CONTROLLER_SETTINGS, FOCUS_RING, controllerHint, createInputMemory,
  keyboardIntent, nextFocusTarget, parseControllerSettings, pickStandardGamepad, readControllerSettings, readGamepad,
  stepEnabledIndex, stepIndex, writeControllerSettings,
} from '../src/controllerAccess.js';

const rect = (index, left, top, right, bottom) => ({index, left, top, right, bottom});
const grid = [
  rect(0, 0, 0, 40, 40), rect(1, 50, 0, 90, 40),
  rect(2, 0, 50, 40, 90), rect(3, 50, 50, 90, 90),
];
function memory() { return createInputMemory(); }
function pad(change = {}) {
  const buttons = Array.from({length: 16}, () => ({pressed: false, value: 0}));
  const axes = [0, 0, 0, 0];
  for (const [index, down] of Object.entries(change.buttons || {})) {
    buttons[index] = {pressed: Boolean(down), value: down ? 1 : 0};
  }
  (change.axes || []).forEach((value, index) => { axes[index] = value; });
  return {mapping: change.mapping || 'standard', buttons, axes};
}
function channel(hex, index) {
  const value = Number.parseInt(hex.slice(1 + index * 2, 3 + index * 2), 16) / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}
function luminance(hex) {
  const [r, g, b] = [0, 1, 2].map(index => channel(hex, index));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a, b) {
  const [high, low] = [luminance(a), luminance(b)].sort((left, right) => right - left);
  return (high + 0.05) / (low + 0.05);
}
function storage(initial) {
  const data = new Map(initial);
  return {getItem: key => data.has(key) ? data.get(key) : null, setItem: (key, value) => data.set(key, String(value)), data};
}
function guestSave() {
  const save = newSave(1_700_000_000_000);
  save.operations = {...save.operations, exploration: {version: 1, seen: -1, last: Array(20).fill(-1), total: 3, steps: [3, 0, 0], relics: 0, season: null}};
  return save;
}

test('controller preferences stay out of the save format', () => {
  assert.equal(SAVE_FORMAT_VERSION, 38);
  assert.equal(CONTROLLER_ACCESS_KEY.includes('save'), false);
  assert.deepEqual(parseControllerSettings(null), DEFAULT_CONTROLLER_SETTINGS);
  assert.deepEqual(parseControllerSettings('{"version":1,"navigation":false,"hint":true,"extra":1}'), DEFAULT_CONTROLLER_SETTINGS);
  assert.deepEqual(parseControllerSettings('{"version":2,"navigation":false,"hint":false}'), DEFAULT_CONTROLLER_SETTINGS);
  assert.deepEqual(parseControllerSettings('{'), DEFAULT_CONTROLLER_SETTINGS);
  const blank = storage([]);
  assert.deepEqual(readControllerSettings(blank), DEFAULT_CONTROLLER_SETTINGS);
  assert.equal(blank.data.size, 0);
  const saved = writeControllerSettings(blank, {navigation: false, hint: true});
  assert.deepEqual(saved, {version: 1, navigation: false, hint: true});
  assert.deepEqual(readControllerSettings(blank), saved);
  assert.deepEqual(JSON.parse(blank.data.get(CONTROLLER_ACCESS_KEY)), saved);
  assert.deepEqual(readControllerSettings({getItem: () => { throw new Error('blocked'); }}), DEFAULT_CONTROLLER_SETTINGS);
});

test('focus moves to the nearest control in the requested direction', () => {
  assert.equal(nextFocusTarget(grid[0], grid, 'right').index, 1);
  assert.equal(nextFocusTarget(grid[0], grid, 'down').index, 2);
  assert.equal(nextFocusTarget(grid[1], grid, 'left').index, 0);
  assert.equal(nextFocusTarget(grid[3], grid, 'up').index, 1);
  assert.equal(nextFocusTarget(grid[1], grid, 'right'), null);
  assert.equal(nextFocusTarget(grid[0], [grid[0], rect(4, 400, 0, 440, 40), rect(5, 80, 0, 120, 40)], 'right').index, 5);
  assert.equal(nextFocusTarget(grid[0], grid, 'sideways'), null);
});

test('tab steps wrap and skip disabled entries', () => {
  assert.equal(stepIndex(4, 3, 1), 0);
  assert.equal(stepIndex(4, 0, -1), 3);
  assert.equal(stepEnabledIndex([{disabled: false}, {disabled: true}, {disabled: false}], 0, 1), 2);
  assert.equal(stepEnabledIndex([{disabled: false}, {disabled: true}, {disabled: false}], 2, 1), 0);
});

test('standard gamepad edges map onto the shared actions', () => {
  const state = memory();
  assert.deepEqual(readGamepad(pad({mapping: 'xr-standard', buttons: {0: true}}), state, 0), {move: null, confirm: false, back: false, shoulder: 0});
  const fresh = memory();
  assert.equal(readGamepad(pad({buttons: {0: true, 13: true}}), fresh, 0).confirm, true);
  assert.equal(readGamepad(pad({buttons: {0: true, 13: true}}), fresh, 10).move, null);
  const stick = memory();
  assert.equal(readGamepad(pad({axes: [0.8, 0.1]}), stick, 0).move, 'right');
  assert.equal(readGamepad(pad({axes: [0.4, 0]}), stick, 20).move, null);
  assert.equal(readGamepad(pad({axes: [0.4, 0]}), stick, 320).move, 'right');
  assert.equal(readGamepad(pad({axes: [0.1, 0]}), stick, 400).move, null);
  assert.equal(readGamepad(pad({axes: [0, 0.8]}), stick, 401).move, 'down');
  const shoulders = memory();
  assert.equal(readGamepad(pad({buttons: {5: true}}), shoulders, 0).shoulder, 1);
  assert.equal(readGamepad(pad({buttons: {5: true}}), shoulders, 50).shoulder, 0);
  assert.equal(readGamepad(pad({buttons: {4: true}}), shoulders, 80).shoulder, -1);
  const back = memory();
  assert.equal(readGamepad(pad({buttons: {1: true, 12: true}}), back, 0).back, true);
  assert.equal(readGamepad(pad({buttons: {1: true, 12: true}}), back, 0).move, null);
});

test('arrow keys leave text controls alone and Escape remains back', () => {
  assert.deepEqual(keyboardIntent({key: 'ArrowDown', target: {tagName: 'BUTTON'}}), {type: 'move', direction: 'down'});
  assert.equal(keyboardIntent({key: 'ArrowLeft', target: {tagName: 'INPUT'}}), null);
  assert.equal(keyboardIntent({key: 'ArrowUp', target: {tagName: 'SELECT'}}), null);
  assert.equal(keyboardIntent({key: 'ArrowRight', target: {tagName: 'TEXTAREA'}}), null);
  assert.equal(keyboardIntent({key: 'ArrowDown', shiftKey: true, target: {tagName: 'BUTTON'}}), null);
  assert.equal(keyboardIntent({key: 'ArrowDown', ctrlKey: true, target: {tagName: 'BUTTON'}}), null);
  assert.deepEqual(keyboardIntent({key: 'Escape', target: {tagName: 'INPUT'}}), {type: 'back'});
  assert.equal(keyboardIntent({key: 'Enter', target: {tagName: 'BUTTON'}}), null);
});

test('player hint copy and the focus colours stay readable', () => {
  for (const text of [controllerHint({navigation: true, hint: true}, false), controllerHint({navigation: true, hint: true}, true), controllerHint({navigation: false, hint: true}, false)]) {
    assert.equal(/\b(color|armor|favorite|behavior)\b/i.test(text), false);
  }
  assert.match(controllerHint({navigation: false}, false), /Tab and Enter/);
  assert.match(controllerHint({navigation: true}, true), /LB and RB/);
  assert.ok(contrast(FOCUS_RING.outline, FOCUS_RING.halo) >= 3);
  assert.ok(contrast(FOCUS_RING.halo, FOCUS_RING.lightSurface) >= 3);
});

test('a disposable relic claim still pays once and a free survey still reviews', () => {
  const save = guestSave();
  const before = JSON.stringify(save);
  const loaded = restore(structuredClone(save));
  assert.equal(JSON.stringify(save), before);
  assert.equal(loaded.version, 38);
  assert.equal(loaded.bones, 450);
  assert.deepEqual(loaded.operations.exploration.steps, [3, 0, 0]);
  const review = reviewExploration(loaded, {kind: 'relic', index: 0}, null);
  assert.equal(review.ok, true);
  const claimed = applyExploration(loaded, review, null);
  assert.equal(claimed.ok, true);
  assert.equal(claimed.save.bones, 950);
  assert.equal(claimed.save.essence, 2);
  assert.equal(claimed.save.shards, 1);
  assert.equal(reviewExploration(claimed.save, {kind: 'relic', index: 0}, null).ok, false);
  const crew = formationOrder(loaded).slice(0, 3);
  const operation = operationReview(loaded, {typeId: 'survey', modifierId: 'none', supply: 'none', biomeId: biomes[0].id, crew}, {biomes, encounters, now: 1_700_000_000_000});
  assert.equal(operation.ok, true);
  assert.deepEqual(operation.review.costs, {herbs: 0, stones: 0});
});

test('a standard pad is chosen even when another device is listed first', () => {
  const wheel = pad({mapping: 'wheel'});
  const real = pad();
  assert.equal(pickStandardGamepad([wheel, real]), real);
  assert.equal(pickStandardGamepad([null, wheel, null, real]), real);
  assert.equal(pickStandardGamepad([wheel]), null);
  assert.equal(pickStandardGamepad([{...real, connected: false}]), null);
  assert.equal(pickStandardGamepad(null), null);
});

test('a blocked or full browser store cannot break changing a preference', () => {
  const blocked = {setItem() { throw new Error('QuotaExceededError'); }};
  assert.deepEqual(writeControllerSettings(blocked, {navigation: false, hint: true}), {version: 1, navigation: false, hint: true});
  assert.deepEqual(writeControllerSettings(null, {navigation: true, hint: false}), {version: 1, navigation: true, hint: false});
});
