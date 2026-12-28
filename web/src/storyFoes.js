/**
 * World's story guardians, shown over the enemies already on these stages.
 * Display only. The enemy names in game.js also pick field opportunities and are checked against
 * expeditions in progress, so they must stay as they are.
 */
import {encounters} from './game.js';

export const storyArt = name => `./art/story/${name}.webp`;

const FOES = {
  45: {enemy: 'Skarn, the Hollow-Crowned', short: 'Skarn', creature: 'giga', portrait: 'skarn'},
  95: {enemy: 'Cindra, the Ember-Crowned', short: 'Cindra', creature: 'cerato', portrait: 'cindra'},
  120: {portrait: 'deepwater'},
};
/** The same encounter with its story name and picture. Other modes build their own encounters and are left alone. */
export function storyFoe(encounter) {
  const foe = encounter && encounters[encounter.global - 1] === encounter ? FOES[encounter.global] : null;
  return foe ? {...encounter, ...foe} : encounter;
}
/** Battle log lines name the enemy from game.js. */
export const foeLine = (line, encounter, foe) => foe.short ? line.replaceAll(encounter.enemy, foe.short) : line;
