/**
 * When each place on the trail map opens, and the words that say so.
 * This is the one file to edit when story chapters start opening places.
 *
 * `stage` is the campaign stage a save must reach. Null means the game has no
 * gate for that place today, so it is always open. A region passes in its own
 * first stage, which is the same rule the expedition screen uses.
 */
export const PLACE_OPENINGS = {
  outpost: {name: 'Outpost', stage: null, locked: 'Opens at stage {stage}'},
  sanctuary: {name: 'Sanctuary', stage: null, locked: 'Opens at stage {stage}'},
  region: {stage: null, locked: 'Opens at stage {stage}'},
};

export function placeOpening(id, save, overrides = {}) {
  const place = {...PLACE_OPENINGS[id], ...overrides};
  const open = place.stage === null || save.stage >= place.stage;
  return {
    id, name: place.name, open,
    note: open ? '' : place.locked.replace('{stage}', place.stage.toLocaleString('en-AU')),
  };
}
