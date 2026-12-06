import {STAMINA_CAP,settleStamina,todayKey} from './progressionState.js';
import {normalizeRecovery,REST_AMOUNT,BREW_AMOUNT,BREW_HERBS,BREW_BONES,BREW_COOLDOWN_MS} from './staminaRecovery.js';
function addEnergy(save,amount,now){
 const stamina=settleStamina(save.stamina,now);
 const gained=Math.min(amount,STAMINA_CAP-stamina.value);
 return {gained,stamina:{value:stamina.value+gained,updatedAt:stamina.value+gained===STAMINA_CAP?now:stamina.updatedAt}};
}
export function takeCampRest(save,now=Date.now()){
 const recovery=normalizeRecovery(save.recovery);
 if(recovery.day===todayKey(now))return {ok:false,reason:"Daily camp rest already used."};
 const recovered=addEnergy(save,REST_AMOUNT,now);
 if(!recovered.gained)return {ok:false,reason:"Stamina already full."};
 return {ok:true,gained:recovered.gained,save:{...save,stamina:recovered.stamina,recovery:{...recovery,day:todayKey(now)}}};
}
export function brewStamina(save,now=Date.now()){
 const recovery=normalizeRecovery(save.recovery);
 if(recovery.lastBrew&&now-recovery.lastBrew<BREW_COOLDOWN_MS)return {ok:false,reason:"Herb tonic is still cooling down."};
 const herbs=Number(save.idle?.herbs)||0;
 if(herbs<BREW_HERBS||save.bones<BREW_BONES)return {ok:false,reason:"Need 8 Herbs and 250 Bones."};
 const recovered=addEnergy(save,BREW_AMOUNT,now);
 if(!recovered.gained)return {ok:false,reason:"Stamina already full."};
 return {ok:true,gained:recovered.gained,save:{...save,stamina:recovered.stamina,bones:save.bones-BREW_BONES,
  idle:{...save.idle,herbs:herbs-BREW_HERBS},recovery:{...recovery,lastBrew:now}}};
}
