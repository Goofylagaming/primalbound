/**
 * Remembers, on this device only, which campaigns started with The Lost Outpost and how many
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
export function markStory(storage, owner, seen = 0) { return write(storage, {...read(storage), [owner || GUEST]: seen}); }
/** Call whenever another campaign takes this slot, so progress from elsewhere is never locked. */
export function forgetStory(storage, owner) {
  const value = read(storage);
  if (!Object.hasOwn(value, owner || GUEST)) return;
  delete value[owner || GUEST];
  // If the mark cannot be rewritten, remove it: open is always the safe answer.
  if (!write(storage, value)) try { storage.removeItem(STORY_KEY); } catch { /* Nothing more can be done. */ }
}
/** The campaign being played is about to belong to this account. Its story goes with it. */
export function carryStory(storage, from, to) {
  if ((from || GUEST) === to) return;
  const seen = storySeen(storage, from || GUEST);
  if (seen === null) forgetStory(storage, to); else markStory(storage, to, seen);
}
export function noteSeen(storage) { return !storage || read(storage).note === 1; }
export function markNote(storage) { return write(storage, {...read(storage), note: 1}); }
