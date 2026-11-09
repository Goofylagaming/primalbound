import {EQUIPMENT,GEAR_MAX_LEVEL,gearDefinition,gearUpgradeCost,itemNumbers,equipmentStats} from './equipmentCatalog.js';
import {quoteGearSalvage,salvageGearSelection} from './gearSalvage.js';
import {duplicateSetUpgrade} from './equipment.js';
import {equipmentBuildEditReason} from './equipmentBuildActivation.js';
import {savedGearReferences,gearOwners} from './gearProtection.js';

const fail=reason=>({ok:false,reason});
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=100;
const balance=value=>Number.isFinite(value)&&value>=0&&value<=Number.MAX_SAFE_INTEGER;
const zeros=()=>({bones:0,stones:0});
function getItem(save,uid){
 if(!validId(uid)||!Array.isArray(save?.inventory?.items))return null;
 const matches=save.inventory.items.filter(item=>item?.uid===uid);
 const item=matches.length===1?matches[0]:null;
 return item&&gearDefinition(item.baseId)&&Number.isInteger(item.level)&&item.level>=1&&item.level<=GEAR_MAX_LEVEL?item:null;
}
function snapshot(save,item){
 const definition=gearDefinition(item.baseId);
 return {uid:item.uid,baseId:item.baseId,name:definition.name,rarity:definition.rarity,level:item.level,
  obtainedAt:item.obtainedAt??0,locked:item.locked===true,numbers:itemNumbers(item),
  owners:gearOwners(save,item.uid),presets:savedGearReferences(save,item.uid)};
}
function consumable(save,item){
 if(item.locked===true)return 'This item is locked. Unlock it before consuming or reforging it.';
 if(gearOwners(save,item.uid).length)return 'Unequip this item before consuming or reforging it.';
 if(savedGearReferences(save,item.uid).length)return 'This item is referenced by a saved equipment build. Replace or remove that preset first.';
 return null;
}
/** Fixed deterministic recipe: keep the set, tier, level-one quality and UID. */
export function setReforgeCost(definition){
 const tier=definition?.expeditionTier;
 return definition?.setId&&Number.isSafeInteger(tier)&&tier>=2&&tier<=10?{bones:600*tier,stones:15*tier}:null;
}
export function forgeAffordability(save,cost){
 const bones=save?.bones,stones=save?.idle?.stones??0;
 if(!balance(bones)||!balance(stones))return fail('Invalid resource balances. No forge changes were made.');
 if(bones<cost.bones||stones<cost.stones)return fail(`Requires ${cost.bones} Bones and ${cost.stones} Stone. No resources were spent.`);
 return {ok:true};
}
/** Pure canonical review; contains no wallet totals, so harmless earnings do not stale it. */
export function reviewGearForge(save,request,context={}){
 if(!save||!Array.isArray(save.inventory?.items))return fail('Equipment inventory is unavailable.');
 const kind=request?.kind;
 if(!['upgrade','duplicate','reforge','salvage'].includes(kind))return fail('Choose a valid Gear Forge action.');
 const globalLock=equipmentBuildEditReason(save,[],context);if(globalLock)return fail(globalLock);
 let choice,inputs=[],outputs=[],cost=zeros(),reward=zeros(),removed=[],items=save.inventory.items;
 if(kind==='salvage'){
  if(!Array.isArray(request.uids)||!request.uids.length||request.uids.length>1000||!request.uids.every(validId)||new Set(request.uids).size!==request.uids.length)return fail('Select different spare items for salvage.');
  choice={kind,uids:[...request.uids].sort()};
  const quote=quoteGearSalvage(save,choice.uids,EQUIPMENT);if(!quote.ok)return quote;
  inputs=choice.uids.map(uid=>getItem(save,uid));
  if(inputs.some(item=>!item))return fail('A selected item changed. Review the forge again.');
  reward=quote.reward;removed=choice.uids;
  items=items.filter(item=>!removed.includes(item.uid));
 }else{
  const item=getItem(save,request.uid);if(!item)return fail('The selected equipment is missing or invalid.');
  const definition=gearDefinition(item.baseId),owners=gearOwners(save,item.uid);
  const reason=equipmentBuildEditReason(save,owners.map(row=>row.owner),context);if(reason)return fail(reason);
  inputs=[item];
  if(kind==='upgrade'){
   const level=request.toLevel;
   if(!Number.isInteger(level)||level<=item.level||level>GEAR_MAX_LEVEL)return fail(`Choose a target level above ${item.level}, up to ${GEAR_MAX_LEVEL}.`);
   choice={kind,uid:item.uid,toLevel:level};
   for(let current=item.level;current<level;current++){const step=gearUpgradeCost(current);cost.bones+=step.bones;cost.stones+=step.stones;}
   outputs=[{...item,level}];
  }else if(kind==='duplicate'){
   const donor=getItem(save,request.donorUid);
   if(!definition.setId||!donor||donor.uid===item.uid||donor.baseId!==item.baseId||donor.level!==1||!gearUpgradeCost(item.level))return fail('Choose a different level-one spare of this exact set piece and tier.');
   const reason=consumable(save,donor);if(reason)return fail(reason);
   if(!Number.isSafeInteger(save.stage)||save.stage<=definition.unlock)return fail(`Clear stage ${definition.unlock} before upgrading this set piece.`);
   choice={kind,uid:item.uid,donorUid:donor.uid};inputs.push(donor);removed=[donor.uid];
   cost={bones:gearUpgradeCost(item.level).bones,stones:0};outputs=[{...item,level:item.level+1}];
  }else{
   const reason=consumable(save,item);if(reason)return fail(reason);
   cost=setReforgeCost(definition);
   if(!cost||item.level!==1)return fail('Only level-one set pieces can be reforged. Upgraded and Ancient gear are preserved.');
   const target=EQUIPMENT.find(entry=>entry.setId===definition.setId&&entry.expeditionTier===definition.expeditionTier&&entry.slot===request.slot);
   if(!target||target.id===item.baseId)return fail('Choose a different slot in the same set and tier.');
   if(!Number.isSafeInteger(save.stage)||save.stage<=target.unlock)return fail(`Clear stage ${target.unlock} before reforging this tier.`);
   choice={kind,uid:item.uid,slot:target.slot};outputs=[{...item,baseId:target.id}];
  }
  const byId=new Map(outputs.map(item=>[item.uid,item]));
  items=items.filter(item=>!removed.includes(item.uid)).map(item=>byId.get(item.uid)||item);
 }
 const inventory={...save.inventory,items};
 const owners=[...new Set(inputs.flatMap(item=>gearOwners(save,item.uid).map(row=>row.owner)))].sort();
 const wearerStats=owners.map(id=>({id,before:equipmentStats(id,save.inventory),after:equipmentStats(id,inventory)}));
 const review={version:1,choice,inputs:inputs.map(item=>snapshot(save,item)),outputs:outputs.map(item=>snapshot(save,item)),
  cost,reward,removed:[...removed],wearerStats};
 return {ok:true,review};
}
/** Exact re-review, then one immutable transaction. No partial spending or rewards. */
export function applyGearForge(save,planned,context={}){
 if(!planned?.ok||!planned.review)return fail('Review the Gear Forge action first.');
 const latest=reviewGearForge(save,planned.review.choice,context);if(!latest.ok)return latest;
 if(JSON.stringify(latest.review)!==JSON.stringify(planned.review))return fail('The selected items, wearers or saved builds changed. Review the forge again.');
 const {choice,cost,reward,outputs}=latest.review;
 const funds=forgeAffordability(save,cost);if(!funds.ok)return funds;
 if(!balance(save.bones-cost.bones+reward.bones)||!balance((save.idle?.stones??0)-cost.stones+reward.stones))return fail('Resource totals would exceed the safe limit. No changes were made.');
 if(choice.kind==='salvage'){
  const result=salvageGearSelection(save,choice.uids,EQUIPMENT);
  return result.ok?{ok:true,save:result.save,review:latest.review}:result;
 }
 if(choice.kind==='duplicate'){
  const result=duplicateSetUpgrade(save,choice.uid,choice.donorUid,latest.review.inputs[0].level);
  return result.ok?{ok:true,save:result.save,review:latest.review}:result;
 }
 const output=outputs[0];
 return {ok:true,review:latest.review,save:{...save,bones:save.bones-cost.bones,
  idle:{...save.idle,stones:(save.idle?.stones??0)-cost.stones},
  inventory:{...save.inventory,items:save.inventory.items.map(item=>item.uid===output.uid?{...item,baseId:output.baseId,level:output.level}:item)}}};
}
/** Module loading must finish before reading the latest save/context in commit. */
export function gearForgeAction({planned,readContext=()=>({}),commit}){
 return commit(save=>applyGearForge(save,planned,readContext()));
}
