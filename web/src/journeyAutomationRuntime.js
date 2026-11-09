import {autoJourneyNext,settleStamina} from './progression.js';
import {inventoryCapacity} from './facilityState.js';
import {readJourneyLimits} from './journeyAutomationState.js';
const stopped=(code,reason)=>({next:null,code,reason});
/** The same pure decision is used after live and offline campaign victories. */
export function journeyAutoDecision({wonStage,next,packPower,save,now,lootCount=0,units=[],completedBattles=0,tierSize=1000}){
 if(!save?.autoAdvance)return stopped('disabled','Auto Advance is off.');
 if(!next)return stopped('complete','The campaign is complete.');
 if(wonStage!==save.stage||next.global!==wonStage+1)return stopped('frontier','Auto Journey only continues from a newly cleared frontier.');
 let limits;try{limits=readJourneyLimits(save);}catch{return stopped('invalid-settings','Journey settings are invalid. Restore a valid save before continuing.');}
 if(!Number.isSafeInteger(completedBattles)||completedBattles<0||!Number.isSafeInteger(lootCount)||lootCount<0)return stopped('invalid-session','Journey session data is invalid. Start a new campaign fight.');
 if(limits&&completedBattles>=limits.maxBattles)return stopped('battle-limit','Battle limit reached: '+completedBattles+' / '+limits.maxBattles+' victories.');
 if(limits?.targetStage&&wonStage>=limits.targetStage)return stopped('target-stage','Target stage '+limits.targetStage+' cleared.');
 if(save.healthStop&&units.length){
  if(units.some(unit=>!Number.isFinite(unit.hp)||!Number.isFinite(unit.max)||unit.max<=0||unit.hp<0||unit.hp>unit.max))return stopped('invalid-health','Pack Health is unavailable. Start a new fight after reviewing the pack.');
  if(units.reduce((sum,unit)=>sum+unit.hp,0)*100<=units.reduce((sum,unit)=>sum+unit.max,0)*save.healthStop)return stopped('health','Remaining pack Health reached the '+save.healthStop+'% stop.');
 }
 if(save.guardianStop&&next.boss)return stopped('guardian','Stopped before the next Guardian.');
 if(save.tierStop&&wonStage%tierSize===0)return stopped('tier','Stopped before a new Expedition Tier.');
 if(save.staminaStop&&settleStamina(save.stamina,now).value<=save.staminaStop)return stopped('stamina','Stamina reached the '+save.staminaStop+' stop.');
 if(save.storageStop&&(save.inventory?.items?.length??0)+lootCount>=Math.ceil(inventoryCapacity(save)*(limits?.storagePercent??90)/100))return stopped('storage','Gear storage reached the '+(limits?.storagePercent??90)+'% stop.');
 if(limits?.tonicReserve&&(!Number.isSafeInteger(save.workshop?.tonics)||save.workshop.tonics<=limits.tonicReserve))return stopped('tonic-reserve','Stored stamina tonics reached the reserve of '+limits.tonicReserve+'. No tonic was consumed.');
 const index=autoJourneyNext(wonStage,save.stage,next,packPower,save.autoAdvance,save.autoMode);
 return index?{next:index,code:'continue',reason:'Continuing to stage '+index+'.'}:stopped('threat','Cautious mode stopped: pack power does not exceed the next threat.');
}
