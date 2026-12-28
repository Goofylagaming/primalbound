import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {biomes, campaignPosition, encounters, newSave, restore, species} from '../src/game.js';
import {encodeSave, decodeSave} from '../src/saveEncoding.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {breedingPlan} from '../src/breeding.js';
import {operationReview} from '../src/expeditionOperations.js';
import {DEMO_GATE_SENTINEL, createDemoApi, demoProgress, resolveDemoConfig} from '../src/demo/demoRules.js';
import {synchronousDemoApi} from '../src/demo/demoGate.js';

const shipped = JSON.parse(readFileSync(new URL('../src/demo/demo-config.json', import.meta.url), 'utf8'));

function progressedSave() {
  const save = newSave(1_700_000_000_000);
  save.stage = 11;
  save.wins = 10;
  save.sanctuaryHabitats = {rex: 'Forest'};
  save.operations = {...save.operations, history: [{id: 'operation-1', cleared: 1, total: 3}]};
  save.inventory = {...save.inventory, items: [...save.inventory.items, {uid: 'boss-drop', baseId: 'serrated-blade', level: 1, obtainedAt: 1_700_000_000_000}], equipped: {...save.inventory.equipped, rex: {...save.inventory.equipped.rex, fang: 'boss-drop'}}};
  return save;
}

test('shipped demo cap is the first Verdant Expanse guardian', () => {
  assert.equal(SAVE_FORMAT_VERSION, 38);
  assert.equal(DEMO_GATE_SENTINEL, 'PB-W90-DEMO-ONLY-GATE');
  const resolved = resolveDemoConfig(shipped, null, encounters.length);
  assert.equal(resolved.ok, true);
  assert.equal(resolved.config.stageCap, 10);
  const boss = encounters[9];
  assert.equal(boss.boss, true);
  assert.equal(boss.global, 10);
  assert.equal(boss.name, 'Guardian Gate 1');
  assert.equal(boss.enemy, 'Alpha Carnotaurus');
  assert.equal(biomes[campaignPosition(10).biome].name, 'Verdant Expanse');
  assert.equal(encounters[10].global, 11);
});

test('runtime config can select a campaign stage and rejects a cap outside it', () => {
  assert.deepEqual(resolveDemoConfig(shipped, {stageCap: 10}, encounters.length).config, {stageCap: 10});
  assert.equal(resolveDemoConfig(shipped, {stageCap: 50}, encounters.length).config.stageCap, 50);
  for (const stageCap of [0, 1.5, encounters.length + 1, '10', null]) {
    assert.equal(resolveDemoConfig(shipped, {stageCap}, encounters.length).ok, false, String(stageCap));
  }
});

test('the demo gate refuses skips before the demo screen module resolves', () => {
  const gateSource = readFileSync(new URL('../src/demo/demoGate.js', import.meta.url), 'utf8');
  const appSource = readFileSync(new URL('../src/App.jsx', import.meta.url), 'utf8');
  const screenSource = readFileSync(new URL('../src/demo/DemoMode.jsx', import.meta.url), 'utf8');
  assert.equal(gateSource.includes('DemoMode'), false);
  assert.equal(gateSource.includes('loadDemoRuntime'), false);
  assert.equal(appSource.includes('demoApi?.'), false);
  assert.match(appSource, /if\(import\.meta\.env\.VITE_PB_DEMO==="1"\)\{const gate=synchronousDemoApi\(\)/);
  assert.equal(screenSource.includes('onReady'), false);
  const previous = globalThis.__PB_DEMO_CONFIG__;
  delete globalThis.__PB_DEMO_CONFIG__;
  try {
    const gate = synchronousDemoApi();
    const save = newSave();
    const before = JSON.stringify(save);
    assert.equal(gate.config.stageCap, 10);
    assert.equal(gate.campaignBlocked(10), false);
    assert.equal(gate.campaignBlocked(11), true);
    assert.equal(gate.offlineBlocked('arm'), true);
    assert.equal(gate.offlineBlocked('settle'), true);
    assert.equal(gate.offlineBlocked('collect'), true);
    assert.equal(gate.offlineBlocked('cancel'), false);
    assert.match(gate.campaignReason, /stage 10/);
    assert.match(gate.offlineReason, /cannot skip past the guardian/);
    assert.equal(JSON.stringify(save), before);
    const longer = synchronousDemoApi({stageCap: 50});
    assert.equal(longer.campaignBlocked(11), false);
    assert.equal(longer.campaignBlocked(51), true);
    assert.equal(longer.offlineBlocked('collect'), true);
    assert.equal(synchronousDemoApi({stageCap: 0}).config.stageCap, 10);
  } finally {
    if (previous === undefined) delete globalThis.__PB_DEMO_CONFIG__;
    else globalThis.__PB_DEMO_CONFIG__ = previous;
  }
});

test('demo gating blocks the next trail and offline skips without changing the save', () => {
  const api = createDemoApi({stageCap: 10});
  const fresh = newSave();
  const before = JSON.stringify(fresh);
  assert.equal(api.campaignBlocked(10), false);
  assert.equal(api.campaignBlocked(11), true);
  assert.equal(api.chapterCleared(fresh), false);
  assert.equal(api.chapterCleared({stage: 11}), true);
  assert.equal(api.offlineBlocked('arm'), true);
  assert.equal(api.offlineBlocked('settle'), true);
  assert.equal(api.offlineBlocked('collect'), true);
  assert.equal(api.offlineBlocked('cancel'), false);
  assert.equal(JSON.stringify(fresh), before);
  assert.equal(Object.hasOwn(fresh, 'demo'), false);
  assert.match(api.campaignReason, /stage 10/);
  assert.match(api.offlineReason, /cannot skip past the guardian/);
});

test('a packed demo save opens with its campaign, gear, operation and habitat', () => {
  const save = progressedSave();
  const packed = encodeSave(save);
  assert.equal(packed.saveEncoding, 4);
  assert.equal(packed.version, SAVE_FORMAT_VERSION);
  const decoded = decodeSave(structuredClone(packed));
  const loaded = restore(structuredClone(packed));
  assert.equal(decoded.stage, 11);
  assert.equal(loaded.version, SAVE_FORMAT_VERSION);
  assert.equal(loaded.stage, 11);
  assert.equal(loaded.wins, 10);
  assert.equal(loaded.sanctuaryHabitats.rex, 'Forest');
  assert.equal(loaded.operations.history.length, 1);
  assert.equal(loaded.operations.history[0].id, 'operation-1');
  assert.ok(loaded.inventory.items.some(item => item.baseId === 'serrated-blade'));
  assert.equal(loaded.demo, undefined);
  const progress = demoProgress(loaded, {stageCap: 10});
  assert.equal(progress.guardian, true);
  assert.equal(progress.operation, true);
  assert.equal(progress.sanctuary, true);
  assert.equal(progress.gear, true);
  assert.equal(loaded.inventory.equipped.rex.fang, 'boss-drop');
});

test('starter kit and an unequipped drop do not finish the Armoury step', () => {
  assert.equal(demoProgress(newSave(), {stageCap: 10}).gear, false);
  const held = progressedSave();
  held.inventory = {...held.inventory, equipped: newSave().inventory.equipped};
  assert.equal(demoProgress(held, {stageCap: 10}).gear, false);
});

test('fresh demo breeding and the first operation use the existing rules', () => {
  const save = newSave();
  const plan = breedingPlan(save, 'rex', 'raptor', species);
  assert.equal(plan.ok, false);
  assert.match(plan.reason, /25% growth/);
  assert.equal(plan.cost.bones, 1400);
  assert.equal(plan.cost.herbs, 3);
  const review = operationReview(save, {typeId: 'survey', modifierId: 'none', biomeId: biomes[0].id, crew: ['rex', 'tri', 'raptor'], supply: 'none'}, {biomes, encounters});
  assert.equal(review.ok, true, review.reason);
  assert.equal(review.review.costs.herbs, 0);
  assert.equal(review.review.nodes.length, 3);
});
