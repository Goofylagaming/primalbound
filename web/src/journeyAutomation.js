import {settleStamina} from './progressionState.js';
import {inventoryCapacity} from './facilityState.js';
import {normalizeJourneyLimits} from './journeyAutomationState.js';
const stop=(code,reason)=>({next:null,code,reason});
/** Pure shared post-victory decision for online and offline campaign journeys. */
export function campaignJourneyDecision(wonStage,next,packPower,save,now,lootCount=0,units=[],runCount=1){
 if(!save.autoAdvance)return stop('disabled','Auto Advance is off.');
 if(wonStage!==save.stage)return stop('replay','Replayed stages do not start automatic frontier progression.');
 if(!next)return stop('complete','The campaign is complete.');
 if(!Number.isSafeInteger(wonStage)||wonStage<1||next.global!==wonStage+1)return stop('invalid','The next campaign stage could not be verified.');
 const limits=normalizeJourneyLimits(save);
 if(limits.journeyStopStage&&wonStage>=limits.journeyStopStage)return stop('target','Target stage '+limits.journeyStopStage+' cleared.');
 if(limits.journeyRunLimit&&runCount>=limits.journeyRunLimit)return stop('limit','Journey limit of '+limits.journeyRunLimit+' fights reached.');
 if(save.healthStop&&units.length){
  const hp=units.reduce((n,u)=>n+u.hp,0),max=units.reduce((n,u)=>n+u.max,0);
  if(!Number.isFinite(hp)||!Number.isFinite(max)||max<=0)return stop('invalid-health','Pack Health could not be verified.');
  if(hp*100<=max*save.healthStop)return stop('health','Remaining pack Health is at or below '+save.healthStop+'%.');
 }
 if(save.guardianStop&&next.boss)return stop('boss','Paused before the next Elite or boss.');
 if(save.tierStop&&wonStage%1000===0)return stop('tier','Paused before the next Expedition Tier.');
 if(save.staminaStop&&settleStamina(save.stamina,now).value<=save.staminaStop)return stop('stamina','Stamina is at or below '+save.staminaStop+'.');
 const storage=limits.journeyStoragePercent||90;
 if(save.storageStop&&(save.inventory?.items?.length??0)+lootCount>=Math.ceil(inventoryCapacity(save)*storage/100))return stop('storage','Gear storage has reached the '+storage+'% stop threshold.');
 const margin=limits.journeyPowerMargin||0;
 if(save.autoMode!=='continuous'||margin>0){
  if(!Number.isFinite(packPower)||!Number.isFinite(next.power)||!(packPower>next.power*(1+margin/100)))return stop('power',margin?'Pack Power must exceed the next threat by more than '+margin+'%.':'Pack Power does not exceed the next threat.');
 }
 return {next:next.global,code:'ready',reason:'Next frontier stage ready.'};
}
/** Recheck after rewards, immediately before a delayed automatic battle starts. */
export function reviewJourneyContinuation(save,finished,next,packPower,now,memberIds){
 if(finished?.ladder)return stop('ladder','Difficulty Ladder fights never start Auto Journey.');
 if(!finished?.ended||!finished.victory||finished.autoNext!==next?.global||finished.index+1!==next?.global||save.stage!==next.global)return stop('changed','The Journey frontier changed. Start the next fight manually.');
 if(save.offlineJourney)return stop('offline','Resolve or cancel the prepared Offline Journey first.');
 if(JSON.stringify(memberIds)!==JSON.stringify(finished.units?.map(unit=>unit.id)))return stop('crew','The battle pack changed. Review it before starting another fight.');
 return campaignJourneyDecision(finished.index,next,packPower,{...save,stage:finished.index},now,0,finished.units,finished.journeyCount||1);
}
