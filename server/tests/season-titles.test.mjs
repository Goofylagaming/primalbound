import test from 'node:test';
import assert from 'node:assert/strict';
import {explorationTransitionProblem} from '../exploration-transition.mjs';
import {persistCloudSave} from '../cloud-save-store.mjs';
import {validateCloudSave,validateCloudSaveVersionTransition} from '../account-core.mjs';
import {showcaseOptions,profileSnapshot} from '../community-rules.mjs';
import {encodeSave} from '../../web/src/saveEncoding.js';
import {reviewExploration,applyExploration} from '../../web/src/explorationActions.js';
import {reviewSeasonTitle,applySeasonTitle} from '../../web/src/seasonTitleActions.js';
import {SEASON_START as START,completed} from '../../web/tests/helpers/season-challenge-fixtures.mjs';

function titled(equipped=null){
 let save=completed(3);
 const result=applyExploration(save,reviewExploration(save,{kind:'season',index:0}));
 assert.equal(result.ok,true,result.reason);save=result.save;
 if(equipped){
  const review=reviewSeasonTitle(save,{equip:equipped});
  const applied=applySeasonTitle(save,review);
  assert.equal(applied.ok,true,applied.reason);save=applied.save;
 }
 save.dinos.filter(dino=>dino.owned).forEach(dino=>{dino.behaviour='bold';});
 return save;
}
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

test('cloud accepts compact titled saves and rejects disguised, missing, dropped or rebound records',()=>{
 const save=titled('trail-seeker');
 for(const compact of [false,true]){
  const encoded=compact?encodeSave(save):save;
  assert.equal(validateCloudSave(encoded),null);
  assert.equal(explorationTransitionProblem(undefined,encoded,START),null);
 }
 const old=structuredClone(save);old.version=34;delete old.operations.seasonRewards;
 assert.equal(validateCloudSave(old),null);
 assert.equal(explorationTransitionProblem(old,save,START),null);
 const disguised=structuredClone(old);disguised.operations.seasonRewards=structuredClone(save.operations.seasonRewards);
 assert.match(explorationTransitionProblem(undefined,disguised,START),/format 35/);
 assert.ok(validateCloudSave(disguised));
 const missing=structuredClone(save);delete missing.operations.seasonRewards;
 assert.match(explorationTransitionProblem(save,missing,START),/missing/i);
 const dropped=structuredClone(save);dropped.operations.seasonRewards={...dropped.operations.seasonRewards,earned:[]};
 assert.ok(explorationTransitionProblem(save,dropped,START));
 const rebound=structuredClone(save);
 rebound.operations.exploration.season.start+=1000;
 rebound.operations.seasonRewards={...rebound.operations.seasonRewards,start:rebound.operations.exploration.season.start};
 assert.ok(explorationTransitionProblem(save,rebound,START));
 const retitled=structuredClone(save);retitled.operations.seasonRewards={...retitled.operations.seasonRewards,start:retitled.operations.seasonRewards.start+1};
 assert.match(explorationTransitionProblem(save,retitled,START),/could not be verified/);
 const unequipped=structuredClone(save);unequipped.operations.seasonRewards={...unequipped.operations.seasonRewards,equipped:null};
 assert.equal(explorationTransitionProblem(save,unequipped,START),null);
 assert.ok(validateCloudSaveVersionTransition(save,{...save,version:34}));
});

test('persistence blocks a dropped title and a format downgrade without rewriting the cloud save',async()=>{
 const before=titled('trail-seeker');
 for(const edit of [save=>{delete save.operations.seasonRewards;},save=>{save.version=34;}]){
  const pool=memoryPool(before),after=structuredClone(before);edit(after);
  const result=await persistCloudSave(pool,'season-title',4,after);
  assert.equal(result.blocked,true);assert.equal(pool.data.revision,4);
  assert.deepEqual(pool.data.save,before);assert.deepEqual(pool.data.history,[]);
 }
 const upgraded=structuredClone(before);upgraded.version=34;delete upgraded.operations.seasonRewards;
 const pool=memoryPool(upgraded),result=await persistCloudSave(pool,'season-title',4,before);
 assert.equal(result.revision,5);
 assert.deepEqual(pool.data.save.operations.seasonRewards,before.operations.seasonRewards);
 assert.equal(pool.data.history[0].version,34);
 assert.equal(pool.data.history[0].operations.seasonRewards,undefined);
});

test('community snapshots and showcase options do not publish season titles',()=>{
 const save=titled('trail-seeker');
 const show=JSON.stringify(showcaseOptions(save));
 const profile=JSON.stringify(profileSnapshot(save,['milestones','collection','builds']));
 for(const text of [show,profile]){
  assert.equal(text.includes('Trail Seeker'),false);
  assert.equal(text.includes('trail-seeker'),false);
  assert.equal(text.includes('Season Zero Pathfinder'),false);
  assert.equal(text.includes('season-zero-pathfinder'),false);
 }
});
