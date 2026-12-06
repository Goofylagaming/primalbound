import {flushSync} from 'react-dom';
import {encounters} from './game.js';
import {createBattle} from './combatV2.js';
import {formationOrder} from './packPresets.js';
import {trainingStateKey} from './trainingGrounds.js';
import {equipmentBuildEditReason} from './equipmentBuildActivation.js';
import {readDifficultyLadder} from './difficultyLadderState.js';

export const LADDER_ROUND_CAP=120;
export const LADDER_DIFFICULTIES=Object.freeze([
 Object.freeze({id:'normal',name:'Normal',health:1,attack:1,reward:1,description:'Your existing campaign. Progress, rewards and Auto Journey are unchanged.'}),
 Object.freeze({id:'veteran',name:'Veteran',health:1.35,attack:1.2,reward:1.5,description:'Clear the matching Normal stage first, then climb Veteran in order.'}),
 Object.freeze({id:'apex',name:'Apex',health:1.8,attack:1.5,reward:2.5,description:'Clear the matching Veteran stage first, then climb Apex in order.'})
]);
const fail=reason=>({ok:false,reason});
const difficulty=id=>LADDER_DIFFICULTIES.find(d=>d.id===id&&id!=='normal');
const funds=value=>Number.isSafeInteger(value)&&value>=0;
export function difficultyEncounter(id,stage){
 const mode=difficulty(id),base=Number.isSafeInteger(stage)&&stage>=1&&stage<=encounters.length?encounters[stage-1]:null;
 if(!mode||!base)return null;
 // Keep original mechanics and affinities; no mutation of the shared catalogue.
 return {...base,name:mode.name+' · '+base.name,difficultyChallenge:{id,healthMultiplier:mode.health,attackMultiplier:mode.attack}};
}
export function difficultyLadderBoard(save){
 try{
  if(!Number.isSafeInteger(save?.stage)||save.stage<1||save.stage>encounters.length+1)return fail('Load valid campaign progress first.');
  const state=readDifficultyLadder(save.difficultyLadder,save.stage),normal=save.stage-1;
  return {ok:true,state,rows:LADDER_DIFFICULTIES.map(mode=>{
   const cleared=mode.id==='normal'?normal:state[mode.id],prerequisite=mode.id==='apex'?state.veteran:normal;
   return {...mode,cleared,next:Math.min(encounters.length,cleared+1),complete:cleared===encounters.length,
    availableThrough:mode.id==='normal'?Math.min(encounters.length,save.stage):Math.min(encounters.length,cleared+1,prerequisite)};
  })};
 }catch(error){return fail(error.message);}
}
function crewFor(save){
 const ids=formationOrder(save),roster=save.dinos;
 if(!Array.isArray(roster)||ids.length<1||ids.length>3||new Set(ids).size!==ids.length||ids.some(id=>roster.filter(d=>d?.id===id&&d.owned===true&&!d.retired).length!==1))return fail('Choose one to three available, owned companions.');
 const reason=equipmentBuildEditReason(save,ids);
 if(reason)return fail(reason.replace('changing equipment','entering the Difficulty Ladder'));
 return {ok:true,ids,party:ids.map(id=>roster.find(d=>d.id===id))};
}
/** Pure preview. Selecting difficulty never changes the campaign or spends resources. */
export function reviewDifficultyBattle(save,choice,context={}){
 if(context.battleActive||context.battlePreparing)return fail('Close the current battle before entering the Difficulty Ladder.');
 if(save?.offlineJourney)return fail('Resolve or cancel the prepared Offline Journey before entering the Difficulty Ladder.');
 const {id,stage}=choice||{},mode=difficulty(id),encounter=difficultyEncounter(id,stage),board=difficultyLadderBoard(save);
 if(!board.ok)return board;
 if(!mode||!encounter)return fail('Choose a Veteran or Apex stage from 1 to 10,000.');
 const from=board.state[id];
 if(stage>from+1)return fail('Clear the previous '+mode.name+' stage first.');
 if(id==='veteran'&&stage>=save.stage)return fail('Clear Normal stage '+stage+' first.');
 if(id==='apex'&&stage>board.state.veteran)return fail('Clear Veteran stage '+stage+' first.');
 const crew=crewFor(save);if(!crew.ok)return crew;
 try{
  const initial=createBattle(encounter,crew.party,save),normal=createBattle(encounters[stage-1],crew.party,save);
  if(![initial.enemyMax,initial.enemyPower,initial.heroMax,...initial.units.map(u=>u.attack)].every(n=>Number.isSafeInteger(n)&&n>0))return fail('This pack has invalid combat stats. Nothing was started.');
  const firstClear=stage===from+1,base=encounters[stage-1];
  const reward=firstClear?{bones:Math.floor(base.reward*mode.reward),essence:Math.ceil(base.essence*mode.reward)}:{bones:0,essence:0};
  return {ok:true,review:{version:1,choice:{id,stage},from,firstClear,reward,crew:[...crew.ids],
   enemy:{name:base.enemy,health:initial.enemyMax,attack:initial.enemyPower,normalHealth:normal.enemyMax,normalAttack:normal.enemyPower},
   pack:{health:initial.heroMax,attack:initial.units.reduce((sum,u)=>sum+u.attack,0)},
   setup:trainingStateKey(save)}};
 }catch(error){return fail(error.message||'Unable to prepare this ladder battle.');}
}
export function prepareDifficultyBattle(save,planned,context={}){
 if(!planned?.ok||!planned.review)return fail('Review this ladder stage before starting.');
 const latest=reviewDifficultyBattle(save,planned.review.choice,context);
 if(!latest.ok)return latest;
 if(JSON.stringify(planned.review)!==JSON.stringify(latest.review))return fail('The pack, equipment or ladder progress changed. Review this stage again.');
 const {choice,from,firstClear}=latest.review,encounter=difficultyEncounter(choice.id,choice.stage);
 const party=latest.review.crew.map(id=>save.dinos.find(d=>d.id===id));
 const battle=createBattle(encounter,party,save);
 return {ok:true,review:latest.review,battle:{...battle,ladder:{id:choice.id,stage:choice.stage,from,firstClear},ladderEncounter:encounter,ladderParty:structuredClone(party),ladderSetup:latest.review.setup,autoNext:null}};
}
/** Revalidate ledger and exact reward at commit. No normal progress, loot or repeat payout. */
export function settleDifficultyBattle(save,battle){
 const marker=battle?.ladder,mode=difficulty(marker?.id),encounter=difficultyEncounter(marker?.id,marker?.stage),board=difficultyLadderBoard(save);
 if(!board.ok)return board;
 if(!mode||!encounter||!battle.ended||battle.index!==marker.stage||!Number.isSafeInteger(marker.from)||marker.from<0||
    marker.firstClear!==(marker.stage===marker.from+1)||marker.stage>marker.from+1||
    !Number.isSafeInteger(battle.turn)||battle.turn<1||battle.turn>LADDER_ROUND_CAP)return fail('This ladder result could not be verified. No rewards were added.');
 if(!battle.victory)return {ok:true,save,reward:null,firstClear:false};
 if(battle.enemyHP!==0||!Number.isFinite(battle.heroHP)||battle.heroHP<=0||!battle.units?.some(u=>u.hp>0))return fail('This ladder victory could not be verified.');
 if(battle.ladderSetup!==trainingStateKey(save))return fail('The campaign or combat setup changed during this fight. No ladder reward was added.');
 const current=board.state[marker.id];
 if(marker.from!==current)return fail('This ladder result was already recorded or progress changed. No duplicate reward was added.');
 if(marker.id==='veteran'&&marker.stage>=save.stage||marker.id==='apex'&&marker.stage>board.state.veteran)return fail('The prerequisite clear is no longer available.');
 if(!marker.firstClear)return {ok:true,save,reward:{bones:0,essence:0},firstClear:false};
 const base=encounters[marker.stage-1],reward={bones:Math.floor(base.reward*mode.reward),essence:Math.ceil(base.essence*mode.reward)};
 if(!funds(save.bones)||!funds(save.essence)||!funds(save.bones+reward.bones)||!funds(save.essence+reward.essence))return fail('Resource balances could not be safely updated. No ladder progress or rewards changed.');
 return {ok:true,firstClear:true,reward,save:{...save,bones:save.bones+reward.bones,essence:save.essence+reward.essence,difficultyLadder:{...board.state,[marker.id]:marker.stage}}};
}
/** Load first, then re-read live state. The lock prevents competing battle starts. */
export async function launchDifficultyBattle({planned,readSave,readCombat,lock,setBattlePreparing,loadCombatEngine,setCombat,setPaused,showMessage}){
 if(lock.current||readCombat())return fail('Close the current battle before entering the Difficulty Ladder.');
 lock.current=true;setBattlePreparing(true);
 try{
  await loadCombatEngine();
  if(readCombat())return fail('A battle started while this stage was preparing.');
  const prepared=prepareDifficultyBattle(readSave(),planned);
  if(!prepared.ok){showMessage(prepared.reason);return prepared;}
  let committed=false;
  flushSync(()=>setCombat(previous=>{if(previous)return previous;committed=true;return prepared.battle;}));
  if(!committed)return fail('A battle started while this stage was preparing.');
  setPaused(false);return {ok:true};
 }catch(error){const result=fail(error.message||'Unable to start the ladder battle.');showMessage(result.reason);return result;}
 finally{lock.current=false;setBattlePreparing(false);}
}
export function finishDifficultyBattle({combat,progressed,readCombat,commit,setCombat,showMessage}){
 if(readCombat()!==combat)return fail('The active battle changed.');
 const timedOut=!progressed.ended&&progressed.turn>=LADDER_ROUND_CAP;
 const done=timedOut?{...progressed,ended:true,victory:false,ladderTimedOut:true}:progressed;
 const result=commit(save=>readCombat()===combat?settleDifficultyBattle(save,done):fail('The active battle changed.'));
 const note=!result.ok?result.reason:timedOut?'Round limit reached. No reward or progress change.':!done.victory?'No ladder reward. Your campaign and equipment are safe.':result.firstClear?'First ladder clear recorded. Rewards added once.':'Practice replay complete. No repeat rewards.';
 setCombat(previous=>previous===combat?{...done,autoNext:null,lootDrops:[],ladderReward:result.ok?result.reward:null,ladderFirstClear:!!result.firstClear,ladderNote:note,feed:[...done.feed.filter(line=>line!=='VICTORY — rewards collected!'),note].slice(-8)}:previous);
 showMessage(note);return result;
}
