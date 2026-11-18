import {retiredPartyConflict} from './retirementState.js';
import {recordCompanionDeed} from "./companionChronicle.js";
import {missionAwayIds,missionPartyConflict} from "./missionState.js";
import {hasMutantLootCapacity} from "./equipmentCatalog.js";
import {SWEEP_COUNTS,spendStamina,STAMINA_REGEN_MS,dailyForNow,DAILY_MISSIONS} from "./progressionState.js";

/** Activity mutations load with their sweep, battle and reward screens. */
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
