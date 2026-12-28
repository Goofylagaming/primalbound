import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {OUTPOST_NAV, HUBS} from '../src/outpostNavigation.js';
import {QUICK_START, SCREEN_HELP, WORDS, helpFor} from '../src/screenHelp.js';
import {nextStep} from '../src/nextStep.js';
import {newSave, encounters} from '../src/game.js';
import {hideSteps, markNote, noteSeen, stepsHidden} from '../src/storyMarker.js';

const now = Date.UTC(2026, 11, 29, 3);
const ids = OUTPOST_NAV.flatMap(group => group.items).map(item => item[0]);
const fresh = change => { const save = newSave(now); return {...save, ...change}; };
/** A new save has a login reward waiting, so most checks skip it. */
const step = (save, options = {}) => nextStep(save, now, {...options, skipped: ['daily', ...(options.skipped || [])]});
const withPack = (save, change) => ({...save, dinos: save.dinos.map((dino, index) => index < 3 ? {...dino, owned: true, ...change} : {...dino, owned: false}), active: save.dinos.slice(0, 3).map(dino => dino.id), formation: undefined});

test('every screen in the menu has complete help, and nothing else does', () => {
  assert.deepEqual(Object.keys(SCREEN_HELP).sort(), ids.filter(id => id !== 'help').sort());
  for (const [id, help] of Object.entries(SCREEN_HELP)) for (const key of ['what', 'first', 'when']) {
    assert.ok(help[key].length > 8 && help[key].length < 190, `${id} ${key}`);
    assert.match(help[key], /[.!]$/);
    assert.doesNotMatch(help[key], /frozen|snapshot|dispatch|allocation|frontier|loadout|eligible|retain/i, `${id} ${key}`);
  }
  assert.equal(helpFor('help'), null);
});

test('the help page points only at real screens', () => {
  for (const [title, text, page] of QUICK_START) { assert.ok(title && text); assert.ok(ids.includes(page), page); }
  assert.equal(new Set(WORDS.map(word => word[0])).size, WORDS.length);
  assert.ok(ids.includes('help') && !HUBS.some(hub => hub.items.some(item => item[0] === 'help')));
});

test('buttons named in the help are really on the screens', () => {
  const read = name => readFileSync(new URL('../src/' + name, import.meta.url), 'utf8');
  assert.match(read('EquipmentPage.jsx'), /AUTO EQUIP SELECTED/);
  assert.match(read('LegacySavePage.jsx'), /EXPORT SAVE/);
});

test('a save always gets a step that leads to a real screen, and it is never changed', () => {
  for (const stage of [1, 2, 11, 50, 121, 1001, 5000, 10000, 10001]) for (const lost of [false, true]) {
    const save = fresh({stage, bones: 5000}), before = JSON.stringify(save), next = nextStep(save, now, {lost});
    assert.equal(JSON.stringify(save), before);
    assert.ok(next.label && next.why, String(stage));
    assert.ok(ids.includes(next.page), next.page);
    if (next.kind === 'tip') assert.ok(next.todo && next.id);
  }
});

test('waiting rewards and a short pack come before the next fight', () => {
  assert.equal(nextStep(withPack(fresh({}), {level: 60}), now).id, 'daily');
  const save = fresh({bones: 1e6, stage: 60}), one = {...save, dinos: save.dinos.map((dino, index) => ({...dino, owned: index === 0})), active: [save.dinos[0].id], formation: undefined};
  assert.equal(step(one).id, 'recruit');
  assert.equal(step({...one, bones: 0}, {skipped: ['store']}).id === 'recruit', false);
  const spare = {...one, dinos: one.dinos.map((dino, index) => ({...dino, owned: index < 2}))};
  assert.equal(step(spare).id, 'fill');
});

test('a full store asks to be collected', () => {
  const save = withPack(fresh({}), {level: 60});
  assert.equal(nextStep(save, now + 3 * 86400000, {skipped: ['daily']}).id, 'store');
});

test('a loss or a strong enemy suggests growing, and skipping moves on until only the fight is left', () => {
  const save = withPack(fresh({stage: 400, bones: 1e6, essence: 20}), {level: 80, talents: {}});
  const waiting = ['goals', 'weekly', 'store'], seen = [];
  let next = step(save, {lost: true, skipped: waiting});
  while (next.kind === 'tip') {
    assert.ok(!seen.includes(next.id), next.id);
    assert.match(next.why, /^Stage 400 beat your pack\./);
    seen.push(next.id);
    next = step(save, {lost: true, skipped: [...waiting, ...seen]});
  }
  assert.deepEqual(seen.slice(0, 2), ['talents', 'prime']);
  assert.ok(seen.includes('grow') && seen.at(-1) === 'earn');
  assert.deepEqual([next.kind, next.stage], ['fight', 400]);
  const strong = step(withPack(fresh({stage: 2}), {level: 100, talents: {ferocity: 5, fortitude: 5}}), {skipped: waiting});
  assert.deepEqual([strong.kind, strong.stage], ['fight', 2]);
});

test('a finished campaign has somewhere to go', () => {
  const save = withPack(fresh({stage: encounters.length + 1}), {level: 100});
  assert.equal(step(save, {skipped: ['goals', 'weekly']}).id, 'end');
  assert.equal(step(save, {skipped: ['goals', 'weekly', 'end']}), null);
});

test('hiding the card is remembered without touching the story', () => {
  const map = new Map(), storage = {getItem: key => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: key => map.delete(key)};
  markNote(storage);
  assert.equal(stepsHidden(storage), false);
  hideSteps(storage, true);
  assert.deepEqual([stepsHidden(storage), noteSeen(storage)], [true, true]);
  hideSteps(storage, false);
  assert.deepEqual([stepsHidden(storage), noteSeen(storage)], [false, true]);
});
