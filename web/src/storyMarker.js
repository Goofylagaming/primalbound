/**
 * Remembers, on this device only, which campaigns started with the story and how many
 * scenes they have seen. It is not part of the save. No mark means every place is open.
 * App start-up writes the first mark itself (deviceSaveRecovery.js) so this file can load later.
 */
export const STORY_KEY = 'primalbound-outpost-story';
export const GUEST = 'guest';

export function storyStorage() { try { return globalThis.localStorage ?? null; } catch { return null; } }

function read(storage) {
  try {
    const value = JSON.parse(storage.getItem(STORY_KEY));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
function write(storage, value) {
  try { storage.setItem(STORY_KEY, JSON.stringify(value)); return true; } catch { return false; }
}

/** Scenes seen by this campaign, or null when it has no locks. */
export function storySeen(storage, owner = GUEST) {
  const value = Object.hasOwn(read(storage), owner) ? read(storage)[owner] : null;
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}
export function markStory(storage, owner, seen = 0) {
  const value = {...read(storage), [owner || GUEST]: seen};
  if (!seen) delete value[followKey(owner)];
  return write(storage, value);
}
const followKey = owner => 'guide:' + (owner || GUEST);
const seaKey = owner => 'sea:' + (owner || GUEST);
/** The last scene whose place this campaign has visited. Only the next-step card uses it. */
export function storyFollowed(storage, owner) {
  const value = read(storage)[followKey(owner)];
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
export function markFollowed(storage, owner, count) { return write(storage, {...read(storage), [followKey(owner)]: count}); }
/** Call whenever another campaign takes this slot, so progress from elsewhere is never locked. */
export function forgetStory(storage, owner) {
  const value = read(storage);
  if (!Object.hasOwn(value, owner || GUEST) && !Object.hasOwn(value, seaKey(owner))) return;
  for (const key of [owner || GUEST, followKey(owner), seaKey(owner)]) delete value[key];
  // If the mark cannot be rewritten, remove it: open is always the safe answer.
  if (!write(storage, value)) try { storage.removeItem(STORY_KEY); } catch { /* Nothing more can be done. */ }
}
/** The campaign being played is about to belong to this account. Its story goes with it. */
export function carryStory(storage, from, to) {
  if ((from || GUEST) === to) return;
  const seen = storySeen(storage, from || GUEST);
  const island = islandKnown(storage, from);
  if (seen === null) forgetStory(storage, to);
  if (island !== null) markIsland(storage, to, island);
  if (seen === null) return;
  markStory(storage, to, seen);
  markFollowed(storage, to, storyFollowed(storage, from));
}
/** The last island this campaign was known to be on. It only decides whether to show the boat scene. */
export function islandKnown(storage, owner) {
  const value = read(storage)[seaKey(owner)];
  return Number.isSafeInteger(value) && value >= 0 ? value : null;
}
export function markIsland(storage, owner, tier) { return write(storage, {...read(storage), [seaKey(owner)]: tier}); }
/** The next-step card shows unless the player turned it off on the Help page. */
export function stepsHidden(storage) { return read(storage).hideSteps === 1; }
export function hideSteps(storage, hide) {
  const value = read(storage);
  if (hide) value.hideSteps = 1; else delete value.hideSteps;
  return write(storage, value);
}
export function noteSeen(storage) { return !storage || read(storage).note === 1; }
export function markNote(storage) { return write(storage, {...read(storage), note: 1}); }
