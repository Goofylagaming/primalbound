import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {persistCloudSave} from '../cloud-save-store.mjs';
import {difficultyTransitionProblem} from '../difficulty-transition.mjs';
import {newSave} from '../../web/src/game.js';
import {encodeSave,decodeSave} from '../../web/src/saveEncoding.js';
const now=1794200000000;
const saved=()=>{const s=newSave(now);s.stage=11;s.difficultyLadder={version:1,veteran:10,apex:3};s.researchArchive.fossils={rex:{skull:12,vertebra:13,limb:14,'rare-specimen':5}};return s;};
for(const compact of [false,true])test('ordinary '+(compact?'compact':'raw')+' cloud transitions retain both earned ladder counters',()=>{
 const before=saved(),encode=compact?encodeSave:s=>s;
 if(compact)assert.ok(encode(before).saveEncoding,'Fixture must exercise actual compact persistence');
 const missing=structuredClone(before);delete missing.difficultyLadder;
 for(const next of [missing,{...before,difficultyLadder:{version:1,veteran:9,apex:3}},{...before,difficultyLadder:{version:1,veteran:10,apex:2}}])assert.match(difficultyTransitionProblem(encode(before),encode(next)),/Update and reload/);
 assert.equal(difficultyTransitionProblem(encode(before),encode({...before,bones:before.bones+12})),null);
 assert.equal(difficultyTransitionProblem(encode(before),encode({...before,difficultyLadder:{version:1,veteran:10,apex:4}})),null);
});
test('old saves and empty ledgers remain compatible',()=>{const old=newSave(now);assert.equal(difficultyTransitionProblem(old,saved()),null);assert.equal(difficultyTransitionProblem({...old,difficultyLadder:{version:1,veteran:0,apex:0}},old),null);});
test('invalid earned ledgers are not silently reset',()=>{assert.match(difficultyTransitionProblem({...saved(),difficultyLadder:{version:2,veteran:10,apex:3}},saved()),/could not be safely verified/);assert.match(difficultyTransitionProblem(saved(),{...saved(),difficultyLadder:{version:1,veteran:-1,apex:0}}),/could not be safely verified/);});
async function database(t){const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-w65-')),pool=openSqlitePool(path.join(dir,'test.sqlite'));t.after(async()=>{await pool.end();fs.rmSync(dir,{recursive:true,force:true});});await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',['w65','Ladder','ladder','hash']);return pool;}
const read=async pool=>(await pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',['w65'])).rows[0];
test('real cloud store rejects an old tab atomically without changing data, revision or history',async t=>{const pool=await database(t),before=encodeSave(saved());assert.equal((await persistCloudSave(pool,'w65',0,before)).revision,1);const old=structuredClone(decodeSave(before));delete old.difficultyLadder;old.bones+=90;const result=await persistCloudSave(pool,'w65',1,encodeSave(old));assert.equal(result.blocked,true);const row=await read(pool);assert.equal(row.revision,1);assert.deepEqual(row.save_data,before);const history=await pool.query("SELECT revision,saved_at,save_data->>'stage' AS stage,save_data->>'bones' AS bones,save_data->>'wins' AS wins FROM pb_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT 10",['w65']);assert.equal(history.rowCount,0);});
test('explicit archived recovery can deliberately restore an older campaign and preserves the displaced ladder save',async t=>{const pool=await database(t),before=encodeSave(saved());await persistCloudSave(pool,'w65',0,before);const old=newSave(now);const result=await persistCloudSave(pool,'w65',1,old,{alwaysArchiveHistory:true});assert.equal(result.revision,2);assert.deepEqual((await read(pool)).save_data,old);const backup=await pool.query('SELECT save_data FROM pb_save_history WHERE user_id=$1 AND revision=$2',['w65',1]);assert.deepEqual(backup.rows[0].save_data,before);});
test('normal updated-client cloud saving still progresses exactly once',async t=>{const pool=await database(t),before=saved();await persistCloudSave(pool,'w65',0,encodeSave(before));const next={...before,bones:before.bones+50,difficultyLadder:{version:1,veteran:10,apex:4}};assert.equal((await persistCloudSave(pool,'w65',1,encodeSave(next))).revision,2);assert.equal(await persistCloudSave(pool,'w65',1,encodeSave(next)),null);assert.deepEqual(decodeSave((await read(pool)).save_data),next);});
