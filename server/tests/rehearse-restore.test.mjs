import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {persistCloudSave} from '../cloud-save-store.mjs';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {assertRestoredCopy,rehearse,LIVE_DATABASE_ID} from '../../tools/rehearse-save-restore.mjs';
import * as game from '../../web/src/game.js';
import * as encoding from '../../web/src/saveEncoding.js';

const now=Date.UTC(2026,11,28,1),current={...game,...encoding};
function released(stage){const save=game.newSave(now);Object.assign(save,{version:37,stage,wins:stage*2,bones:stage*10});for(const key of ['quests','skillWorks','world'])delete save[key];delete save.campSkills.skills.tracking;delete save.campSkills.skills.beastcraft;return save;}
async function copy(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-rehearse-')),pool=openSqlitePool(path.join(dir,'primalbound.sqlite'));
 t.after(async()=>{await pool.end();fs.rmSync(dir,{recursive:true,force:true});});
 for(const [i,stage] of [1,160,4512,10001].entries()){
  await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',['u'+i,'Secret'+i,'secret'+i,'hash']);
  await pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2::jsonb,1) ON CONFLICT(user_id) DO NOTHING RETURNING revision,updated_at',['u'+i,JSON.stringify(released(stage))]);
 }
 // The SQLite stand-in only answers the game's own queries; the rehearsal's two extra reads go straight to it.
 const query=pool.query.bind(pool);
 pool.query=(sql,args)=>/^SELECT count|^SELECT user_id FROM pb_saves$/.test(sql)?Promise.resolve({rows:pool.raw.prepare(sql).all()}):query(sql,args);
 return pool;
}

test('the rehearsal refuses the live database',()=>{
 assert.throws(()=>assertRestoredCopy(`postgres://u:p@${LIVE_DATABASE_ID}-a.singapore-postgres.render.com/db`),/live player database/);
 assert.throws(()=>assertRestoredCopy(''),/RESTORE_COPY_URL/);assert.throws(()=>assertRestoredCopy('postgres://u:p@localhost/db'),/not a Render/);
 assertRestoredCopy('postgres://u:p@dpg-copy123-a.singapore-postgres.render.com/db');
});
test('it upgrades every save, goes back exactly and prints no player details',async t=>{
 const report=await rehearse(await copy(t),current,{now});
 assert.equal(report.passed,true,JSON.stringify(report));assert.deepEqual([report.saves,report.upgraded,report.wentBack],[4,4,4]);
 assert.deepEqual(report.formats,{37:4});assert.ok(!/secret|"u\d"/i.test(JSON.stringify(report)));
});
test('it reports lost progress',async t=>{
 const broken={...current,restore:(save,at)=>({...current.restore(save,at),bones:0})};
 const report=await rehearse(await copy(t),current,{now,current:broken});
 assert.equal(report.passed,false);assert.equal(report.problems['bones changed'],4);
});
test('a device copy kept beside the pre-update copy is not mistaken for it',async t=>{
 const pool=await copy(t);
 for(const i of [0,2])await pool.query("INSERT INTO pb_save_history(user_id,revision,save_data,archive_kind,device_id,archive_id) VALUES($1,$2,$3::jsonb,$4,$5,$6) ON CONFLICT(user_id,revision,archive_kind,device_id) DO NOTHING",['u'+i,1,JSON.stringify(released(7)),'device','phone','a'.repeat(32)]);
 const report=await rehearse(pool,current,{now});
 assert.equal(report.passed,true,JSON.stringify(report));assert.equal(report.deviceCopiesBeside,2);
});
test('a copy that was already upgraded goes back first and is then tested again',async t=>{
 const pool=await copy(t);
 for(const i of [0,1,2,3]){const row=(await pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',['u'+i])).rows[0];
  await persistCloudSave(pool,'u'+i,row.revision,current.encodeSave(current.restore(typeof row.save_data==='string'?JSON.parse(row.save_data):row.save_data,now)));}
 const report=await rehearse(pool,current,{now});
 assert.equal(report.passed,true,JSON.stringify(report));assert.deepEqual([report.wentBackFirst,report.formats],[4,{37:4}]);
});
