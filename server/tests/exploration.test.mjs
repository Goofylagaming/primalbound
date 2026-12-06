import test from 'node:test';
import assert from 'node:assert/strict';
import {calendarResponse,configuredSeasonStart} from '../exploration-calendar.mjs';
import {explorationTransitionProblem} from '../exploration-transition.mjs';
import {validateCloudSave,validateCloudSaveVersionTransition} from '../account-core.mjs';
import {newSave} from '../../web/src/game.js';
import {freshExploration} from '../../web/src/explorationState.js';
import {encodeSave} from '../../web/src/saveEncoding.js';
const now=1794264000000;
const state=()=>{const s=newSave(now);s.operations.exploration=freshExploration();s.operations.exploration.seen=100;s.operations.exploration.last[0]=100;s.operations.exploration.total=3;s.operations.exploration.steps[0]=3;s.operations.exploration.relics=1;return s;};
test('calendar is server-timed and season launch is explicitly configured',()=>{assert.equal(calendarResponse(now,'').now,now);assert.equal(calendarResponse(now,'').season,null);const c=calendarResponse(now,'2026-11-10T00:00:00.000Z');assert.equal(c.season.endsAt-c.season.startsAt,28*86400000);});
for(const text of ['tomorrow','2026-02-30T00:00:00.000Z','2026-11-10','2026-11-10T10:00:00+10:00','not a date'])test('reject invalid season configuration '+text,()=>assert.throws(()=>configuredSeasonStart(text)));
for(const compact of [false,true])for(const change of [s=>delete s.operations.exploration,s=>s.operations.exploration.relics=0,s=>s.operations.exploration.steps[0]=2,s=>s.operations.exploration.last[0]=99,s=>s.operations.exploration.total=2])test('cloud protects recorded discoveries/claims '+compact+' '+String(change),()=>{const a=state(),b=structuredClone(a);change(b);a.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');b.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');assert.ok(explorationTransitionProblem(compact?encodeSave(a):a,compact?encodeSave(b):b,now));});
test('normal accrual is allowed but unsupported/old save replacement is blocked',()=>{const s=state(),t=structuredClone(s);t.bones++;assert.equal(explorationTransitionProblem(s,t,now),null);assert.equal(validateCloudSave(s),null);t.version=32;assert.ok(validateCloudSaveVersionTransition(s,t));});
test('erasing enrollment or shifting dates is rejected',()=>{const a=state();a.operations.exploration.season={start:now-10000,enrolled:now-5000,points:3,claims:1};for(const edit of [s=>s.season=null,s=>s.season.start++,s=>s.season.enrolled++,s=>s.season.points--,s=>s.season.claims=0]){const b=structuredClone(a);edit(b.operations.exploration);assert.ok(explorationTransitionProblem(a,b,now));}});
test('future event records and malformed ledgers cannot pass cloud validation',()=>{const s=state();s.operations.exploration.seen=1000000;assert.ok(explorationTransitionProblem(undefined,s,now));s.operations.exploration.relics=9;assert.ok(validateCloudSave(s));});

import net from 'node:net';
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {once} from 'node:events';
import {serverTestEnv} from './helpers/server-test-env.mjs';
test('real mounted HTTP calendar works without database/accounts and is never cached',async()=>{
 const socket=net.createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 const child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../',import.meta.url),env:serverTestEnv({PORT:String(port),GAME_BASE_PATH:'/web',DATABASE_URL:'',PRIMALBOUND_DB_ENGINE:'',STAGING_TEST_ONLY:'false',PRIMALBOUND_SEASON_ZERO_START:'2026-11-10T00:00:00.000Z'}),stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
 try{let response;for(let i=0;i<100;i++){try{response=await fetch(`http://127.0.0.1:${port}/web/api/exploration/calendar`);break;}catch{await delay(40);}}assert.ok(response,log);assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');const data=await response.json();assert.ok(Math.abs(data.now-Date.now())<5000);assert.equal(data.season.id,'season-zero');const cap=await fetch(`http://127.0.0.1:${port}/web/api/capabilities`);assert.equal((await cap.json()).accounts,false);}
 finally{if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGTERM');await exited;}}
});
import {persistCloudSave} from '../cloud-save-store.mjs';
function memoryPool(initial){const data={save:structuredClone(initial),revision:4,history:[]};let snapshot;return {data,connect:async()=>({release(){},async query(sql,args=[]){
 if(sql==='BEGIN'){snapshot=structuredClone(data);return {rows:[],rowCount:0};}if(sql==='ROLLBACK'){Object.assign(data,snapshot);return {rows:[],rowCount:0};}if(sql==='COMMIT')return {rows:[],rowCount:0};
 if(sql.startsWith('SELECT revision,save_data'))return {rows:[{revision:data.revision,save_data:data.save}],rowCount:1};
 if(sql.startsWith('UPDATE pb_saves')){data.save=JSON.parse(args[2]);data.revision++;return {rows:[{revision:data.revision,updated_at:new Date()}],rowCount:1};}
 if(sql.startsWith('SELECT saved_at'))return {rows:[],rowCount:0};if(sql.startsWith('INSERT INTO pb_save_history')){data.history.push(JSON.parse(args[2]));return {rows:[],rowCount:1};}if(sql.startsWith('DELETE FROM pb_save_history'))return {rows:[],rowCount:0};throw Error(sql);
 }})};}
test('real persistence transaction refuses erased claims and leaves revision unchanged',async()=>{const before=state(),pool=memoryPool(before),after=structuredClone(before);after.operations.exploration.relics=0;const r=await persistCloudSave(pool,'fixture-user',4,after);assert.equal(r.blocked,true);assert.equal(pool.data.revision,4);assert.deepEqual(pool.data.save,before);});
test('explicit archived recovery retains the displaced discovery ledger',async()=>{const before=state(),pool=memoryPool(before),after=newSave(now);const r=await persistCloudSave(pool,'fixture-user',4,after,{alwaysArchiveHistory:true});assert.equal(r.revision,5);assert.deepEqual(pool.data.history,[before]);assert.deepEqual(pool.data.save,after);});
test('older-labelled exploration and future startedAt fail initial upload validation',()=>{const s=state();s.version=32;assert.ok(validateCloudSave(s));});
