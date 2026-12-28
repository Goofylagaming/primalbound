import {createBattle} from './combatV2.js';

/*
 * Pack power and an encounter's power are separate scales, so they cannot be compared.
 * This rates both sides from the figures the battle really starts with: attack and health
 * matter equally, so each side is the square root of the two multiplied together.
 * The enemy share is where trained packs win about half their fights; boss phases hit harder.
 * Display only: battles, rewards and Auto Journey do not read it.
 */
const EVEN = {normal: .55, boss: .6};

/** Both sides on one scale, or null when no pack can fight. The higher side usually wins. */
export function battleStrength(party, encounter, save) {
  if (!party?.some(dino => dino.owned)) return null;
  const {units, enemyPower, enemyMax} = createBattle(encounter, party, save);
  const total = key => units.reduce((sum, unit) => sum + unit[key], 0);
  return {
    pack: Math.max(1, Math.round(Math.sqrt(total('attack') * total('max')))),
    enemy: Math.max(1, Math.round(Math.sqrt(enemyPower * enemyMax) * EVEN[encounter.boss ? 'boss' : 'normal'])),
  };
}
