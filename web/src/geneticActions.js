import {forgeHybrid,recoverPastDNA} from './geneticsTransactions.js';
import {acquireMutation} from './mutationActions.js';
import {encounters,species,speciesForDino,money} from './game.js';
export function claimPastDNA({save,setSave,showMessage}){
  const outcome=recoverPastDNA(save,encounters);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(prev=>{const latest=recoverPastDNA(prev,encounters);return latest.ok?latest.save:prev;});
  showMessage("Recovered "+outcome.amount+" DNA from "+outcome.stages+" mutant guardians.");
 }
export function evolveHybrid({save,setSave,showMessage},id){
  const outcome=forgeHybrid(save,id);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(prev=>{const latest=forgeHybrid(prev,id);return latest.ok?latest.save:prev;});
  showMessage(outcome.hybrid.species+" evolved!");
 }
export function applyTrait({save,setSave,showMessage},dinoId,traitId){
   const outcome=acquireMutation(save,dinoId,traitId,species);
   if(!outcome.ok){showMessage(outcome.reason);return;}
   if(!window.confirm("Permanently give "+(save.dinos.find(x=>x.id===dinoId)?.name||speciesForDino(save.dinos.find(x=>x.id===dinoId))?.name)+" "+outcome.mutation.name+"? This uses "+outcome.mutation.shards+" Mutation Shards and "+money(outcome.mutation.bones)+" Bones."))return;
   setSave(current=>{const latest=acquireMutation(current,dinoId,traitId,species);return latest.ok?latest.save:current;});
   showMessage(outcome.mutation.name+" successfully evolved!");
 }
