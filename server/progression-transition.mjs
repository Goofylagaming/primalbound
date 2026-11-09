import {decodeSave} from '../web/src/saveEncoding.js';
import {PROGRESSION_GOALS} from '../web/src/progressionMilestones.js';
const known=new Set(PROGRESSION_GOALS.map(g=>g.id));
const ids=value=>new Set((Array.isArray(value)?value:[]).filter(id=>known.has(id)));
/** Prevent old tabs or ordinary uploads erasing new permanent rewards. Recovery is separate. */
export function progressionTransitionProblem(previous,next){
  try{
    const before=decodeSave(previous)?.journey,after=decodeSave(next)?.journey;
    const beforeClaimed=ids(before?.claimed),afterClaimed=ids(after?.claimed);
    const beforeEarned=new Set([...ids(before?.earned),...beforeClaimed]);
    const afterEarned=new Set([...ids(after?.earned),...afterClaimed]);
    if([...beforeClaimed].some(id=>!afterClaimed.has(id))||[...beforeEarned].some(id=>!afterEarned.has(id)))
      return 'This save would remove recorded Legacy or Collection milestones. Update Primalbound or use explicit archived recovery; cloud progress was not changed.';
    return null;
  }catch{return 'Progression records could not be verified. The current cloud save was not changed.';}
}
