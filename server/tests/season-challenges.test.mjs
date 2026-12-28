import test from 'node:test';
import assert from 'node:assert/strict';
import {explorationTransitionProblem} from '../exploration-transition.mjs';
import {persistCloudSave} from '../cloud-save-store.mjs';
import {validateCloudSave} from '../account-core.mjs';
import {encodeSave} from '../../web/src/saveEncoding.js';
import {reviewExploration,applyExploration} from '../../web/src/explorationActions.js';
import {seasonChallengePeriod} from '../../web/src/seasonChallengeState.js';
import {SEASON_DURATION} from '../../web/src/explorationCatalog.js';
import {validateCloudSaveVersionTransition} from '../account-core.mjs';
import {SEASON_START as START,AEST_MONDAY as MONDAY,expeditionSave,completed} from '../../web/tests/helpers/season-challenge-fixtures.mjs';

function claimed(){
 let save=completed();
 for(const cadence of ['daily','weekly']){
  const reviewed=reviewExploration(save,{kind:'challenge',cadence,period:seasonChallengePeriod(cadence,START)});
  const result=applyExploration(save,reviewed);assert.equal(result.ok,true,result.reason);save=result.save;
 }
 return save;
}

test('initial uploads validate plain and compact challenge ledgers and the explicit version boundary',()=>{
 for(const compact of [false,true]){
  const save=claimed();save.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');
  const encoded=compact?encodeSave(save):save;assert.equal(validateCloudSave(encoded),null);
  for(const version of [undefined,null,33]){
   const bad=structuredClone(encoded);if(version===undefined)delete bad.version;else bad.version=version;
   assert.ok(validateCloudSave(bad));assert.ok(explorationTransitionProblem(undefined,bad,MONDAY));
  }
 }
});

for(const compact of [false,true])for(const [label,edit] of [
 ['removed record',s=>delete s.operations.seasonChallenges],
 ['null record',s=>s.operations.seasonChallenges=null],
 ['lost receipt',s=>{s.operations.seasonChallenges.receipts=[];s.operations.seasonChallenges.dailyClaims=[];s.operations.seasonChallenges.weeklyClaims=[];}],
 ['lost daily claim',s=>s.operations.seasonChallenges.dailyClaims=[]],
 ['lost weekly claim',s=>s.operations.seasonChallenges.weeklyClaims=[]],
])test('ordinary cloud upload rejects '+label+' including compact='+compact,()=>{
 const before=claimed(),after=structuredClone(before);edit(after);
 assert.ok(explorationTransitionProblem(compact?encodeSave(before):before,compact?encodeSave(after):after,MONDAY));
});

test('a receipt cannot be moved between AEST periods even when total discoveries stay unchanged',()=>{
 const before=completed(3),after=structuredClone(before),row=after.operations.seasonChallenges.receipts[0];
 row[2]=row[1];row[1]=0;
 assert.equal(validateCloudSave(after),null); // Both periods are structurally possible.
 assert.ok(explorationTransitionProblem(before,after,MONDAY));
 assert.equal(explorationTransitionProblem(before,structuredClone(before),MONDAY),null);
});

test('cloud clock rejects a future midnight bucket within the otherwise current discovery slot',()=>{
 const save=completed(3),row=save.operations.seasonChallenges.receipts[0];row[2]=row[1];row[1]=0;
 assert.ok(explorationTransitionProblem(undefined,save,MONDAY-1));
 assert.equal(explorationTransitionProblem(undefined,save,MONDAY),null);
});

function memoryPool(initial){
 const data={save:structuredClone(initial),revision:4,history:[]};let snapshot;
 return {data,connect:async()=>({release(){},async query(sql,args=[]){
  if(sql==='BEGIN'){snapshot=structuredClone(data);return {rows:[],rowCount:0};}
  if(sql==='ROLLBACK'){Object.assign(data,snapshot);return {rows:[],rowCount:0};}
  if(sql==='COMMIT')return {rows:[],rowCount:0};
  if(sql.startsWith('SELECT revision,save_data'))return {rows:[{revision:data.revision,save_data:data.save}],rowCount:1};
  if(sql.startsWith('UPDATE pb_saves')){data.save=JSON.parse(args[2]);data.revision++;return {rows:[{revision:data.revision,updated_at:new Date()}],rowCount:1};}
  if(sql.startsWith('SELECT saved_at'))return {rows:[],rowCount:0};
  if(sql.startsWith('INSERT INTO pb_save_history')){data.history.push(JSON.parse(args[2]));return {rows:[],rowCount:1};}
  if(sql.startsWith('DELETE FROM pb_save_history'))return {rows:[],rowCount:0};
  throw Error(sql);
 }})};
}

test('persistence rolls back an erased challenge claim without changing revision or balances',async()=>{
 const before=claimed(),pool=memoryPool(before),after=structuredClone(before);
 after.operations.seasonChallenges.dailyClaims=[];after.bones+=300;
 const result=await persistCloudSave(pool,'season-fixture',4,after);
 assert.equal(result.blocked,true);assert.equal(pool.data.revision,4);
 assert.deepEqual(pool.data.save,before);assert.deepEqual(pool.data.history,[]);
});

test('format-33 upgrade retains an exact archived copy before challenge progress is saved',async()=>{
 const next=claimed(),old=structuredClone(next);old.version=33;delete old.operations.seasonChallenges;
 const pool=memoryPool(old),result=await persistCloudSave(pool,'season-fixture',4,next);
 assert.equal(result.revision,5);assert.deepEqual(pool.data.history,[old]);assert.deepEqual(pool.data.save,next);
});

function withCatchUp(count=6){
 const save=completed(count);save.dinos.filter(dino=>dino.owned).forEach(dino=>dino.behaviour='bold');
 save.operations.seasonChallenges.dailyClaims=[seasonChallengePeriod('daily',START)+86400000];
 return save;
}

test('cloud accepts one covered catch-up claim and rejects an open period, a second claim and a format-36 label',()=>{
 const save=withCatchUp();
 assert.equal(validateCloudSave(save),null);
 assert.match(explorationTransitionProblem(undefined,save,START+1000),/before that period closed/);
 assert.equal(explorationTransitionProblem(undefined,save,START+SEASON_DURATION),null);
 const doubled=withCatchUp();doubled.operations.seasonChallenges.dailyClaims.push(seasonChallengePeriod('daily',START)+2*86400000);
 assert.match(explorationTransitionProblem(undefined,doubled,START+SEASON_DURATION),/could not be verified/);
 const labelled=withCatchUp();labelled.version=36;
 assert.match(explorationTransitionProblem(undefined,labelled,START+SEASON_DURATION),/could not be verified/);
 assert.ok(validateCloudSave(labelled));
 const downgraded=withCatchUp();
 assert.match(validateCloudSaveVersionTransition(downgraded,{...downgraded,version:36}),/newer game version/);
});

test('cloud still rejects a catch-up claim whose surplus receipts were removed or moved',()=>{
 const before=withCatchUp(),after=structuredClone(before);
 after.operations.seasonChallenges.receipts=[];
 assert.ok(explorationTransitionProblem(before,after,START+SEASON_DURATION));
 const moved=structuredClone(before),row=moved.operations.seasonChallenges.receipts[0];
 row[2]=row[1];row[1]=0;
 assert.ok(explorationTransitionProblem(before,moved,START+SEASON_DURATION));
 assert.equal(explorationTransitionProblem(before,structuredClone(before),START+SEASON_DURATION),null);
});

test('format-36 upgrade archives the earlier challenge save before the new format is stored',async()=>{
 const next=claimed(),old=structuredClone(next);old.version=36;
 const pool=memoryPool(old),result=await persistCloudSave(pool,'season-fixture',4,next);
 assert.equal(result.revision,5);assert.deepEqual(pool.data.history,[old]);assert.equal(pool.data.save.version,next.version);
});

test('explicit archived recovery preserves the displaced W82 record and remains available',async()=>{
 const before=claimed(),pool=memoryPool(before),recovery=expeditionSave();
 const result=await persistCloudSave(pool,'season-fixture',4,recovery,{alwaysArchiveHistory:true});
 assert.equal(result.revision,5);assert.deepEqual(pool.data.history,[before]);assert.deepEqual(pool.data.save,recovery);
});
