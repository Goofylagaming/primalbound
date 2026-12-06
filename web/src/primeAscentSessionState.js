import {freshAscentRecords,readAscentRecords,ascentRecordBoard,ascentKey} from './primeAscentRecords.js';
import {readAscentCheckpoint} from './primeAscentCheckpointState.js';
export const freshAscentSession=()=>({version:1,records:freshAscentRecords(),nextId:1,active:null,origin:null});
/** Structural restoration only. Verify catalog and replay before advancing or claiming. */
export function readAscentSession(raw){
 const fail=()=>({ok:false,reason:'Invalid or unsupported Ascent session. Original save must be retained.'});
 if(raw===undefined)return {ok:true,state:freshAscentSession()};
 if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='active,nextId,origin,records,version'||raw.version!==1||!Number.isSafeInteger(raw.nextId)||raw.nextId<1)return fail();
 const records=readAscentRecords(raw.records);if(!records.ok)return fail();
 if(raw.active===null&&raw.origin===null)return {ok:true,state:{version:1,records:records.state,nextId:raw.nextId,active:null,origin:null}};
 const current=readAscentCheckpoint(raw.active),initial=readAscentCheckpoint(raw.origin);
 if(!current.ok||!initial.ok)return fail();
 const active=current.checkpoint,origin=initial.checkpoint,key=ascentKey(active.family,active.rank);
 if(raw.nextId<2||active.id!==`ascent-${raw.nextId-1}`||origin.id!==active.id||origin.family!==active.family||origin.rank!==active.rank||origin.battle.turn!==0||origin.battle.ended||origin.battle.heroHP!==origin.battle.heroMax||origin.battle.enemyHP!==origin.battle.enemyMax)return fail();
 if(!ascentRecordBoard(records.state,31).entries.some(e=>e.id===key&&e.unlocked))return fail();
 return {ok:true,state:{version:1,records:records.state,nextId:raw.nextId,active,origin}};
}
