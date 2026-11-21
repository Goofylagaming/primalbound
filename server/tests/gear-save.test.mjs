import test from 'node:test';
import assert from 'node:assert/strict';
import {persistCloudSave} from '../cloud-save-store.mjs';
import {MAX_SAVE_BYTES,parseJsonPayload,validateCloudSave,validateCloudSaveVersionTransition} from '../account-core.mjs';
import {encodeSave,decodeSave} from '../../web/src/saveEncoding.js';
import {newSave,restore} from '../../web/src/game.js';
const now=1793070000000;
function memoryPool(initial){
 const data={save:structuredClone(initial),revision:1,history:[]};let snapshot;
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
function gear(save){
 const plain=save.saveEncoding?decodeSave(save):save;
 return {items:plain.inventory.items,equipped:plain.inventory.equipped,builds:plain.equipmentBuilds};
}
test('format 36 cloud saves archive the format 35 gear row and reject a downgrade',async()=>{
 assert.equal(MAX_SAVE_BYTES,250_000);
 assert.throws(()=>parseJsonPayload('x'.repeat(MAX_SAVE_BYTES+10_001)),/too large/);
 const older=newSave(now);older.version=35;
 older.inventory.items.push({uid:'00000000-0000-4000-8000-000000000010',baseId:'set-venomheart-10-relic',level:10,obtainedAt:now,locked:true});
 older.inventory.equipped.rex={...older.inventory.equipped.rex,fang:older.inventory.items.at(-1).uid};
 older.equipmentBuilds={version:1,builds:[{slot:0,name:'Hunt',crew:['rex'],gear:[{fang:older.inventory.items.at(-1).uid}]}]};
 assert.equal(validateCloudSave(older),null);
 const pool=memoryPool(older),modern=encodeSave(restore(JSON.parse(JSON.stringify(older)),now));
 assert.equal(modern.saveEncoding,4);assert.equal(validateCloudSave(modern),null);
 const saved=await persistCloudSave(pool,'gear',1,modern);
 assert.equal(saved.revision,2);assert.equal(pool.data.history.length,1);assert.equal(pool.data.history[0].version,35);
 assert.deepEqual(pool.data.history[0],older);
 assert.deepEqual(gear(pool.data.history[0]),gear(older));
 assert.deepEqual(gear(pool.data.save),gear(modern));
 const downgrade=decodeSave(JSON.parse(JSON.stringify(modern)));downgrade.version=35;
 assert.match(validateCloudSaveVersionTransition(pool.data.save,downgrade),/newer game version/);
 const blocked=await persistCloudSave(pool,'gear',2,downgrade);
 assert.equal(blocked.blocked,true);assert.equal(pool.data.revision,2);assert.deepEqual(pool.data.save,modern);assert.equal(pool.data.history.length,1);
});
