/** Read-only full-route rehearsals. Live dungeon battle/recovery rules, isolated state. */
import {DUNGEONS,dungeonOf} from './dungeonCatalog.js';
import {dungeonCrewSnapshot,dungeonEncounters,createDungeonBattle,resolveDungeonFloor} from './dungeonRuns.js';
import {advanceBattle,createBattle} from './combatV2.js';
import {trainingPacks,trainingStateKey,trainingRandom,TRAINING_TRIALS,TRAINING_ROUND_CAP} from './trainingGrounds.js';
import {missionAwayIds} from './missionState.js';
const copy=value=>JSON.parse(JSON.stringify(value));
// Message tasks yield to input without background-tab timer throttling between floors.
const pause=()=>new Promise(resolve=>{const channel=new MessageChannel();channel.port1.onmessage=()=>{channel.port1.close();channel.port2.close();resolve();};channel.port2.postMessage(null);});
function checkAbort(signal){if(signal?.aborted){const error=Error('Practice cancelled.');error.name='AbortError';throw error;}}
export function dungeonPracticeSeed(id,sample,floor){
 let hash=2166136261;for(const char of id){hash^=char.charCodeAt(0);hash=Math.imul(hash,16777619);}
 return (hash^Math.imul(sample+1,2246822519)^Math.imul(floor+1,3266489917))>>>0;
}
export function prepareDungeonPractice(save,id,selection='current'){
 const dungeon=dungeonOf(id);
 if(!dungeon)return {ok:false,reason:'Choose one of the 30 dungeon routes.'};
 if(!Number.isSafeInteger(save?.stage)||save.stage<1||save.stage>10001)return {ok:false,reason:'Campaign progress is unavailable. Reload your saved game first.'};
 if(!Number.isFinite(save.idle?.claws??0)||!Number.isFinite(save.idle?.guard??0))return {ok:false,reason:'This pack has invalid battle statistics. No progress was changed.'};
 const choices=trainingPacks(save).filter(p=>selection==='all'||p.id===selection);
 if(!choices.length)return {ok:false,reason:'That saved pack no longer exists.'};
 const packs=[],skipped=[];
 for(const choice of choices){
  if(!choice.available){skipped.push({id:choice.id,name:choice.name,reason:choice.reason});continue;}
  try{
   const rawInitial=createBattle(dungeonEncounters(dungeon)[0],choice.party,{...save,missions:{active:[]}});
   if(rawInitial.units.some(u=>!Number.isFinite(u.attack)||u.attack<1||!Number.isFinite(u.max)||u.max<1)||!Number.isFinite(rawInitial.enemyHP))throw Error('Invalid statistics');
   const snapshot=dungeonCrewSnapshot({...save,active:choice.members,formation:choice.members});
   if(!snapshot)throw Error('Invalid crew');
   const run={id:'dungeon-practice',dungeonId:id,crew:[...choice.members],snapshot,encounters:copy(dungeonEncounters(dungeon)),health:null,cleared:0,status:'active',floorStarted:false};
   const initial=createDungeonBattle(run);
   if(initial.units.some(u=>!Number.isFinite(u.attack)||u.attack<1||!Number.isFinite(u.max)||u.max<1)||!Number.isFinite(initial.enemyHP))throw Error('Invalid statistics');
   packs.push({id:choice.id,name:choice.name,members:[...choice.members],run,initial,away:choice.members.filter(member=>missionAwayIds(save).has(member))});
  }catch{skipped.push({id:choice.id,name:choice.name,reason:'This pack has invalid battle statistics. No progress was changed.'});}
 }
 if(!packs.length)return {ok:false,reason:skipped[0]?.reason||'Recruit a companion before practising.'};
 return {ok:true,dungeon:copy(dungeon),locked:save.stage<dungeon.minStage,fingerprint:trainingStateKey(save),packs,skipped};
}
const practiceText=line=>line==='VICTORY — rewards collected!'?'PRACTICE VICTORY — no rewards awarded.':line==='DEFEAT — upgrade your party'?'PRACTICE DEFEAT — your real pack is unchanged.':line;
function frame(state){return {round:state.turn,telegraphLead:state.telegraphLead||0,mechanicEvent:state.last?.mechanicEvent?structuredClone(state.last.mechanicEvent):null,enemyHP:state.enemyHP,enemyMax:state.enemyMax,phase:state.mutationPhase||state.bossPhase,telegraph:state.telegraph?(state.telegraphLabel||'Guardian signature warning'):null,
 units:state.units.map(u=>({id:u.id,name:u.name,hp:u.hp,max:u.max})),events:state.feed.map(practiceText)};}
/** Same floor seed for each pack; no reward rolls, live save setters or global RNG. */
export async function simulateDungeonPractice(pack,sample=0,{signal,yieldControl=pause,onFloor,includeReplay=false}={}){
 if(!dungeonOf(pack?.run?.dungeonId)||!Number.isInteger(sample)||sample<0||sample>=TRAINING_TRIALS||pack.run.encounters?.length!==5||pack.run.cleared!==0||pack.run.health!==null)throw Error('Prepare a valid dungeon rehearsal first.');
 let run=copy(pack.run),outcome='victory',rounds=0;const floors=[];
 for(let index=0;index<5;index++){
  checkAbort(signal);
  const initial=createDungeonBattle(run),encounter=run.encounters[index],random=trainingRandom(dungeonPracticeSeed(run.dungeonId,sample,index));
  let state=initial;const replay=includeReplay?[frame(state)]:[];
  while(!state.ended&&state.turn<TRAINING_ROUND_CAP){state=advanceBattle({...state,feed:[]},encounter,random);if(includeReplay)replay.push(frame(state));}
  const floorOutcome=!state.ended?'limit':state.victory?'victory':'defeat';rounds+=state.turn;
  const before=state.units.map(u=>({id:u.id,hp:u.hp,max:u.max}));let recovered=0;
  if(state.ended){
   // This disposable shell receives the exact same Health/recovery transition as a live run.
   const resolved=resolveDungeonFloor({dungeons:{best:{},active:{...run,floorStarted:true}}},run.id,index,state);
   if(!resolved.ok)throw Error('The dungeon rehearsal result could not be resolved.');
   run=resolved.save.dungeons.active;
   recovered=run.health.reduce((n,u,i)=>n+u.hp-before[i].hp,0);
  }
  floors.push({floor:index+1,enemy:encounter.enemy,outcome:floorOutcome,rounds:state.turn,entryHealth:initial.units.map(u=>({id:u.id,hp:u.hp,max:u.max})),
   health:before,recovered,healthPercent:100*state.heroHP/state.heroMax,survivors:state.units.filter(u=>u.hp>0).length,replay});
  onFloor?.(index+1);await yieldControl();checkAbort(signal);
  if(floorOutcome!=='victory'){outcome=floorOutcome;break;}
 }
 return {sample:sample+1,outcome,cleared:run.cleared,rounds,floors,healthPercent:floors.at(-1).healthPercent};
}
export function summarizeDungeonPractice(pack,trials){
 if(trials.length!==TRAINING_TRIALS)throw Error('A dungeon report needs all 20 samples.');
 const wins=trials.filter(t=>t.outcome==='victory').length,losses=trials.filter(t=>t.outcome==='defeat').length;
 const floors=Array.from({length:5},(_,index)=>{
  const reached=trials.map(t=>t.floors[index]).filter(Boolean);
  return {floor:index+1,reached:reached.length,cleared:reached.filter(f=>f.outcome==='victory').length,
   meanHealthPercent:reached.length?reached.reduce((n,f)=>n+f.healthPercent,0)/reached.length:null,
   meanRecovered:reached.length?reached.reduce((n,f)=>n+f.recovered,0)/reached.length:null};
 });
 const stops=Array.from({length:5},(_,i)=>({floor:i+1,count:trials.filter(t=>t.outcome!=='victory'&&t.floors.at(-1).floor===i+1).length})).sort((a,b)=>b.count-a.count||a.floor-b.floor);
 return {id:pack.id,name:pack.name,members:[...pack.members],away:[...pack.away],initial:copy(pack.initial),trials:trials.length,wins,losses,unresolved:trials.length-wins-losses,
  meanCleared:trials.reduce((n,t)=>n+t.cleared,0)/trials.length,meanHealthPercent:trials.reduce((n,t)=>n+t.healthPercent,0)/trials.length,
  commonStop:stops[0].count?stops[0]:null,floors,example:trials[0]};
}
export async function runDungeonPractice(plan,{signal,onProgress,yieldControl=pause}={}){
 if(!plan?.ok||!DUNGEONS.some(d=>d.id===plan.dungeon?.id)||!Array.isArray(plan.packs)||!plan.packs.length||plan.packs.length>6)throw Error('Prepare a valid dungeon rehearsal first.');
 const reports=[],total=plan.packs.length*TRAINING_TRIALS;let done=0;
 for(const pack of plan.packs){
  const trials=[];
  for(let sample=0;sample<TRAINING_TRIALS;sample++){
   checkAbort(signal);
   trials.push(await simulateDungeonPractice(pack,sample,{signal,yieldControl,includeReplay:sample===0,onFloor:floor=>onProgress?.({done,total,pack:pack.name,floor,sample:sample+1})}));
   onProgress?.({done:++done,total,pack:pack.name,floor:trials.at(-1).floors.at(-1).floor,sample:sample+1});
  }
  reports.push(summarizeDungeonPractice(pack,trials));
 }
 return {dungeon:copy(plan.dungeon),fingerprint:plan.fingerprint,locked:plan.locked,reports,skipped:copy(plan.skipped)};
}
