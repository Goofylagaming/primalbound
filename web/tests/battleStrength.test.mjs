import test from 'node:test';
import assert from 'node:assert/strict';
import {battleStrength} from '../src/battleStrength.js';
import {advanceBattle, createBattle} from '../src/combatV2.js';
import {trainGrowthBulk} from '../src/growthActions.js';
import {encounters, newSave} from '../src/game.js';
import {trainingRandom} from '../src/trainingGrounds.js';

const LINEUPS = [['rex', 'tri', 'raptor'], ['tri', 'anky', 'stego'], ['raptor', 'carno', 'rex'], ['anky', 'spino', 'comps']];
function pack(ids, level, stage) {
  const save = {...newSave(1), stage};
  const party = ids.map(id => {
    const dino = save.dinos.find(row => row.id === id), steps = level - dino.level;
    return {...dino, owned: true, level, atk: dino.atk + 6 * steps, hp: dino.hp + 35 * steps};
  });
  return {save, party};
}
function winRate(party, encounter, save, fights = 20) {
  let wins = 0;
  for (let i = 0; i < fights; i++) {
    const random = trainingRandom(encounter.global * 1000 + i);
    let battle = createBattle(encounter, party, save);
    while (!battle.ended && battle.turn < 300) battle = advanceBattle(battle, encounter, random);
    wins += battle.victory ? 1 : 0;
  }
  return wins / fights;
}

test('the stronger side on the map is the side that usually wins', () => {
  let shown = 0, wrong = 0;
  for (const stage of [1, 5, 10, 20, 25, 50, 75, 100, 150, 250, 300, 500, 1000, 1050]) {
    const encounter = encounters[stage - 1];
    for (const ids of LINEUPS) for (const level of [1, 5, 12, 25, 40, 70, 100]) {
      const {save, party} = pack(ids, level, stage), {pack: ours, enemy} = battleStrength(party, encounter, save);
      const rate = winRate(party, encounter, save);
      shown++;
      if (ours >= enemy ? rate < .5 : rate >= .5) wrong++;
      if (ours >= enemy * 1.25) assert.ok(rate >= .5, `stage ${stage}, ${ids}, level ${level}: shown well ahead but won ${rate}`);
      if (ours * 1.25 <= enemy) assert.ok(rate <= .5, `stage ${stage}, ${ids}, level ${level}: shown well behind but won ${rate}`);
    }
  }
  assert.ok(wrong / shown < .06, `${wrong} of ${shown} fights read the wrong way`);
});

test('a new pack is shown behind the stage 20 guardian that beats it', () => {
  const {save, party} = pack(LINEUPS[0], 1, 20), strength = battleStrength(party, encounters[19], save);
  assert.ok(winRate(party, encounters[19], save) < .5);
  assert.ok(strength.pack < strength.enemy);
});

test('training raises the pack number and leaves the enemy number alone', () => {
  const low = pack(LINEUPS[0], 5, 40), high = pack(LINEUPS[0], 6, 40), foe = encounters[39];
  const before = battleStrength(low.party, foe, low.save), after = battleStrength(high.party, foe, high.save);
  assert.ok(after.pack > before.pack);
  assert.equal(after.enemy, before.enemy);
});

test('reading the numbers changes nothing and copes with no pack', () => {
  const {save, party} = pack(LINEUPS[0], 3, 10), copy = structuredClone({save, party});
  battleStrength(party, encounters[9], save);
  assert.deepEqual({save, party}, copy);
  assert.equal(battleStrength([], encounters[9], save), null);
});

test('the training step used here matches the game', () => {
  const save = {...newSave(1), bones: 1e9}, before = save.dinos.find(dino => dino.id === 'rex');
  const result = trainGrowthBulk(save, ['rex'], 1), after = (result.save || result).dinos.find(dino => dino.id === 'rex');
  assert.deepEqual([after.atk - before.atk, after.hp - before.hp], [6, 35]);
});
