const NAMES = {bones: 'Bones', herbs: 'Herbs', stones: 'Stone', essence: 'Prime', shards: 'Shards'};

/** Compact '+10 Bones' lines from an existing reward preview. Zero amounts are omitted. */
export function gainLines(reward) {
  if (!reward || typeof reward !== 'object') return [];
  return Object.entries(NAMES).flatMap(([key, label]) => {
    const amount = reward[key];
    return Number.isFinite(amount) && amount > 0 ? [`+${Math.floor(amount).toLocaleString('en-AU')} ${label}`] : [];
  });
}
