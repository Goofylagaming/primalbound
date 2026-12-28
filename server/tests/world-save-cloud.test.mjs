import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {persistCloudSave,restoreArchivedCloudSave} from '../cloud-save-store.mjs';
import {listCloudHistory,trimCloudHistory} from '../cloud-history.mjs';
import {validateCloudSave} from '../account-core.mjs';
import {newSave,restore} from '../../web/src/game.js';
import {encodeSave,decodeSave} from '../../web/src/saveEncoding.js';
import {credit} from '../../web/src/worldTally.js';
import {observeWorldQuests} from '../../web/src/worldQuests.js';
const now=Date.UTC(2026,11,28,1);
async function setup(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-world-')),pool=openSqlitePool(path.join(dir,'primalbound.sqlite'));
 t.after(async()=>{await pool.end();fs.rmSync(dir,{recursive:true,force:true});});
 await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',['u1','Dino','dino','hash']);
 return pool;
}
const released=()=>{const save=newSave(now);Object.assign(save,{version:37,stage:4512,wins:9000,bones:123456});delete save.quests;delete save.skillWorks;delete save.campSkills.skills.tracking;delete save.campSkills.skills.beastcraft;return save;};
const read=async pool=>(await pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',['u1'])).rows[0];
test('the cloud copy from before the update is kept for good and restores exactly',async t=>{
 const pool=await setup(t),old=released();
 assert.equal((await persistCloudSave(pool,'u1',0,old)).revision,1);
 let save=credit(observeWorldQuests(restore(old,now)),{herbs:3}),revision=1;
 // Forty later checkpoints, four times what the ordinary list keeps.
 for(let i=0;i<40;i++){
  save=credit(save,{herbs:1});
  const packed=encodeSave(save);assert.equal(validateCloudSave(packed),null);
  const stored=await persistCloudSave(pool,'u1',revision,packed,{alwaysArchiveHistory:true});
  assert.equal(stored.revision,++revision);
 }
 const list=(await listCloudHistory(pool,'u1')).rows;
 assert.equal(list.length,11);
 assert.deepEqual([list.at(-1).revision,Number(list.at(-1).version),Number(list.at(-1).stage)],[1,37,4512]);
 assert.deepEqual(list.slice(0,10).map(x=>x.revision),Array.from({length:10},(_,i)=>40-i));
 const kept=(await pool.query('SELECT save_data FROM pb_save_history WHERE user_id=$1 AND revision=$2',['u1',1])).rows;
 const copy=kept[0]?.save_data;
 assert.deepEqual(typeof copy==='string'?JSON.parse(copy):copy,old);
 // Going back is itself undoable: the World save becomes a checkpoint.
 await restoreArchivedCloudSave(pool,'u1',revision,old);
 assert.deepEqual((await read(pool)).save_data,old);
 const after=(await listCloudHistory(pool,'u1')).rows;
 assert.equal(after[0].revision,revision);assert.equal(Number(after[0].version),38);
 assert.ok(after.some(x=>x.revision===1&&Number(x.version)===37));
 // And playing on from the restored copy updates it again with nothing lost.
 const again=restore((await read(pool)).save_data,now);assert.equal(again.stage,4512);assert.equal(again.version,38);
});
test('quests and jobs come back from the cloud as they were saved',async t=>{
 const pool=await setup(t);
 const save={...credit(observeWorldQuests(restore(released(),now)),{herbs:12,'foe-raptors':4})};
 save.world={...save.world,done:['stick-and-stone'],taps:{'arena-of-cinders':1},jobs:{...save.world.jobs,0:{done:3}}};
 await persistCloudSave(pool,'u1',0,encodeSave(save));
 assert.deepEqual(restore(decodeSave((await read(pool)).save_data),now).world,save.world);
});
test('a brand-new format 38 player keeps the ordinary ten checkpoints',async t=>{
 const pool=await setup(t);let revision=0;
 for(let i=0;i<20;i++){await persistCloudSave(pool,'u1',revision,encodeSave(newSave(now)),{alwaysArchiveHistory:true});revision++;}
 assert.equal((await listCloudHistory(pool,'u1')).rows.length,10);
});
test('Postgres gets the same rule',async()=>{
 const seen=[];await trimCloudHistory({query:async(sql,args)=>{seen.push([sql,args]);return {rows:[]};}},'u1');
 const [sql,args]=seen.find(x=>x[0].startsWith('DELETE FROM pb_save_history'));
 assert.match(sql,/UNION SELECT MAX\(revision\) FROM pb_save_history WHERE user_id=\$1 AND archive_kind='checkpoint' GROUP BY save_data->>'version'/);
 assert.deepEqual(args,['u1']);
});
