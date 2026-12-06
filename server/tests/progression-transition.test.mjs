import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../../web/src/game.js';
import {encodeSave} from '../../web/src/saveEncoding.js';
import {progressionTransitionProblem} from '../progression-transition.mjs';
import {persistCloudSave} from '../cloud-save-store.mjs';
import {validateCloudSave,validateCloudSaveVersionTransition} from '../account-core.mjs';
const id='mastery-first-tracker',now=1794220800000;
const state=()=>{const s=newSave(now);s.journey={version:1,earned:[id],claimed:[id],pinned:null};return s;};
function poolFor(initial){
 const db={save:structuredClone(initial),revision:4,history:[],released:false};let snapshot;
 const client={async query(sql,args=[]){
  if(sql==='BEGIN'){snapshot=structuredClone({save:db.save,revision:db.revision,history:db.history});return {rows:[],rowCount:0};}
  if(sql==='ROLLBACK'){Object.assign(db,snapshot);return {rows:[],rowCount:0};}
  if(sql==='COMMIT')return {rows:[],rowCount:0};
  if(sql.startsWith('SELECT revision,save_data'))return {rows:[{revision:db.revision,save_data:db.save}],rowCount:1};
  if(sql.startsWith('UPDATE pb_saves')){db.save=JSON.parse(args[2]);db.revision++;return {rows:[{revision:db.revision,updated_at:new Date(now)}],rowCount:1};}
  if(sql.startsWith('SELECT saved_at'))return {rows:[],rowCount:0};
  if(sql.startsWith('INSERT INTO pb_save_history')){db.history.push(JSON.parse(args[2]));return {rows:[],rowCount:1};}
  if(sql.startsWith('DELETE FROM pb_save_history'))return {rows:[],rowCount:0};
  throw Error('Unexpected SQL: '+sql);
 },release(){db.released=true;}};
 return {db,connect:async()=>client};
}
for(const compact of [false,true])for(const removed of ['earned','claimed','both'])test((compact?'compact':'raw')+' rejects lost '+removed+' records',()=>{
 const before=state(),after=structuredClone(before);
 if(removed!=='claimed')after.journey.earned=[];
 if(removed!=='earned')after.journey.claimed=[];
 // Claimed is also evidence of earning; losing the redundant earned copy alone is harmless.
 const wrap=s=>{s.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');return compact?encodeSave(s):s;};
 assert.equal(Boolean(progressionTransitionProblem(wrap(before),wrap(after))),removed!=='earned');
});
test('unclaimed earned progress is also protected',()=>{const a=state();a.journey.claimed=[];const b=structuredClone(a);b.journey.earned=[];assert.ok(progressionTransitionProblem(a,b));});
test('normal accrual and first-time earned milestones remain writable',()=>{const a=newSave(now),b=state();assert.equal(progressionTransitionProblem(a,b),null);b.bones+=10;assert.equal(progressionTransitionProblem(state(),b),null);});
test('save format 31 is accepted and older clients cannot replace it',()=>{assert.equal(validateCloudSave(state()),null);const older=state();older.version=30;assert.ok(validateCloudSaveVersionTransition(state(),older));});
test('real persistence path rolls back a lost claim at matching revision',async()=>{const before=state(),pool=poolFor(before),after=structuredClone(before);after.journey.claimed=[];const r=await persistCloudSave(pool,'test-user',4,after);assert.equal(r.blocked,true);assert.deepEqual(pool.db.save,before);assert.equal(pool.db.revision,4);assert.equal(pool.db.released,true);});
test('stale revision still loses without overwriting any state',async()=>{const before=state(),pool=poolFor(before);assert.equal(await persistCloudSave(pool,'test-user',3,before),null);assert.deepEqual(pool.db.save,before);});
test('explicit archived recovery retains the displaced save',async()=>{const before=state(),pool=poolFor(before),after=newSave(now);const r=await persistCloudSave(pool,'test-user',4,after,{alwaysArchiveHistory:true});assert.equal(r.revision,5);assert.deepEqual(pool.db.history,[before]);assert.deepEqual(pool.db.save,after);});
import {emptyProgressionPerks} from '../../web/src/progressionPerkState.js';
for(const compact of [false,true])for(const kind of ['purchase','genome'])test('actual cloud transaction rejects erased '+kind+' in '+(compact?'compact':'plain')+' format',async()=>{
 const before=state();before.progressionPerks=emptyProgressionPerks();before.progressionPerks.habitats[0]=1;before.dinos[0].recessiveGenome=[1,0];before.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');
 const after=structuredClone(before);if(kind==='purchase')after.progressionPerks.habitats[0]=0;else delete after.dinos[0].recessiveGenome;
 const current=compact?encodeSave(before):before,replacement=compact?encodeSave(after):after,pool=poolFor(current);
 const result=await persistCloudSave(pool,'test-user',4,replacement);assert.equal(result.blocked,true);assert.deepEqual(pool.db.save,current);assert.equal(pool.db.revision,4);assert.equal(pool.db.history.length,0);
});
test('explicit archived recovery retains purchases and genomes in displaced history',async()=>{
 const before=state();before.progressionPerks=emptyProgressionPerks();before.progressionPerks.habitats[0]=1;before.dinos[0].recessiveGenome=[1,0];const pool=poolFor(before),replacement=newSave(now);
 const result=await persistCloudSave(pool,'test-user',4,replacement,{alwaysArchiveHistory:true});assert.equal(result.revision,5);assert.deepEqual(pool.db.history[0],before);assert.deepEqual(pool.db.save,replacement);
});
