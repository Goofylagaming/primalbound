import {applyEquipmentBuild} from './equipmentBuilds.js';
import {compareCombatBuilds} from './combatBuildProfile.js';

/** Derive a preview from the same canonical transition used on confirmation.
 * This is read-only: no controller, React setter, RNG, storage or account call.
 */
export function equipmentBuildComparison(save,planned,context={}){
 if(!planned?.ok||planned.review?.choice?.kind!=='activate')return {ok:false,reason:'Review a gear and battle-party switch to compare combat builds.'};
 try{
  const proposed=applyEquipmentBuild(save,planned,context);
  if(!proposed.ok)return {ok:false,reason:proposed.reason};
  return compareCombatBuilds(save,proposed.save);
 }catch{
  return {ok:false,reason:'Combat comparison is unavailable for this setup. No changes were made by the preview.'};
 }
}
