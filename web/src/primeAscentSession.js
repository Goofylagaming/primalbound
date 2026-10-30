/** Private session transactions. Campaign migration and UI integration remain separate. */
import {freshAscentRecords,readAscentRecords,ascentRecordBoard,ascentKey} from './primeAscentRecords.js';
import {primeAscentEncounter} from './primeAscentCatalog.js';
import {readBoundAscentCheckpoint} from './primeAscentCheckpoint.js';
import {createBattle} from './combatV2.js';
export const freshAscentSession=()=>({version:1,records:freshAscentRecords(),nextId:1,active:null});
const reviews=new WeakMap(),failure=reason=>({ok:false,reason});
export async function prepareAscentStart(save,state,family,rank,seed,encounters){
 if(!state||state.version!==1||!Number.isSafeInteger(state.nextId)||state.nextId<1||state.nextId>=Number.MAX_SAFE_INTEGER||state.active!==null)return failure('Finish or leave the current Ascent encounter first.');
 const beforeSave=JSON.stringify(save),beforeState=JSON.stringify(state),nextId=state.nextId;
 const records=readAscentRecords(state.records);if(!records.ok)return records;
 const board=ascentRecordBoard(records.state,save?.primeFrontier),id=ascentKey(family,rank);
 if(!board.ok||!board.entries.some(e=>e.id===id&&e.unlocked))return failure('This Ascent rank is locked.');
 const crew=save.formation||save.active;
 if(!Array.isArray(crew)||crew.length<1||crew.length>3||new Set(crew).size!==crew.length)return failure('Select a valid Ascent formation.');
 const party=crew.map(id=>save.dinos?.find(d=>d.id===id));
 if(party.some(d=>!d?.owned))return failure('Every selected companion must be owned.');
 const encounter=primeAscentEncounter(family,rank,encounters);if(!encounter)return failure('Ascent encounter data is unavailable.');
 try{
  const checkpoint={version:1,id:`ascent-${state.nextId}`,family,rank,rng:seed,encounter,battle:createBattle(encounter,party,save)};
  const checked=await readBoundAscentCheckpoint(checkpoint,encounters);if(!checked.ok)return checked;
  const token=Object.freeze({});reviews.set(token,{beforeSave,beforeState,state:{version:1,records:records.state,nextId:nextId+1,active:checked.checkpoint}});
  return {ok:true,token,entryCost:0,family,rank,crew:[...crew]};
 }catch{return failure('This party cannot begin Ascent. No resources were changed.');}
}
/** Apply inside the campaign save owner's synchronous update; never persist the token. */
export function applyAscentStart(save,state,token){
 const review=reviews.get(token);if(!review)return failure('This Ascent start review is missing or already used.');
 reviews.delete(token);
 if(JSON.stringify(save)!==review.beforeSave||JSON.stringify(state)!==review.beforeState)return failure('Your save changed. Review Ascent again before starting.');
 return {ok:true,state:structuredClone(review.state)};
}

