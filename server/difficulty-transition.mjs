import {decodeSave} from '../web/src/saveEncoding.js';
import {readDifficultyLadder} from '../web/src/difficultyLadderState.js';
/** Ordinary cloud writes cannot erase first-clear ledgers from an older client.
 * Explicit, archived history recovery uses the existing separate store option.
 */
export function difficultyTransitionProblem(currentSave,nextSave){
 try{
  const current=decodeSave(currentSave);
  if(current.difficultyLadder===undefined)return null;
  const before=readDifficultyLadder(current.difficultyLadder,current.stage);
  if(before.veteran===0)return null;
  const next=decodeSave(nextSave),after=readDifficultyLadder(next.difficultyLadder,next.stage);
  if(after.veteran<before.veteran||after.apex<before.apex)
   return 'This cloud save contains newer Difficulty Ladder progress. Update and reload Primalbound before saving; cloud progress was not changed. Use explicit cloud backup recovery to restore an older campaign.';
  return null;
 }catch{return 'Difficulty Ladder progress could not be safely verified. The current cloud save was not changed.';}
}
