import {hatchEgg,renameOffspring,speciesIdOf} from './breeding.js';
import {creditWeekly} from './weeklyContractActions.js';
export const eggToken=egg=>egg?JSON.stringify([egg.id,egg.parentA,egg.parentB,egg.speciesId,egg.startedAt,egg.readyAt,egg.genes,egg.inheritedMutation??null,egg.generation,...(egg.pattern?[egg.pattern]:[])]):null;
export const hatchlingNameToken=d=>d?JSON.stringify([d.id,speciesIdOf(d),d.name,d.parents,d.generation,d.hatchedAt]):null;
/** Recheck the exact displayed target inside the synchronous save commit. */
export function hatcheryAction({action,catalog,readSave,commit,clock=Date.now}){
 const check=save=>{
  if(!action||!['hatch','rename'].includes(action.type)||typeof action.expected!=='string')return {ok:false,reason:'Review this Hatchery action again.'};
  const target=action.type==='hatch'?save.hatchery?.eggs?.find(e=>e.id===action.id):save.dinos?.find(d=>d.id===action.id&&d.owned&&d.id.startsWith('bred-'));
  const token=action.type==='hatch'?eggToken(target):hatchlingNameToken(target);
  return !target||token!==action.expected?{ok:false,reason:action.type==='hatch'?'This egg changed or is no longer available. Check the Hatchery again.':'This hatchling or its name changed. Reopen Rename before saving.'}:{ok:true};
 };
 const initial=check(readSave());if(!initial.ok)return initial;
 let childId,acceptedAt;
 return commit(save=>{
  const current=check(save);if(!current.ok)return current;
  if(action.type==='rename')return renameOffspring(save,action.id,action.name);
  const now=acceptedAt??clock();if(!Number.isSafeInteger(now)||now<0||now>1e14)return {ok:false,reason:'The Hatchery clock is unavailable.'};
  if(save.hatchery.eggs.find(e=>e.id===action.id).readyAt>now)return {ok:false,reason:'This egg is still incubating.'};
  const result=hatchEgg(save,action.id,catalog,acceptedAt??now,childId);if(!result.ok)return result;
  childId=result.child.id;acceptedAt=result.child.hatchedAt;
  return {...result,save:creditWeekly(result.save,{type:'hatch',count:1},acceptedAt)};
 });
}
