import {STAMINA_CAP,settleStamina,todayKey} from "./progression.js";
export const REST_AMOUNT=35, BREW_AMOUNT=25, BREW_HERBS=8, BREW_BONES=250, BREW_COOLDOWN_MS=30*60*1000;
export function normalizeRecovery(raw){
 return {day:typeof raw?.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(raw.day)?raw.day:"",
 lastBrew:Number.isFinite(Number(raw?.lastBrew))?Math.max(0,Math.floor(Number(raw.lastBrew))):0};
}
export const brewReadyIn=(save,now=Date.now())=>Math.max(0,normalizeRecovery(save?.recovery).lastBrew+BREW_COOLDOWN_MS-now);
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
