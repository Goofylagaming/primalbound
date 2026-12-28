/**
 * When each place opens, and the words that say so.
 *
 * A region passes in its own first stage, the same rule the expedition screen uses.
 * STORY_OPENINGS only applies to campaigns that began with the story: the number is
 * the stage a player must clear. Everything not listed is open from the start.
 */
export const PLACE_OPENINGS = {
  outpost: {name: 'Outpost', stage: null, locked: 'Opens at stage {stage}'},
  sanctuary: {name: 'Sanctuary', stage: null, locked: 'Opens at stage {stage}'},
  region: {stage: null, locked: 'Opens at stage {stage}'},
};

export const STORY_OPENINGS = {
  roster: ['Sanctuary', 1],
  outpost: ['Mosswatch', 5], journal: ['Journey', 5],
  camp: ['Homestead', 10], quests: ['Quest Board', 10], dungeons: ['Dungeons', 10],
  equipment: ['Armoury', 18],
  growth: ['Growth', 25], talents: ['Talents', 25], training: ['Training Grounds', 25],
  operations: ['Expedition Operations', 35],
  hatchery: ['Hatchery', 50],
  contracts: ['Field Contracts', 75],
  genetics: ['DNA Lab', 100], mutations: ['Gene Traits', 100],
};
/** Links that lead to a screen under another name. */
const ALIASES = {facilities: 'camp', milestones: 'journal', story: 'journal'};

/** Null when open. `key` may carry a detail, such as growth:rex. */
export function storyLock(key, stage) {
  const id = key.split(':')[0], place = STORY_OPENINGS[ALIASES[id] || id];
  if (!place || stage > place[1]) return null;
  const [name, clear] = place;
  return {
    name, clear, short: 'Clear stage ' + clear,
    message: `${name} opens when you clear stage ${clear}.` + (name === 'Growth' && stage > 1 ? ' Until then, grow your dinosaurs in the Sanctuary.' : ''),
  };
}

export function placeOpening(id, save, overrides = {}) {
  const place = {...PLACE_OPENINGS[id], ...overrides};
  const open = place.stage === null || save.stage >= place.stage;
  return {
    id, name: place.name, open,
    note: open ? '' : place.locked.replace('{stage}', place.stage.toLocaleString('en-AU')),
  };
}
