import {retiredPartyConflict} from './retirementState.js';
import {recordCompanionDeed} from "./companionChronicle.js";
import {missionAwayIds,missionPartyConflict} from "./missionState.js";
import {hasMutantLootCapacity} from "./equipmentCatalog.js";
/** Client-side progression for the browser prototype. The eventual multiplayer backend must revalidate rewards. */
export const STAMINA_CAP=100;
export const STAMINA_REGEN_MS=2*60*1000;
export const AEST_OFFSET_MS=10*60*60*1000;
export const SWEEP_COUNTS=[2,5,10];
export const staminaFresh=(now=Date.now())=>({value:STAMINA_CAP,updatedAt:now});
/** Save.stage is the next playable campaign level, so the highest completed
 * level is one lower. Keep gates explicit to avoid unlocking rewards early.
 */
export function clearedCampaignStage(frontier){
 return Number.isSafeInteger(frontier)&&frontier>=1?frontier-1:0;
}
export function hasClearedCampaignStage(frontier,required){
 return Number.isSafeInteger(required)&&required>=1&&clearedCampaignStage(frontier)>=required;
}
export function settleStamina(state,now=Date.now()){
 const raw=Math.max(0,Math.min(STAMINA_CAP,Number(state?.value??STAMINA_CAP)||0));
 const stamp=Number.isFinite(Number(state?.updatedAt))?Math.min(now,Math.max(0,Number(state.updatedAt))):now;
 if(raw===STAMINA_CAP)return {value:STAMINA_CAP,updatedAt:now};
 const gained=Math.floor(Math.max(0,now-stamp)/STAMINA_REGEN_MS);
 const value=Math.min(STAMINA_CAP,raw+gained);
 return {value,updatedAt:value===STAMINA_CAP?now:stamp+gained*STAMINA_REGEN_MS};
}
export function staminaNextIn(state,now=Date.now()){
 const s=settleStamina(state,now);return s.value===STAMINA_CAP?0:Math.max(0,STAMINA_REGEN_MS-(now-s.updatedAt));
}
export function spendStamina(state,amount,now=Date.now()){
 const resolved=settleStamina(state,now);
 if(!Number.isSafeInteger(amount)||amount<=0||amount>resolved.value)return null;
 return {value:resolved.value-amount,updatedAt:resolved.value===STAMINA_CAP?now:resolved.updatedAt};
}
export function repeatStage(save,encounter,runs,now=Date.now()){
 if(retiredPartyConflict(save))return {ok:false,reason:'Return retired companions before starting this activity.'};

 if(missionPartyConflict(save))return {ok:false,reason:"A companion is away on a Sanctuary Mission. Collect or recall its team first."};
 if(!SWEEP_COUNTS.includes(runs))return {ok:false,reason:"Choose a 2×, 5×, or 10× sweep."};
 if(!encounter||!Number.isInteger(encounter.global)||encounter.global>=save.stage)return {ok:false,reason:"Clear this stage once to unlock stamina sweeps."};
 if(!hasMutantLootCapacity(save,encounter,runs))return {ok:false,reason:"Free "+runs+" gear slots before sweeping this mutant guardian. No stamina was spent."};
 const stamina=spendStamina(save.stamina,runs,now);
 if(!stamina)return {ok:false,reason:"Not enough stamina. Regenerates 1 every "+STAMINA_REGEN_MS/60000+" minutes."};
 return {ok:true,save:recordCompanionDeed({...save,stamina,wins:save.wins+runs,bones:save.bones+encounter.reward*runs,essence:save.essence+encounter.essence*runs},{kind:'sweeps',sourceId:encounter.global+':'+(save.wins+runs),target:encounter.enemy||encounter.name||'Campaign sweep',crew:save.formation||save.active,amount:runs,at:now}),reward:{runs,bones:encounter.reward*runs,essence:encounter.essence*runs,staminaUsed:runs}};
}
export function canAutoAdvance(wonGlobal,next,packPower,enabled){
 return !!enabled&&!!next&&Number.isFinite(packPower)&&Number.isFinite(wonGlobal)&&
 next.global===wonGlobal+1&&packPower>next.power;
}
/** Campaign autopilot only advances from a newly beaten frontier stage. */
export function autoJourneyNext(wonGlobal,unlockedStage,next,packPower,enabled,mode="cautious"){
 if(!enabled||wonGlobal!==unlockedStage||!next||next.global!==wonGlobal+1)return null;
 return mode==="continuous"||canAutoAdvance(wonGlobal,next,packPower,true)?next.global:null;
}
/** Calendar day for the game clock: fixed AEST (UTC+10), with no daylight-saving shift. */
export function todayKey(now=Date.now()){return new Date(now+AEST_OFFSET_MS).toISOString().slice(0,10);}
export function newDaily(now=Date.now()){return {date:todayKey(now),battleWins:0,sweepRuns:0,claimed:[]};}
export function dailyForNow(daily,now=Date.now()){
 if(!daily||daily.date!==todayKey(now))return newDaily(now);
 return {date:daily.date,battleWins:Math.max(0,Number(daily.battleWins)||0),sweepRuns:Math.max(0,Number(daily.sweepRuns)||0),claimed:Array.isArray(daily.claimed)?daily.claimed:[]};
}
export const DAILY_MISSIONS=[
 {id:"victory",name:"Prehistoric Hunter",target:3,key:"battleWins",reward:{bones:250,essence:1},description:"Win 3 battles today"},
 {id:"sweep",name:"Expedition Veteran",target:3,key:"sweepRuns",reward:{bones:400,essence:2},description:"Complete 3 stamina sweep runs"},
 {id:"apex",name:"Apex Predator",target:8,key:"battleWins",reward:{bones:900,essence:3},description:"Win 8 battles today"}
];
export function creditDaily(daily,{wins=0,sweeps=0},now=Date.now()){
 const state=dailyForNow(daily,now);
 return {...state,battleWins:state.battleWins+Math.max(0,wins),sweepRuns:state.sweepRuns+Math.max(0,sweeps)};
}
export function claimDaily(save,id,now=Date.now()){
 const mission=DAILY_MISSIONS.find(x=>x.id===id);
 const daily=dailyForNow(save.daily,now);
 if(!mission||daily.claimed.includes(id)||(daily[mission.key]||0)<mission.target)return {ok:false,reason:"Mission is not ready yet."};
 return {ok:true,save:{...save,bones:save.bones+mission.reward.bones,essence:save.essence+mission.reward.essence,daily:{...daily,claimed:[...daily.claimed,id]}},reward:mission.reward};
}
export function claimAllDaily(save,now=Date.now()){
 const daily=dailyForNow(save.daily,now);
 const ready=DAILY_MISSIONS.filter(m=>!daily.claimed.includes(m.id)&&(daily[m.key]||0)>=m.target);
 if(!ready.length)return {ok:false,reason:"No daily rewards are ready yet."};
 let current=save;const reward={};
 for(const mission of ready){
  const result=claimDaily(current,mission.id,now);
  if(!result.ok)return result; // The original save remains untouched unless the whole batch succeeds.
  current=result.save;
  for(const [key,value] of Object.entries(result.reward))reward[key]=(reward[key]||0)+value;
 }
 return {ok:true,save:current,reward,count:ready.length};
}
