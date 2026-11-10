import {researchRegion} from './regionalResearch.js';
import {dispatchOperation,startOperationNode,resolveOperationNode,extractOperation,researchProject} from "./expeditionOperations.js";

export async function dispatchFieldOperation(save,review,setSave,showMessage){
 const now=Date.now(),result=dispatchOperation(save,review,now);
 if(!result.ok){showMessage(result.reason);return;}
 setSave(previous=>{const latest=dispatchOperation(previous,review,now);return latest.ok?latest.save:previous;});
 showMessage("Field crew dispatched. Encounters and cargo are now fixed.");
}
export async function startOperationEncounter({id,save,readSave=()=>save,combat,readCombat=()=>combat,battleStartLock,setBattlePreparing,setSave,setCombat,setPaused,loadCombatEngine,showMessage}){
 if(battleStartLock.current||combat)return;
 battleStartLock.current=true;setBattlePreparing(true);
 try{
  const prepared=startOperationNode(readSave(),id);if(!prepared.ok){showMessage(prepared.reason);return;}
  const original=readSave().operations.active,identity=JSON.stringify({node:original.cleared,token:original.token,encounter:prepared.encounter,snapshot:prepared.snapshot,packBond:original.packBond,weather:original.weather,rareChance:original.rareChance,fossilRecovery:original.fossilRecovery,fieldOpportunity:original.fieldOpportunity,discovery:original.discovery,biomeAdaptation:original.biomeAdaptation});
  const engine=await loadCombatEngine(),current=readSave(),latest=startOperationNode(current,id),run=current.operations?.active;
  if(readCombat()||!latest.ok||JSON.stringify({node:run?.cleared,token:run?.token,encounter:latest.encounter,snapshot:latest.snapshot,packBond:run?.packBond,weather:run?.weather,rareChance:run?.rareChance,fossilRecovery:run?.fossilRecovery,fieldOpportunity:run?.fieldOpportunity,discovery:run?.discovery,biomeAdaptation:run?.biomeAdaptation})!==identity){showMessage("This operation changed while combat loaded. Review its current node.");return;}
  const initial=engine.createBattle(latest.encounter,latest.snapshot.party,latest.snapshot.save);
  setSave(previous=>{const ready=startOperationNode(previous,id);return ready.ok&&previous.operations.active.cleared===run.cleared&&previous.operations.active.token===run.token?ready.save:previous;});
  setCombat({...initial,operationId:id,operationToken:run.token,operationNodeIndex:run.cleared,operationEncounter:latest.encounter,operationParty:latest.snapshot.party,autoNext:null});setPaused(false);
 }catch(error){
  setSave(previous=>{const active=previous.operations?.active;if(!active||active.id!==id)return previous;return {...previous,operations:{...previous.operations,active:{...active,nodeStarted:false}}};});
  showMessage(error.message||"Unable to start operation encounter");
 }finally{battleStartLock.current=false;setBattlePreparing(false);}
}
export function extractFieldOperation(save,id,setSave,showMessage){
 const result=extractOperation(save,id);if(!result.ok){showMessage(result.reason);return;}
 setSave(previous=>{const latest=extractOperation(previous,id);return latest.ok?latest.save:previous;});
 showMessage(`Cargo extracted: +${new Intl.NumberFormat().format(result.rewards.bones)} Bones · ${result.rewards.fossils} fossils · ${result.rewards.insight} Research Insight.${result.rewards.opportunityCompleted?(result.rewards.materials.herbs+result.rewards.materials.stones>0?" Regional opportunity completed: +"+result.rewards.materials.herbs+" Herbs / +"+result.rewards.materials.stones+" Stone.":" Regional opportunity completed."):""}${result.rewards.challenge?.cleared?" "+result.rewards.challenge.medal+" earned!":""}`);
}
export function investResearch(save,id,setSave,showMessage){
 const result=researchProject(save,id);if(!result.ok){showMessage(result.reason);return;}
 setSave(previous=>{const latest=researchProject(previous,id);return latest.ok?latest.save:previous;});
 showMessage("Research advanced to level "+result.level+".");
}
export function finishOperationBattle(save,combat,progressed,won,setSave,setCombat,showMessage){
 const result=resolveOperationNode(save,combat.operationId,won,combat.operationNodeIndex,combat.operationToken);
 if(!result.ok){showMessage(result.reason);setCombat({...progressed,autoNext:null});return;}
 setSave(previous=>{const latest=resolveOperationNode(previous,combat.operationId,won,combat.operationNodeIndex,combat.operationToken);return latest.ok?latest.save:previous;});
 const line=won?(result.save.operations.active.status==="ready"?"FINAL NODE CLEARED · Extract your field cargo.":"NODE CLEARED · Continue or extract your cargo."):"CREW WITHDREW · Cleared cargo remains safe to extract.";
 const feed=progressed.feed.map(entry=>entry==="VICTORY — rewards collected!"?"VICTORY — field cargo secured for extraction.":entry);
 const cargo=won?result.save.operations.active.cargo.at(-1):null;
 setCombat({...progressed,feed:[...feed,line].slice(-8),autoNext:null,lootDrops:[],operationCargo:cargo,operationResult:won?"cleared":"withdrawn"});showMessage(line);
}

export function researchRegionalOutlook(save,review,setSave,showMessage){
 const result=researchRegion(save,review);if(!result.ok){showMessage(result.reason);return;}
 setSave(previous=>{const latest=researchRegion(previous,review);return latest.ok?latest.save:previous;});
 showMessage(result.project.name+" researched for this region. Held jobs keep their original terms.");
}
