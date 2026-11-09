import {decodeSave} from '../web/src/saveEncoding.js';
import {PROGRESSION_GOALS} from '../web/src/progressionMilestones.js';
const known=new Set(PROGRESSION_GOALS.map(g=>g.id));
const ids=value=>new Set((Array.isArray(value)?value:[]).filter(id=>known.has(id)));
/** Ordinary saves cannot erase durable purchases/genomes/claims. Explicit recovery is separate. */
export function progressionTransitionProblem(previous,next){
 try{
  const old=decodeSave(previous),fresh=decodeSave(next),before=old?.journey,after=fresh?.journey;
  const beforeClaimed=ids(before?.claimed),afterClaimed=ids(after?.claimed);
  const beforeEarned=new Set([...ids(before?.earned),...beforeClaimed]);
  const afterEarned=new Set([...ids(after?.earned),...afterClaimed]);
  if([...beforeClaimed].some(id=>!afterClaimed.has(id))||[...beforeEarned].some(id=>!afterEarned.has(id)))
   return 'This save would remove recorded Legacy or Collection milestones. Update Primalbound or use explicit archived recovery; cloud progress was not changed.';
  if(old?.progressionPerks?.habitats?.some((level,i)=>level>(fresh?.progressionPerks?.habitats?.[i]||0)))return 'This save would remove purchased habitat upgrades. Use explicit archived recovery instead; cloud progress was not changed.';
  for(const d of old?.dinos||[]){
   if(d.recessiveGenome===undefined)continue;
   const replacement=fresh?.dinos?.find(n=>n.id===d.id);
   if(JSON.stringify(d.recessiveGenome)!==JSON.stringify(replacement?.recessiveGenome))return 'This save would erase or reroll a recorded genome. Use explicit archived recovery instead; cloud progress was not changed.';
  }
  return null;
 }catch{return 'Progression records could not be verified. The current cloud save was not changed.';}
}
