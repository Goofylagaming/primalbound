/** The one thing to do next while a campaign follows the story. Words and order only. */
import {SCENES, sceneOpens} from './worldStory.js';

export const joinNames = names => names.length < 2 ? names.join('') : names.slice(0, -1).join(', ') + ' and ' + names.at(-1);
/** A campaign defeat on the stage the player is up to. Trials and hunts have their own records. */
export const lostHere = (combat, stage) => Boolean(combat?.ended && !combat.victory && combat.index === stage && !combat.primeTrialId && !combat.primeFrontierId && !combat.primeAscentId);
const PAGES = {story: 'journal'};
export const pageOf = tab => { const id = tab.split(':')[0]; return PAGES[id] || id; };

/**
 * `seen` is how many scenes this campaign has had, and `followed` is the last of those whose place
 * was visited. `lost` is true after a defeat on this stage, until the pack is stronger.
 * Null when there is no story to follow, or it is finished.
 */
export function guideStep({seen, followed = 0, stage, lost = false, waiting = true}) {
  if (!seen) return null;
  const last = SCENES[seen - 1];
  if (last?.action && followed !== seen && waiting) {
    const opens = sceneOpens(last);
    return {kind: 'place', page: pageOf(last.action.tab), tab: last.action.tab, label: last.action.label, todo: last.todo,
      why: opens.length ? `${joinNames(opens)} ${opens.length > 1 ? 'are' : 'is'} now open.` : last.todo};
  }
  const goal = SCENES.find(scene => stage <= scene.clear);
  if (!goal) return null;
  if (lost && stage > 1) return {kind: 'grow', page: 'roster', tab: 'roster', label: 'Make your pack stronger',
    todo: 'Grow a dinosaur or recruit a new one, then fight again.', why: `Stage ${stage} beat your pack. Grow it in the Sanctuary, then try again.`};
  const opens = sceneOpens(goal);
  return {kind: 'fight', page: 'overview', stage, label: last.fight && stage === last.clear + 1 ? last.fight : `Fight stage ${stage}`,
    why: `Clear stage ${goal.clear} to ${opens.length ? 'open ' + joinNames(opens) : goal.goal}.`};
}
