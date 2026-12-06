import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {persistCloudSave,restoreArchivedCloudSave} from '../cloud-save-store.mjs';
import {listCloudHistory,publicHistoryEntry,selectArchivedSave} from '../cloud-history.mjs';
import {resolveCloudConflict} from '../cloud-save-conflict.mjs';
import {validateCloudSave,MAX_SAVE_BYTES} from '../account-core.mjs';
import {newSave} from '../../web/src/game.js';
import {freshExploration} from '../../web/src/explorationState.js';
import {publicDeviceList} from '../../web/src/saveConflictSummary.js';

const now=1793133000000;
const field={id:'field-tent-device1',label:'Field tent'};
const kitchen={deviceId:'kitchen-tablet-0001',deviceLabel:'Kitchen tablet'};
async function setup(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pb-w88-'));
 const pool=openSqlitePool(path.join(dir,'primalbound.sqlite'));
 t.after(async()=>{await pool.end();fs.rmSync(dir,{recursive:true,force:true});});
 await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',['u1','Dino','dino','hash']);
 return pool;
}
function played(stage,bones){const save=newSave(now);save.stage=stage;save.bones=bones;return save;}
const read=pool=>pool.query('SELECT save_data,revision,updated_at,last_device_label FROM pb_saves WHERE user_id=$1',['u1']);
const copies=pool=>pool.query('SELECT revision,archive_kind FROM pb_save_history WHERE user_id=$1 ORDER BY revision,archive_kind',['u1']);
const devices=pool=>pool.query('SELECT device_id,label,last_revision,sync_state FROM pb_save_devices WHERE user_id=$1',['u1']);

test('a stale upload is rejected and leaves the cloud save, revision and history unchanged',async t=>{
 const pool=await setup(t),first=played(40,800);
 assert.equal((await persistCloudSave(pool,'u1',0,first,{device:field})).revision,1);
 const stale=await persistCloudSave(pool,'u1',0,played(12,100),{device:kitchen});
 assert.equal(stale,null);
 const row=(await read(pool)).rows[0];
 assert.equal(row.revision,1);assert.equal(row.last_device_label,'Field tent');assert.equal(row.save_data.stage,40);
 assert.equal((await copies(pool)).rows.length,0);
});

test('keep this device archives the cloud save, keep cloud archives the device, and keep both archives both',async t=>{
 const pool=await setup(t),cloud=played(40,800),local=played(12,100);
 await persistCloudSave(pool,'u1',0,cloud,{device:field});
 const both=await resolveCloudConflict(pool,'u1',{choice:'both',expectedRevision:1,data:local,...kitchen});
 assert.equal(both.status,200);assert.equal(both.archived,'both');assert.equal(both.revision,1);
 assert.equal((await read(pool)).rows[0].save_data.stage,40);
 assert.deepEqual((await copies(pool)).rows.map(row=>row.archive_kind).sort(),['checkpoint','device']);
 assert.equal((await devices(pool)).rows[0].sync_state,'separate');
 const keptCloud=await resolveCloudConflict(pool,'u1',{choice:'cloud',expectedRevision:1,data:local,...kitchen});
 assert.equal(keptCloud.status,200);assert.equal(keptCloud.archived,'device');
 assert.equal((await read(pool)).rows[0].save_data.bones,800);
 assert.equal((await read(pool)).rows[0].last_device_label,'Kitchen tablet');
 const keptDevice=await resolveCloudConflict(pool,'u1',{choice:'device',expectedRevision:1,data:local,...kitchen});
 assert.equal(keptDevice.status,200);assert.equal(keptDevice.archived,'cloud');assert.equal(keptDevice.revision,2);
 assert.equal((await read(pool)).rows[0].save_data.stage,12);
 const archived=(await pool.query('SELECT save_data,archive_kind FROM pb_save_history WHERE user_id=$1 AND revision=$2 AND archive_kind=$3',['u1',1,'checkpoint'])).rows;
 assert.equal(archived.length,1);assert.equal(archived[0].save_data.stage,40);
});

test('a stale choice and a downgrade or lost discovery do not overwrite the cloud save',async t=>{
 const pool=await setup(t),cloud=played(40,800);
 cloud.operations.exploration=freshExploration();cloud.operations.exploration.seen=4;cloud.operations.exploration.last[0]=4;cloud.operations.exploration.total=3;cloud.operations.exploration.steps[0]=3;cloud.operations.exploration.relics=1;
 assert.equal(validateCloudSave(cloud),null);
 await persistCloudSave(pool,'u1',0,cloud,{device:field});
 const lost=structuredClone(cloud);lost.operations.exploration.relics=0;lost.stage=41;
 assert.equal(validateCloudSave(lost),null);
 const blocked=await resolveCloudConflict(pool,'u1',{choice:'device',expectedRevision:1,data:lost,...kitchen});
 assert.equal(blocked.status,409);assert.equal(blocked.blocked,true);assert.match(blocked.error,/discovery|relic|recorded|progress/i);
 assert.equal((await read(pool)).rows[0].revision,1);assert.equal((await read(pool)).rows[0].save_data.operations.exploration.relics,1);
 assert.equal((await copies(pool)).rows.length,0);
 const older=played(50,900);older.version=36;
 const downgrade=await resolveCloudConflict(pool,'u1',{choice:'device',expectedRevision:1,data:older,...kitchen});
 assert.equal(downgrade.status,409);assert.equal(downgrade.blocked,true);assert.match(downgrade.error,/newer game version/);
 assert.equal((await read(pool)).rows[0].revision,1);
 const stale=await resolveCloudConflict(pool,'u1',{choice:'device',expectedRevision:4,data:played(12,100),...kitchen});
 assert.equal(stale.status,409);assert.equal(stale.conflict,true);
 assert.equal((await read(pool)).rows[0].save_data.stage,40);
 const future=played(40,800);future.operations={...cloud.operations,exploration:{...cloud.operations.exploration,seen:1000000}};
 const rejected=await resolveCloudConflict(pool,'u1',{choice:'both',expectedRevision:1,data:future,...kitchen});
 assert.equal(rejected.status,400);assert.equal((await copies(pool)).rows.length,0);
});

test('device names are recorded without returning the device id to the player view',async t=>{
 const pool=await setup(t);
 await persistCloudSave(pool,'u1',0,played(4,450),{device:field});
 const rows=(await devices(pool)).rows;
 assert.equal(rows[0].device_id,field.id);
 const shown=publicDeviceList(rows,field.id);
 assert.equal(shown[0].thisDevice,true);assert.equal(shown[0].label,'Field tent');
 assert.equal(JSON.stringify(shown).includes(field.id),false);
 assert.equal(MAX_SAVE_BYTES,250000);
});

test('history keeps ten revisions when a device copy shares a revision, and the listing still shows the older checkpoint',async t=>{
 const pool=await setup(t);
 let current=await persistCloudSave(pool,'u1',0,played(2,10),{device:field});
 for(let step=0;step<9;step++)current=await persistCloudSave(pool,'u1',current.revision,played(3+step,20+step),{alwaysArchiveHistory:true});
 assert.equal(current.revision,10);
 for(const revision of [5,6,7,8,9])await pool.query("INSERT INTO pb_save_history(user_id,revision,save_data,archive_kind) VALUES($1,$2,$3::jsonb,$4) ON CONFLICT(user_id,revision,archive_kind) DO NOTHING",['u1',revision,JSON.stringify(played(revision,revision)),'device']);
 const both=await resolveCloudConflict(pool,'u1',{choice:'both',expectedRevision:10,data:played(8,80),...kitchen});
 assert.equal(both.status,200);
 const stored=(await copies(pool)).rows;
 const revisions=new Set(stored.map(row=>row.revision));
 assert.equal(revisions.has(1),true);
 assert.equal(stored.filter(row=>row.revision===10).map(row=>row.archive_kind).sort().join(','),'checkpoint,device');
 assert.equal(stored.length>10,true);
 const listed=(await listCloudHistory(pool,'u1')).rows;
 assert.equal(listed.some(row=>row.revision===1&&row.archive_kind==='checkpoint'),true);
 assert.equal(listed.filter(row=>row.revision===10).length,2);
});

test('restoring an archived device copy is refused when keep this device would be refused',async t=>{
 const pool=await setup(t),cloud=played(40,800);
 cloud.operations.exploration=freshExploration();cloud.operations.exploration.seen=4;cloud.operations.exploration.last[0]=4;cloud.operations.exploration.total=3;cloud.operations.exploration.steps[0]=3;cloud.operations.exploration.relics=1;
 await persistCloudSave(pool,'u1',0,cloud,{device:field});
 const lost=structuredClone(cloud);lost.operations.exploration.relics=0;
 assert.equal(validateCloudSave(lost),null);
 const blockedChoice=await resolveCloudConflict(pool,'u1',{choice:'device',expectedRevision:1,data:lost,...kitchen});
 assert.equal(blockedChoice.status,409);assert.equal(blockedChoice.blocked,true);
 const kept=await resolveCloudConflict(pool,'u1',{choice:'both',expectedRevision:1,data:lost,...kitchen});
 assert.equal(kept.status,200);assert.equal((await read(pool)).rows[0].save_data.operations.exploration.relics,1);
 const deviceCopy=(await pool.query('SELECT save_data FROM pb_save_history WHERE user_id=$1 AND revision=$2 AND archive_kind=$3',['u1',1,'device'])).rows[0];
 const restored=await restoreArchivedCloudSave(pool,'u1',1,deviceCopy.save_data,'device');
 assert.equal(restored.blocked,true);assert.match(restored.message,/discovery|relic|recorded|progress/i);
 assert.equal((await read(pool)).rows[0].revision,1);
 assert.equal((await read(pool)).rows[0].save_data.operations.exploration.relics,1);
 const older=played(50,900);older.version=36;
 const downgraded=await restoreArchivedCloudSave(pool,'u1',1,older,'device');
 assert.equal(downgraded.blocked,true);assert.match(downgraded.message,/newer game version/);
 assert.equal((await read(pool)).rows[0].revision,1);
 const checkpoint=await restoreArchivedCloudSave(pool,'u1',1,played(12,100),'checkpoint');
 assert.equal(checkpoint.revision,2);
});

test('keep cloud and keep both leave every device copy at that revision',async t=>{
 const pool=await setup(t),cloud=played(40,800),tent=played(12,100),tablet=played(18,250);
 await persistCloudSave(pool,'u1',0,cloud,{device:field});
 const first=await resolveCloudConflict(pool,'u1',{choice:'both',expectedRevision:1,data:tent,deviceId:field.id,deviceLabel:field.label});
 assert.equal(first.status,200);
 const second=await resolveCloudConflict(pool,'u1',{choice:'both',expectedRevision:1,data:tablet,...kitchen});
 assert.equal(second.status,200);
 assert.equal((await read(pool)).rows[0].save_data.stage,40);
 assert.equal((await read(pool)).rows[0].revision,1);
 const copies=(await pool.query('SELECT revision,archive_kind,device_id,save_data FROM pb_save_history WHERE user_id=$1 ORDER BY revision,archive_kind,device_id',['u1'])).rows;
 const devices=copies.filter(row=>row.archive_kind==='device');
 assert.deepEqual(devices.map(row=>row.save_data.stage).sort((a,b)=>a-b),[12,18]);
 assert.equal(new Set(devices.map(row=>row.device_id)).size,2);
 const again=await resolveCloudConflict(pool,'u1',{choice:'cloud',expectedRevision:1,data:played(22,300),deviceId:field.id,deviceLabel:field.label});
 assert.equal(again.status,200);
 const after=(await pool.query('SELECT revision,archive_kind,device_id,save_data FROM pb_save_history WHERE user_id=$1 ORDER BY revision,archive_kind,device_id',['u1'])).rows.filter(row=>row.archive_kind==='device');
 assert.deepEqual(after.map(row=>[row.device_id,row.save_data.stage]).sort((a,b)=>a[0].localeCompare(b[0])),[[field.id,22],[kitchen.deviceId,18]]);
 assert.equal((await read(pool)).rows[0].save_data.stage,40);
 const listed=(await listCloudHistory(pool,'u1')).rows;
 assert.equal(JSON.stringify(listed).includes(field.id),false);
 assert.equal(JSON.stringify(listed).includes(kitchen.deviceId),false);
 assert.equal(listed.filter(row=>row.archive_kind==='device').length,2);
 const shown=listed.map(publicHistoryEntry);
 assert.equal(JSON.stringify(shown).includes(field.id),false);
 assert.equal(shown.filter(row=>row.archiveKind==='device').every(row=>/^[a-f0-9]{32}$/.test(row.id)),true);
 const picked=await selectArchivedSave(pool,'u1',1,'device',shown.find(row=>row.archiveKind==='device'&&row.stage===18).id);
 assert.equal(picked.rows[0].save_data.stage,18);
 const ambiguous=await selectArchivedSave(pool,'u1',1,'device','');
 assert.equal(ambiguous.ambiguous,true);
 let current=await persistCloudSave(pool,'u1',1,played(41,810),{alwaysArchiveHistory:true,device:field});
 for(let step=0;step<8;step++)current=await persistCloudSave(pool,'u1',current.revision,played(42+step,820+step),{alwaysArchiveHistory:true});
 assert.equal(current.revision,10);
 const kept=(await pool.query('SELECT revision,archive_kind,device_id,save_data FROM pb_save_history WHERE user_id=$1',['u1'])).rows;
 assert.equal(kept.some(row=>row.revision===1&&row.archive_kind==='device'&&row.device_id===kitchen.deviceId),true);
 assert.equal(new Set(kept.map(row=>row.revision)).size<=10,true);
});

test('boot applies the idempotent W88 upgrade after creating the base schema',()=>{
 const migration=fs.readFileSync(new URL('../migrations/w88-cross-device-saves.sql',import.meta.url),'utf8');
 const server=fs.readFileSync(new URL('../index.mjs',import.meta.url),'utf8');
 assert.match(migration,/CREATE TABLE IF NOT EXISTS pb_save_devices/);
 assert.match(migration,/ADD COLUMN IF NOT EXISTS last_device_label/);
 assert.match(migration,/ADD COLUMN IF NOT EXISTS archive_kind/);
 assert.match(migration,/ADD COLUMN IF NOT EXISTS device_id/);
 assert.match(migration,/UPDATE pb_save_history\s+SET archive_id = md5\(/);
 assert.match(migration,/WHERE archive_id = ''/);
 assert.match(migration,/NOT LIKE '%device_id%'/);
 assert.match(migration,/PRIMARY KEY \(user_id, revision, archive_kind, device_id\)/);
 const schemaAt=server.indexOf('schema.sql');
 const migrationAt=server.indexOf('migrations","w88-cross-device-saves.sql');
 assert.equal(schemaAt>=0&&migrationAt>schemaAt,true);
 assert.equal(server.includes('MAX_SAVE_BYTES'),false);
});
