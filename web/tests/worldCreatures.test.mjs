import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {newSave, restore, species, encounters, biomes, recruitCost, STAGES_PER_BIOME} from '../src/game.js';
import {encodeSave, serializeSave} from '../src/saveEncoding.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {worldPortrait} from '../src/worldPortraits.js';
import {BOND_MEMBER_LIMIT} from '../src/packBondState.js';
import {validateCloudSave, MAX_DINOSAUR_COUNT} from '../../server/account-core.mjs';

const now = Date.UTC(2026, 11, 28, 1), KEY = 'primalbound-independent-v2';
const HOMES = {euoplocephalus: ['Ashen Badlands', 51], lambeosaurus: ['Drowned Delta', 101], edmontosaurus: ['Shattered Coast', 351], corythosaurus: ['Twilight Mangroves', 451], dreadnoughtus: ['Eternal Prime Rift', 701], mamenchisaurus: ['Amber Temple', 751], sauropelta: ['Ironroot Jungle', 801], rhamphorhynchus: ['Lunar Basin', 901]};
const added = Object.keys(HOMES).map(id => species.find(s => s.id === 'ark-' + id));
const isNew = id => Object.hasOwn(HOMES, id.replace('ark-', ''));
/** The released roster: 172 species, format 37. */
function released(stage) {
  const save = newSave(now); Object.assign(save, {version: 37, stage, wins: stage * 3, bones: 5e7});
  save.dinos = save.dinos.filter(d => !isNew(d.id)); save.dinos[0].level = 40; save.dinos[0].talents = {ferocity: 3, fortitude: 1, instinct: 0};
  delete save.quests; delete save.skillWorks; delete save.world; delete save.campSkills.skills.tracking; delete save.campSkills.skills.beastcraft;
  return save;
}

test("World's eight creatures open in World's home region for them, with a picture and a fair price", () => {
  for (const s of added) {
    const [home, stage] = HOMES[s.id.replace('ark-', '')];
    assert.equal(s.unlock, stage); assert.equal(biomes[Math.floor((stage - 1) / STAGES_PER_BIOME)].name, home);
    assert.ok(worldPortrait(s.id)); assert.equal(recruitCost(s), 340 + stage * 35 + {Rare: 160, Epic: 390, Legendary: 850}[s.rarity]);
  }
  assert.equal(species.length, 180); assert.equal(MAX_DINOSAUR_COUNT, 200); assert.equal(BOND_MEMBER_LIMIT, 200);
});

test('none of the eight is stronger than what a player could already recruit by then', () => {
  const strength = s => s.atk * Math.sqrt(s.hp);
  for (const s of added) {
    const before = species.filter(x => !isNew(x.id) && x.group !== 'Hybrids' && x.unlock <= s.unlock);
    assert.ok(strength(s) <= Math.max(...before.map(strength)), s.name);
    // Nor so weak that it is a poor buy beside the usual creature of that stretch of the road.
    const near = species.filter(x => !isNew(x.id) && x.group !== 'Hybrids' && x.unlock >= s.unlock * .4 && x.unlock <= s.unlock * 1.6).map(strength).sort((a, b) => a - b);
    assert.ok(strength(s) >= near[Math.floor(near.length * .2)], `${s.name} ${strength(s)} ${near[Math.floor(near.length * .2)]}`);
  }
});

test('adding them changes no region and no campaign fight', () => {
  assert.equal(createHash('sha256').update(JSON.stringify([encounters, biomes])).digest('hex'), '73713e043d64f13f8fd5c22360514566b17c88842404f579eb426ba1b1de1a73');
});

test('a released save gains the eight as recruits to find and keeps every creature exactly', () => {
  for (const stage of [1, 160, 901, 4512, 10001]) {
    const old = released(stage), raw = JSON.stringify(old);
    assert.equal(old.dinos.length, 172);
    const save = loadDeviceSave({getItem: k => k === KEY ? raw : null, setItem() {}, removeItem() {}, key: () => KEY, length: 1}, KEY, now).save;
    assert.equal(save.dinos.length, 180);
    assert.deepEqual(save.dinos.filter(d => !isNew(d.id)), restore(old, now).dinos.filter(d => !isNew(d.id)));
    assert.deepEqual(save.dinos[0].talents, {ferocity: 3, fortitude: 1, instinct: 0}); assert.equal(save.bones, 5e7);
    assert.ok(save.dinos.filter(d => isNew(d.id)).every(d => d.owned === false && d.level === 1));
    const packed = encodeSave(save); assert.equal(validateCloudSave(packed), null);
    assert.equal(JSON.stringify(restore(JSON.parse(serializeSave(save)), now).dinos), JSON.stringify(save.dinos));
  }
});

test('each has its own cut-out for battles', () => {
  const {portraits} = JSON.parse(readFileSync(new URL('../public/art/stone-wild/roster-manifest.json', import.meta.url), 'utf8'));
  for (const s of added) { const row = portraits.find(p => p.id === s.id); assert.ok(row.alpha); assert.deepEqual([row.width, row.height], [840, 560]); }
});
