import {gatheringPreview} from './campSkills.js';
import {journeyStateView} from './journeyState.js';
import {missionSummary} from './missionState.js';
import {normalizeWorkshop} from './workshopState.js';

function count(value) {
  const number = Math.floor(Number(value) || 0);
  return number > 9 ? '9+' : number > 0 ? String(number) : '';
}

/** Ready marks for the rail. Reads existing previews and does not write the save. */
export function railReady(save, now) {
  const badges = {};
  try {
    const gather = gatheringPreview(save, now);
    const orders = normalizeWorkshop(save?.workshop).queue.filter(job => job.readyAt <= now).length;
    const camp = (gather.cycles > 0 ? 1 : 0) + orders;
    const label = count(camp);
    if (label) badges.camp = label;
  } catch { /* A broken preview leaves the badge off. */ }
  try {
    const label = count(journeyStateView(save).ready.length);
    if (label) badges.journal = label;
  } catch { /* Journey stays unmarked when the view cannot be read. */ }
  try {
    const label = count(missionSummary(save, now).ready.length);
    if (label) badges.roster = label;
  } catch { /* Sanctuary stays unmarked when missions cannot be read. */ }
  return badges;
}
