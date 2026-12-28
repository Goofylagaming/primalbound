/** Isolated campaign rehearsals. No economy, save, clock, or live combat writes. */
import {plainMechanic} from './bossTactics.js';
import {encounters,speciesForDino} from './game.js';
import {createBattle,advanceBattle} from './combatV2.js';
import {bossDifficultyFor,bossMechanicFor} from './encounterMilestones.js';
import {formationOrder,normalizePackPresets} from './packPresets.js';
import {missionAwayIds} from './missionState.js';
import {PRIME_TRIALS,primeTrialBoard,primeTrialEncounter} from './primeTrials.js';
import {readPackShareCode,reviewSharedFormation} from './packShare.js';
import {EQUIPMENT_SLOTS} from './equipmentCatalog.js';
import {ranksToTalents} from './talentState.js';

export const TRAINING_TRIALS=20;
export const TRAINING_ROUND_CAP=120;
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=100;
const copy=value=>JSON.parse(JSON.stringify(value));
export function trainingEncounter(stage){
 return Number.isSafeInteger(stage)&&stage>=1&&stage<=encounters.length?encounters[stage-1]:null;
}
export function trainingPacks(save){
 const roster=Array.isArray(save?.dinos)?save.dinos:[];
 const active=save?.active,currentIsValid=Array.isArray(active)&&active.length>=1&&active.length<=3&&active.every(validId)&&new Set(active).size===active.length;
 const choices=[{id:'current',name:'Current pack',members:currentIsValid?formationOrder(save):active},...normalizePackPresets(save?.packPresets).slots];
 if(save?.trainingProject)choices.push({id:'project',name:'Sanctuary training project',members:[save.trainingProject.id]});
 return choices.map(choice=>{
  const members=Array.isArray(choice.members)?[...choice.members]:[];
  let reason='';
  if(!members.length||members.length>3||!members.every(validId)||new Set(members).size!==members.length)reason='Choose one to three different recruited companions.';
  else if(members.some(id=>roster.filter(d=>d?.id===id&&d.owned===true).length!==1))reason='A saved companion is missing or is no longer recruited.';
  else if(roster.some(d=>members.includes(d?.id)&&d.retired))reason='Return retired companions before practising with this pack.';
  else if(roster.some(d=>members.includes(d?.id)&&d.owned===true&&!speciesForDino(d)))reason='A companion species is unavailable.';
  if(choice.id==='project'&&members.some(id=>missionAwayIds(save).has(id)))reason='Wait for the project companion to return before practising.';
  const party=reason?[]:members.map(id=>roster.find(d=>d?.owned===true&&d.id===id)).filter(Boolean);
  return {...choice,members,party,available:!reason,reason};
 });
}
/** Ignore resource accrual and timestamps; invalidate reports for combat-relevant changes. */
export function trainingStateKey(save){
 return JSON.stringify({...(save?.progressionPerks?{progressionPerks:save.progressionPerks}:{}),stage:save?.stage,active:save?.active,formation:formationOrder(save),away:[...missionAwayIds(save)].sort(),dinos:(save?.dinos||[]).filter(d=>d?.owned),
  inventory:save?.inventory,claws:save?.idle?.claws,guard:save?.idle?.guard,titans:save?.titans,
  project:save?.trainingProject?.id,presets:normalizePackPresets(save?.packPresets),primeMastery:save?.primeTrials?.activeMastery||null});
}
export function trainingShortcuts(save){
 const frontier=Math.max(1,Math.min(encounters.length,Number.isSafeInteger(save?.stage)?save.stage:1));
 return {frontier,guardian:encounters.find(e=>e.global>=frontier&&e.boss)?.global??null,
  mutant:encounters.find(e=>e.global>=frontier&&e.mutation)?.global??null};
}
function validInitial(initial){
 return initial?.turn===0&&initial.ended===false&&initial.units?.length>0&&initial.units.length<=3&&initial.units.every(u=>Number.isFinite(u.attack)&&u.attack>=1&&Number.isFinite(u.max)&&u.max>=1)&&
  Number.isFinite(initial.enemyHP)&&initial.enemyHP>0&&Number.isFinite(initial.heroHP)&&initial.heroHP>0;
}
export function prepareTraining(save,stage,selection='current',trialId=null){
 const encounter=trialId?primeTrialEncounter(trialId,encounters):trainingEncounter(stage);
 if(!encounter)return {ok:false,reason:'Choose a campaign stage from 1 to 10,000.'};
 if(!Number.isSafeInteger(save?.stage)||save.stage<1||save.stage>encounters.length+1)return {ok:false,reason:'Campaign progress is unavailable. Reload your saved game first.'};
 if(trialId&&!PRIME_TRIALS.some(trial=>trial.id===trialId))return {ok:false,reason:'Choose an available Prime Trial.'};
 const all=trainingPacks(save),chosen=selection==='all'?all:all.filter(p=>p.id===selection);
 if(!chosen.length)return {ok:false,reason:'That saved pack no longer exists.'};
 const skipped=chosen.filter(p=>!p.available).map(({id,name,reason})=>({id,name,reason})),packs=[];
 for(const p of chosen.filter(p=>p.available)){
  try{
   const initial=copy(createBattle(encounter,p.party,save));
   if(!validInitial(initial))throw Error('Invalid battle statistics');
   packs.push({id:p.id,name:p.name,members:[...p.members],initial});
  }catch{skipped.push({id:p.id,name:p.name,reason:'This pack has invalid battle statistics. No progress was changed.'});}
 }
 if(!packs.length)return {ok:false,reason:skipped[0]?.reason||'Recruit a companion before practising.'};
 const trialLocked=trialId?!primeTrialBoard(save,Date.now(),encounters.length).find(item=>item.id===trialId)?.unlocked:false;
 return {ok:true,stage,trialId:trialId||null,encounter:copy(encounter),locked:trialId?trialLocked:stage>save.stage,fingerprint:trainingStateKey(save),packs,skipped,
  trials:TRAINING_TRIALS,maxRounds:TRAINING_ROUND_CAP};
}

export function prepareSharedTraining(save,stage,code,trialId=null){
 const plan=prepareTraining(save,stage,'current',trialId);
 if(!plan.ok)return plan;
 const review=reviewSharedFormation(save,code);
 if(!review.ok)return review;
 const shared=readPackShareCode(code);
 const inventory={items:[],equipped:{}};
 const party=review.members.map((id,index)=>{
  const member=shared.members[index];
  inventory.equipped[id]={};
  member.gear.forEach((baseId,slot)=>{
   if(!baseId)return;
   const uid='practice-'+index+'-'+slot;
   inventory.items.push({uid,baseId,level:1});
   inventory.equipped[id][EQUIPMENT_SLOTS[slot].id]=uid;
  });
  return {...save.dinos.find(dino=>dino.id===id),behaviour:member.behaviour,talents:ranksToTalents(member.talents)};
 });
 try{
  const initial=copy(createBattle(plan.encounter,party,{...save,inventory,primeTrials:{...save.primeTrials,activeMastery:shared.mastery}}));
  if(!validInitial(initial))throw Error('Invalid battle statistics');
  return {...plan,packs:[...plan.packs,{id:'shared',name:'Shared pack',members:review.members,initial}]};
 }catch{return {ok:false,reason:'A shared behaviour is incompatible with your matched companions. Try another build.'};}
}
/** Repeatable samples use the same seed schedule for every pack, not live battle RNG. */
export function trainingRandom(seed){
 let value=seed>>>0;
 return ()=>{value=(value+0x6D2B79F5)>>>0;let n=value;n=Math.imul(n^(n>>>15),n|1);n^=n+Math.imul(n^(n>>>7),n|61);return ((n^(n>>>14))>>>0)/4294967296;};
}
const sampleSeed=(stage,sample)=>(Math.imul(stage,2654435761)^Math.imul(sample+1,2246822519)^0x5052494D)>>>0;
const practiceLine=line=>line==='VICTORY — rewards collected!'?'PRACTICE VICTORY — no rewards awarded.':line==='DEFEAT — upgrade your party'?'PRACTICE DEFEAT — your real pack is unchanged.':line;
function frame(state,events){
 return {round:state.turn,telegraphLead:state.telegraphLead||0,mechanicEvent:state.last?.mechanicEvent?structuredClone(state.last.mechanicEvent):null,enemyHP:state.enemyHP,enemyMax:state.enemyMax,heroHP:state.heroHP,heroMax:state.heroMax,
  phase:state.mutationPhase||state.bossPhase,telegraph:state.telegraph,telegraphLabel:state.telegraphLabel,
  damage:state.last?.damage||0,received:state.last?.reply||0,healed:state.last?.heal||0,
  units:state.units.map(u=>({id:u.id,name:u.name,hp:u.hp,max:u.max})),events:events.map(practiceLine)};
}
export function simulateTrainingTrial(pack,encounter,sample=0,maxRounds=TRAINING_ROUND_CAP,includeReplay=false){
 if(!validInitial(pack?.initial)||!trainingEncounter(encounter?.global)||!Number.isSafeInteger(sample)||sample<0||sample>=TRAINING_TRIALS||
  !Number.isSafeInteger(maxRounds)||maxRounds<1||maxRounds>TRAINING_ROUND_CAP)throw new Error('Invalid practice simulation.');
 let state=copy(pack.initial),damage=0,received=0,healed=0;
 const random=trainingRandom(sampleSeed(encounter.global,sample)),replay=includeReplay?[frame(state,state.feed)]:[];
 while(!state.ended&&state.turn<maxRounds){
  const previousHP=state.enemyHP;
  // Logs have no combat effect; isolate each round so a replay never repeats old events.
  state=advanceBattle({...state,feed:[]},encounter,random);
  damage+=previousHP-state.enemyHP;received+=state.last?.reply||0;healed+=state.last?.heal||0;
  if(includeReplay)replay.push(frame(state,state.feed));
 }
 const outcome=!state.ended?'limit':state.victory?'victory':'defeat';
 return {sample:sample+1,outcome,rounds:state.turn,damage,received,healed,
  healthPercent:100*state.heroHP/state.heroMax,survivors:state.units.filter(u=>u.hp>0).length,replay};
}
export function summarizeTraining(pack,trials){
 if(!Array.isArray(trials)||trials.length!==TRAINING_TRIALS)throw Error('A practice report needs all 20 samples.');
 const wins=trials.filter(t=>t.outcome==='victory'),losses=trials.filter(t=>t.outcome==='defeat').length;
 const mean=key=>trials.reduce((n,t)=>n+t[key],0)/trials.length;
 return {id:pack.id,name:pack.name,initial:copy(pack.initial),trials:trials.length,wins:wins.length,losses,
  unresolved:trials.length-wins.length-losses,meanWinRounds:wins.length?wins.reduce((n,t)=>n+t.rounds,0)/wins.length:null,
  meanHealthPercent:mean('healthPercent'),meanDamage:mean('damage'),meanReceived:mean('received'),meanHealing:mean('healed'),
  example:trials[0]};
}
function abortIfNeeded(signal){if(signal?.aborted){const error=new Error('Practice cancelled.');error.name='AbortError';throw error;}}
/** Yield between trials so mobile navigation and Cancel remain responsive. */
export async function runTraining(plan,{signal,onProgress,yieldControl=()=>new Promise(resolve=>setTimeout(resolve,0))}={}){
 const selectedEncounter=plan?.trialId?primeTrialEncounter(plan.trialId,encounters):trainingEncounter(plan?.stage);
 if(!plan?.ok||!selectedEncounter||plan.encounter.global!==plan.stage||plan.encounter.primeTrial?.id!==selectedEncounter.primeTrial?.id||!Array.isArray(plan.packs)||!plan.packs.length||plan.packs.length>6)throw Error('Prepare a valid practice session first.');
 const reports=[],total=plan.packs.length*TRAINING_TRIALS;let done=0;
 for(const pack of plan.packs){
  const trials=[];
  for(let i=0;i<TRAINING_TRIALS;i++){
   abortIfNeeded(signal);trials.push(simulateTrainingTrial(pack,plan.encounter,i,TRAINING_ROUND_CAP,i===0));
   onProgress?.({done:++done,total,pack:pack.name});
   await yieldControl();abortIfNeeded(signal);
  }
  reports.push(summarizeTraining(pack,trials));
 }
 return {stage:plan.stage,encounter:plan.encounter,fingerprint:plan.fingerprint,locked:plan.locked,reports,skipped:plan.skipped};
}
export function trainingMechanics(encounter){
 const hints=[];
 if(encounter?.boss){
  const mechanic=encounter?.primeTrial?.mechanic||bossMechanicFor(encounter),difficulty=bossDifficultyFor(encounter);
  if(encounter?.primeTrial)hints.push('PRIME TRIAL RANK '+encounter.primeTrial.rank+' · '+encounter.name+'. Practice is free and does not award trial rewards.');
  if(mechanic)hints.push((encounter?.primeTrial?'Prime Trial special move — ':'Boss special move — ')+mechanic.name+': '+plainMechanic(mechanic)+' Warning: '+mechanic.warning+'.');
  hints.push('Rank pressure: enemy Health ×'+(difficulty.healthMultiplier*(encounter?.primeTrial?.healthMultiplier||1)).toFixed(2)+' and attack ×'+(difficulty.attackMultiplier*(encounter?.primeTrial?.attackMultiplier||1)).toFixed(2)+(difficulty.rewardMultiplier>1&&!encounter?.primeTrial&&!encounter?.dungeon?' · boss rewards ×'+difficulty.rewardMultiplier.toFixed(2):'')+'.');
  hints.push(encounter.milestone?.id==='tier-apex'?'Apex phases: Ascended below 60% enemy Health; Enraged below 25%. Stuns can cancel a signature strike.':'Enrage: boss attacks strengthen at 40% enemy Health or below. Stuns can cancel a signature strike.');
 }
 const mutant={
  'twin-jaws':'Twin Fang Barrage: on rounds 2, 5, 8… two jaws strike up to two living companions.',
  camouflage:'Predator Veil: on rounds 1, 5, 9… incoming pack damage is reduced.',
  'venom-flood':'Venom Tide: every third round, each surviving companion takes a hit based on its maximum Health.',
  'iron-carapace':'Iron Carapace: reduces pack damage above 40% enemy Health, with extra retaliation on rounds 2, 6, 10…',
  'predator-frenzy':'Rift Frenzy: extra strikes on rounds 1, 4, 7… grow more dangerous when enraged.',
  'frost-howl':'Shattering Howl: on rounds 2, 6, 10… the living pack takes maximum-Health-based damage.'
 }[encounter?.mutation?.special];
 if(mutant){hints.push(mutant);hints.push('Mutation phases change at 70% and 40% enemy Health. Stuns can prevent retaliation.');}
 if(!hints.length)hints.push('Standard enemy retaliation can target different companions. Defensive roles attract more normal attacks.');
 return hints;
}
