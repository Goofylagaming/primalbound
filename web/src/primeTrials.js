import {settleStamina,spendStamina} from './progression.js';
import {weekStart} from './weeklyContracts.js';
import {MAX_PRIME_GROWTH,PRIME_GROWTH_TIER_STEP} from './growth.js';

export const PRIME_TRIAL_REPEAT_REWARD_LIMIT=3;
const MAX_CLEAR_COUNT=1_000_000;

export const PRIME_MASTERY=Object.freeze([
 Object.freeze({id:'ward',name:"Warden's Oath",rank:1,description:'Take 8% less damage in Prime Trials.'}),
 Object.freeze({id:'mender',name:'Lifeweaver',rank:2,description:'Healing restores 20% more Health in Prime Trials.'}),
 Object.freeze({id:'disruptor',name:'Sunder Answer',rank:3,description:'Take 18% less damage from telegraphed signature attacks in Prime Trials.'}),
 Object.freeze({id:'riposte',name:'Veilbreaker',rank:4,description:'Deal 15% more damage on the round after a Prime Trial telegraph.'}),
 Object.freeze({id:'triple-guard',name:'The Unbroken Crown',rank:5,description:'Take 10% less damage while all three companions are standing.'})
]);

const mechanic=(id,name,description,warning,pattern,period)=>Object.freeze({id,name,description,warning,pattern,period});
export const PRIME_TRIALS=Object.freeze([
 Object.freeze({id:'prime-trial-1',rank:1,name:'The Broken Crown',subtitle:'Face a guardian that tears through pack defenses.',sourceStage:9200,enemy:'FROSTFANG COLOSSUS · RIFTBOUND',icon:'♜',stamina:30,
  healthMultiplier:32,attackMultiplier:1.04,
  mechanic:mechanic('prime-sunder','Rift Sunder','A warned strike pierces pack defenses and weakens guard mitigation.','RIFT SUNDER','sunder',4),
  firstReward:Object.freeze({bones:25000,essence:25,shards:20}),repeatReward:Object.freeze({bones:5000,essence:5,shards:3}),mastery:'ward'}),
 Object.freeze({id:'prime-trial-2',rank:2,name:'The Venom Echo',subtitle:'Survive a guardian and its repeating mutation pulse.',sourceStage:9500,enemy:'THE TWILIGHT PREDATOR · VENOM ECHO',icon:'☣',stamina:40,
  healthMultiplier:32,attackMultiplier:1.07,
  mechanic:mechanic('prime-faultline','Shifting Faultline','A warned arena fracture strikes the whole pack and leaves unstable ground for two turns.','FAULTLINE PULSE','faultline',5),
  mutation:Object.freeze({id:'prime-venom-echo',kind:'PRIME ANOMALY',name:'Venom Echo',special:'venom-flood',attackName:'Echoing Venom Tide'}),
  firstReward:Object.freeze({bones:50000,essence:60,shards:45}),repeatReward:Object.freeze({bones:10000,essence:10,shards:5}),mastery:'mender'}),
 Object.freeze({id:'prime-trial-3',rank:3,name:'The Convergent Apex',subtitle:'Endure an apex cycle while twin jaws punish the whole warpack.',sourceStage:10000,enemy:'THE PRIMALBOUND EMPEROR · CONVERGENT APEX',icon:'✦',stamina:50,
  healthMultiplier:22,attackMultiplier:1.1,
  mechanic:mechanic('prime-apex-verdict','Convergent Verdict','The apex ascends below 60% Health, enrages below 25%, and telegraphs a pack-wide verdict.','CONVERGENT VERDICT','apex',4),
  mutation:Object.freeze({id:'prime-twin-jaws',kind:'PRIME ANOMALY',name:'Twin-Jawed Echo',special:'twin-jaws',attackName:'Twin Fang Barrage'}),
  firstReward:Object.freeze({bones:100000,essence:125,shards:90}),repeatReward:Object.freeze({bones:20000,essence:20,shards:10}),mastery:'disruptor'}),
 Object.freeze({id:'prime-trial-4',rank:4,name:'The Umbral Hunt',subtitle:'Break the Veilstalker’s shifting veil before its shadowed lunge finds the pack.',sourceStage:10000,creature:'apex-chimera',enemy:'VEILSTALKER · VEILBOUND PRIME',icon:'◈',stamina:55,
  healthMultiplier:26,attackMultiplier:1.12,
  mechanic:mechanic('prime-veil-lunge','Shadow Spear','A warned lunge hunts one companion through the Veilstalker’s fading veil.','SHADOW SPEAR','lunge',5),
  mutation:Object.freeze({id:'prime-veilstalker',kind:'PRIME ANOMALY',name:'Veilbound Stalker',special:'camouflage',attackName:'Phantom Pounce'}),
  firstReward:Object.freeze({bones:150000,essence:180,shards:135}),repeatReward:Object.freeze({bones:30000,essence:30,shards:12}),mastery:'riposte'}),
 Object.freeze({id:'prime-trial-5',rank:5,name:'The Firstlight Crown',subtitle:'Withstand the Frosthowl’s glacial chorus and its crownfall sweep.',sourceStage:10000,creature:'frosthowl',enemy:'FROSTHOWL LEVIATHAN · FIRSTLIGHT PRIME',icon:'✹',stamina:60,
  healthMultiplier:23,attackMultiplier:1.08,
  mechanic:mechanic('prime-firstlight-cleave','Crownfall Chorus','A warned sweep strikes two companions while the Frosthowl’s roar batters the entire pack.','GLACIAL CHORUS','cleave',4),
  mutation:Object.freeze({id:'prime-firstlight',kind:'PRIME ANOMALY',name:'Firstlight Howl',special:'frost-howl',attackName:'Crownbreaking Howl'}),
  firstReward:Object.freeze({bones:250000,essence:300,shards:225}),repeatReward:Object.freeze({bones:50000,essence:50,shards:20}),mastery:'triple-guard'})
]);

const validCount=value=>Number.isSafeInteger(value)?Math.max(0,Math.min(MAX_CLEAR_COUNT,value)):0;
const masteryById=id=>PRIME_MASTERY.find(item=>item.id===id)||null;
const emptyRepeatClaims=()=>Object.fromEntries(PRIME_TRIALS.map(trial=>[trial.id,0]));

export function freshPrimeTrials(now=Date.now()){
 return {version:1,clears:Object.fromEntries(PRIME_TRIALS.map(trial=>[trial.id,0])),activeMastery:null,repeatWeek:weekStart(now),repeatClaims:emptyRepeatClaims()};
}

export function normalizePrimeTrials(raw,now=Date.now()){
 const fresh=freshPrimeTrials(now);
 if(!raw||typeof raw!=='object'||Array.isArray(raw))return fresh;
 const clears=Object.fromEntries(PRIME_TRIALS.map(trial=>[trial.id,validCount(raw.clears?.[trial.id])]));
 const unlockedMastery=new Set(PRIME_MASTERY.filter(item=>clears[PRIME_TRIALS[item.rank-1]?.id]>0).map(item=>item.id));
 const currentWeek=weekStart(now),validStoredWeek=Number.isSafeInteger(raw.repeatWeek)&&raw.repeatWeek>=0&&raw.repeatWeek<8_000_000_000_000_000&&weekStart(raw.repeatWeek)===raw.repeatWeek;
 const repeatWeek=validStoredWeek&&raw.repeatWeek>currentWeek?raw.repeatWeek:currentWeek,sameWeek=validStoredWeek&&raw.repeatWeek===repeatWeek;
 const repeatClaims=Object.fromEntries(PRIME_TRIALS.map(trial=>[trial.id,sameWeek?Math.max(0,Math.min(PRIME_TRIAL_REPEAT_REWARD_LIMIT,Math.floor(Number(raw.repeatClaims?.[trial.id])||0))):0]));
 return {version:1,clears,activeMastery:unlockedMastery.has(raw.activeMastery)?raw.activeMastery:null,repeatWeek,repeatClaims};
}

/** Each of the first four Prime Trial clears unlocks one 25% Prime Growth tier. */
export function unlockedPrimeGrowthCap(save,now=Date.now()){
 if(!Number.isSafeInteger(save?.stage)||save.stage<=10000)return 0;
 const state=normalizePrimeTrials(save?.primeTrials,now);
 let cap=0;
 for(const trial of PRIME_TRIALS.slice(0,Math.ceil(MAX_PRIME_GROWTH/PRIME_GROWTH_TIER_STEP))){
  if((state.clears[trial.id]||0)<1)break;
  cap+=PRIME_GROWTH_TIER_STEP;
 }
 return Math.min(MAX_PRIME_GROWTH,cap);
}

export function primeTrialBoard(save,now=Date.now(),campaignLength=10000){
 const state=normalizePrimeTrials(save?.primeTrials,now);
 return PRIME_TRIALS.map(trial=>{
  const clears=state.clears[trial.id]||0;
  const previous=PRIME_TRIALS[trial.rank-2];
  const campaignCleared=Number.isSafeInteger(save?.stage)&&save.stage>campaignLength;
  const unlocked=campaignCleared&&(!previous||(state.clears[previous.id]||0)>0);
  return {...trial,clears,firstCleared:clears>0,unlocked,status:!unlocked?'locked':clears?'cleared':'ready',
   repeatRewardsRemaining:Math.max(0,PRIME_TRIAL_REPEAT_REWARD_LIMIT-(state.repeatClaims[trial.id]||0)),
   masteryUnlocked:!!state.clears[trial.id]&&!!masteryById(trial.mastery)};
 });
}

export function primeTrialEncounter(id,encounters){
 const trial=PRIME_TRIALS.find(item=>item.id===id);
 const source=trial&&Array.isArray(encounters)?encounters[trial.sourceStage-1]:null;
 if(!trial||!source)return null;
 return {...source,name:trial.name,enemy:trial.enemy,creature:trial.creature||source.creature,boss:true,mutation:trial.mutation,
  primeTrial:{id:trial.id,rank:trial.rank,mechanic:trial.mechanic,healthMultiplier:trial.healthMultiplier,attackMultiplier:trial.attackMultiplier}};
}

export function preparePrimeTrial(save,id,encounters,now=Date.now()){
 const trial=PRIME_TRIALS.find(item=>item.id===id);
 if(!trial)return {ok:false,reason:'Unknown Prime Trial.'};
 const board=primeTrialBoard(save,now,encounters?.length||10000),entry=board.find(item=>item.id===id);
 if(!entry?.unlocked)return {ok:false,reason:save?.stage>(encounters?.length||10000)?'Clear the previous Prime Trial first.':'Clear campaign stage 10,000 to unlock Prime Trials.'};
 const stamina=settleStamina(save?.stamina,now);
 if(stamina.value<trial.stamina)return {ok:false,reason:'Not enough stamina. This trial requires '+trial.stamina+'.'};
 const encounter=primeTrialEncounter(id,encounters);
 if(!encounter)return {ok:false,reason:'Prime Trial encounter data is unavailable.'};
 return {ok:true,trial,encounter,firstClear:entry.clears===0,repeatRewardsRemaining:entry.repeatRewardsRemaining};
}

export function beginPrimeTrial(save,id,encounters,now=Date.now()){
 const ready=preparePrimeTrial(save,id,encounters,now);
 if(!ready.ok)return ready;
 const stamina=spendStamina(save.stamina,ready.trial.stamina,now);
 if(!stamina)return {ok:false,reason:'Not enough stamina. No resources were changed.'};
 return {...ready,save:{...save,stamina}};
}

export function completePrimeTrial(save,id,now=Date.now()){
 const trial=PRIME_TRIALS.find(item=>item.id===id);
 if(!trial)return {ok:false,reason:'Unknown Prime Trial.'};
 if(!primeTrialBoard(save,now,10000).find(item=>item.id===id)?.unlocked)return {ok:false,reason:'This Prime Trial is still locked.'};
 const state=normalizePrimeTrials(save?.primeTrials,now),clears=state.clears[id]||0;
 const firstClear=clears===0;
 const repeatRewardEligible=!firstClear&&(state.repeatClaims[id]||0)<PRIME_TRIAL_REPEAT_REWARD_LIMIT;
 const reward=firstClear?trial.firstReward:repeatRewardEligible?trial.repeatReward:{bones:0,essence:0,shards:0};
 const repeatClaims={...state.repeatClaims};
 if(repeatRewardEligible)repeatClaims[id]=(repeatClaims[id]||0)+1;
 const nextState={...state,clears:{...state.clears,[id]:Math.min(MAX_CLEAR_COUNT,clears+1)},repeatClaims};
 return {ok:true,trial,firstClear,repeatRewardEligible,reward,save:{...save,primeTrials:nextState,
  bones:(Number(save.bones)||0)+reward.bones,essence:(Number(save.essence)||0)+reward.essence,shards:(Number(save.shards)||0)+reward.shards}};
}

export function selectPrimeMastery(save,id,now=Date.now()){
 const state=normalizePrimeTrials(save?.primeTrials,now);
 if(id===null||id==='')return {ok:true,save:{...save,primeTrials:{...state,activeMastery:null}}};
 const mastery=masteryById(id);
 if(!mastery)return {ok:false,reason:'Unknown Prime Mastery.'};
 const required=PRIME_TRIALS[mastery.rank-1];
 if(!required||(state.clears[required.id]||0)<1)return {ok:false,reason:'Clear Prime Trial '+mastery.rank+' to unlock this mastery.'};
 return {ok:true,mastery,save:{...save,primeTrials:{...state,activeMastery:id}}};
}
