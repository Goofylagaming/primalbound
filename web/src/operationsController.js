import {dispatchOperation,startOperationNode,resolveOperationNode,extractOperation,researchProject} from "./expeditionOperations.js";

export async function dispatchFieldOperation(save,review,setSave,showMessage){
 const now=Date.now(),result=dispatchOperation(save,review,now);
 if(!result.ok){showMessage(result.reason);return;}
 setSave(previous=>{const latest=dispatchOperation(previous,review,now);return latest.ok?latest.save:previous;});
 showMessage("Field crew dispatched. Encounters and cargo are now fixed.");
}
export async function startOperationEncounter({id,save,combat,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage}){
 if(battleStartLock.current||combat)return;
 battleStartLock.current=true;setBattlePreparing(true);
 try{
  const prepared=startOperationNode(save,id);if(!prepared.ok){showMessage(prepared.reason);return;}
  const engine=await loadCombatEngine(),initial=engine.createBattle(prepared.encounter,prepared.snapshot.party,prepared.snapshot.save);
  setSave(previous=>{const latest=startOperationNode(previous,id);return latest.ok?latest.save:previous;});
  setCombat({...initial,operationId:id,operationNodeIndex:save.operations.active.cleared,operationEncounter:prepared.encounter,operationParty:prepared.snapshot.party,autoNext:null});setPaused(false);
 }catch(error){
  setSave(previous=>{const active=previous.operations?.active;if(!active||active.id!==id)return previous;return {...previous,operations:{...previous.operations,active:{...active,nodeStarted:false}}};});
  showMessage(error.message||"Unable to start operation encounter");
 }finally{battleStartLock.current=false;setBattlePreparing(false);}
}
export function extractFieldOperation(save,id,setSave,showMessage){
 const result=extractOperation(save,id);if(!result.ok){showMessage(result.reason);return;}
 setSave(previous=>{const latest=extractOperation(previous,id);return latest.ok?latest.save:previous;});
 showMessage(`Cargo extracted: +${new Intl.NumberFormat().format(result.rewards.bones)} Bones · ${result.rewards.fossils} fossils · ${result.rewards.insight} Research Insight.${result.rewards.challenge?.cleared?" "+result.rewards.challenge.medal+" earned!":""}`);
}
export function investResearch(save,id,setSave,showMessage){
 const result=researchProject(save,id);if(!result.ok){showMessage(result.reason);return;}
 setSave(previous=>{const latest=researchProject(previous,id);return latest.ok?latest.save:previous;});
 showMessage("Research advanced to level "+result.level+".");
}
export function finishOperationBattle(save,combat,progressed,won,setSave,setCombat,showMessage){
 const result=resolveOperationNode(save,combat.operationId,won);
 if(!result.ok){showMessage(result.reason);setCombat({...progressed,autoNext:null});return;}
 setSave(previous=>{const latest=resolveOperationNode(previous,combat.operationId,won);return latest.ok?latest.save:previous;});
 const line=won?(result.save.operations.active.status==="ready"?"FINAL NODE CLEARED · Extract your field cargo.":"NODE CLEARED · Continue or extract your cargo."):"CREW WITHDREW · Cleared cargo remains safe to extract.";
 const feed=progressed.feed.map(entry=>entry==="VICTORY — rewards collected!"?"VICTORY — field cargo secured for extraction.":entry);
 const cargo=won?result.save.operations.active.cargo.at(-1):null;
 setCombat({...progressed,feed:[...feed,line].slice(-8),autoNext:null,lootDrops:[],operationCargo:cargo,operationResult:won?"cleared":"withdrawn"});showMessage(line);
}
