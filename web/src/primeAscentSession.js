/** Private session transactions. Campaign migration and UI integration remain separate. */
import {readAscentRecords,ascentRecordBoard,ascentKey,ASCENT_CLEAR_CAP} from './primeAscentRecords.js';
import {primeAscentEncounter} from './primeAscentCatalog.js';
import {readBoundAscentCheckpoint,advanceAscentCheckpoint} from './primeAscentCheckpoint.js';
import {createBattle} from './combatV2.js';
import {readAscentSession} from './primeAscentSessionState.js';
export {freshAscentSession} from './primeAscentSessionState.js';
const reviews=new WeakMap(),failure=reason=>({ok:false,reason});
export async function prepareAscentStart(save,state,family,rank,seed,encounters){
 const valid=readAscentSession(state);if(!valid.ok)return valid;
 if(!state||state.version!==1||!Number.isSafeInteger(state.nextId)||state.nextId<1||state.nextId>=Number.MAX_SAFE_INTEGER||state.active!==null)return failure('Finish or leave your current Ascent fight first.');
 const beforeSave=JSON.stringify(save),beforeState=JSON.stringify(state),nextId=state.nextId;
 const records=readAscentRecords(state.records);if(!records.ok)return records;
 const board=ascentRecordBoard(records.state,save?.primeFrontier),id=ascentKey(family,rank);
 if(!board.ok||!board.entries.some(e=>e.id===id&&e.unlocked))return failure('This rank is still locked.');
 const crew=save.formation||save.active;
 if(!Array.isArray(crew)||crew.length<1||crew.length>3||new Set(crew).size!==crew.length)return failure('Choose one to three dinosaurs for your pack first.');
 const party=crew.map(id=>save.dinos?.find(d=>d.id===id));
 if(party.some(d=>!d?.owned))return failure('You must own every dinosaur in the pack.');
 const encounter=primeAscentEncounter(family,rank,encounters);if(!encounter)return failure('This fight could not be loaded.');
 try{
  const checkpoint={version:1,id:`ascent-${state.nextId}`,family,rank,rng:seed,encounter,battle:createBattle(encounter,party,save)};
  const checked=await readBoundAscentCheckpoint(checkpoint,encounters);if(!checked.ok)return checked;
  const token=Object.freeze({});reviews.set(token,{beforeSave,beforeState,state:{version:1,records:records.state,nextId:nextId+1,active:checked.checkpoint,origin:structuredClone(checked.checkpoint)}});
  return {ok:true,token,entryCost:0,family,rank,crew:[...crew],party:checked.checkpoint.battle.units.map(({id,name,position,role,attack,max})=>({id,name,position,role,attack,max}))};
 }catch{return failure('This pack cannot start the fight. Nothing was spent.');}
}
/** Apply inside the campaign save owner's synchronous update; never persist the token. */
export function applyAscentStart(save,state,token){
 const review=reviews.get(token);if(!review)return failure('This choice has expired. Press Enter for free again.');
 reviews.delete(token);
 if(JSON.stringify(save)!==review.beforeSave||JSON.stringify(state)!==review.beforeState)return failure('Your game changed while this was open. Press Enter for free again.');
 return {ok:true,state:structuredClone(review.state)};
}



const claims=new WeakMap();
export async function prepareAscentClaim(state,encounters){
 const valid=readAscentSession(state);if(!valid.ok)return valid;
 let before,frozen;try{before=JSON.stringify(state);frozen=JSON.parse(before);}catch{return failure('Invalid Ascent session.');}
 if(frozen?.version!==1||!Number.isSafeInteger(frozen.nextId)||frozen.nextId<2)return failure('Invalid Ascent session.');
 const records=readAscentRecords(frozen.records);if(!records.ok)return records;
 const active=await readBoundAscentCheckpoint(frozen.active,encounters),origin=await readBoundAscentCheckpoint(frozen.origin,encounters);
 if(!active.ok||!origin.ok)return failure('The frozen Ascent encounter is unavailable.');
 const end=active.checkpoint,start=origin.checkpoint;
 if(start.id!==end.id||start.id!==`ascent-${frozen.nextId-1}`||start.family!==end.family||start.rank!==end.rank||start.battle.turn!==0||start.battle.ended||!end.battle.ended||!end.battle.victory||end.battle.turn<1)return failure('Win the fight before you claim.');
 const id=ascentKey(end.family,end.rank),board=ascentRecordBoard(records.state,31);
 if(!board.entries.some(e=>e.id===id&&e.unlocked))return failure('This Ascent rank prerequisite is missing.');
 let replay=start;
 while(replay.battle.turn<end.battle.turn&&!replay.battle.ended){const next=await advanceAscentCheckpoint(replay);if(!next.ok)return next;replay=next.checkpoint;}
 const ordered=x=>x===null||typeof x!=='object'?x:Array.isArray(x)?x.map(ordered):Object.fromEntries(Object.keys(x).sort().map(k=>[k,ordered(x[k])]));
 if(JSON.stringify(ordered(replay))!==JSON.stringify(ordered(end)))return failure('The recorded Ascent result does not match its frozen battle.');
 const old=records.state.clears[id],survivors=end.battle.units.filter(u=>u.hp>0).length;
 records.state.clears[id]={count:Math.min(ASCENT_CLEAR_CAP,(old?.count||0)+1),bestRounds:Math.min(old?.bestRounds||Infinity,end.battle.turn),bestSurvivors:Math.max(old?.bestSurvivors||0,survivors)};
 const token=Object.freeze({});claims.set(token,{before,state:{version:1,records:records.state,nextId:frozen.nextId,active:null,origin:null}});
 return {ok:true,token,firstClear:!old,id};
}
export function applyAscentClaim(state,token){
 const claim=claims.get(token);if(!claim)return failure('This prize was already claimed, or has expired.');claims.delete(token);
 if(JSON.stringify(state)!==claim.before)return failure('The fight changed. Try claiming again.');
 return {ok:true,state:structuredClone(claim.state)};
}


const exits=new WeakMap();
/** Explicitly leave/discard an encounter; this path never awards records or rewards. */
export function prepareAscentExit(state){
 if(!state||state.version!==1||!Number.isSafeInteger(state.nextId)||state.nextId<2||!state.active||typeof state.active!=='object')return failure('There is no fight to leave.');
 const records=readAscentRecords(state.records);if(!records.ok)return records;
 let before;try{before=JSON.stringify(state);}catch{return failure('Invalid Ascent session.');}
 const token=Object.freeze({});exits.set(token,{before,state:{version:1,records:records.state,nextId:state.nextId,active:null,origin:null}});
 return {ok:true,token,unclaimedVictory:state.active.battle?.victory===true,message:state.active.battle?.victory===true?'You won, but have not claimed it yet. If you leave now, you get no trophy or record.':'This fight will end. You keep the trophies and records you already have.'};
}
export function applyAscentExit(state,token){
 const exit=exits.get(token);if(!exit)return failure('This choice has expired. Press Leave fight again.');exits.delete(token);
 if(JSON.stringify(state)!==exit.before)return failure('The fight changed. Press Leave fight again.');
 return {ok:true,state:structuredClone(exit.state)};
}


