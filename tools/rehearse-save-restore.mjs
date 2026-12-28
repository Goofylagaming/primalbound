/**
 * Practice restore for a save-format change. Runs on a RESTORED COPY of the player database, never the live one.
 * It upgrades every player's cloud save with this version of the game, then goes back to the copy kept from
 * before the update, and checks nothing was lost either way. Prints totals only: no names, ids or save contents.
 *
 *   RESTORE_COPY_URL   external address of the restored copy (set it yourself; never paste it in chat or commit it)
 *   RELEASED_WEB_SRC   folder holding web/src of the version players have now
 *   node tools/rehearse-save-restore.mjs
 */
import path from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {persistCloudSave,restoreArchivedCloudSave} from '../server/cloud-save-store.mjs';
import {listCloudHistory,selectArchivedSave} from '../server/cloud-history.mjs';
import {validateCloudSave,MAX_SAVE_BYTES} from '../server/account-core.mjs';
import * as game from '../web/src/game.js';
import * as encoding from '../web/src/saveEncoding.js';
import {SAVE_FORMAT_VERSION} from '../web/src/saveVersion.js';

/** The live player database. The rehearsal writes, so it must never be pointed here. */
export const LIVE_DATABASE_ID='dpg-dc4h9nmc6qcc73djgdjg';
const TABLES=['pb_users','pb_sessions','pb_saves','pb_save_history','pb_save_devices'];
const plain=value=>typeof value==='string'?JSON.parse(value):value;
/** Full stamina is stamped with the moment it is read, so hold the clock still while comparing. */
const atMoment=(now,run)=>{const clock=Date.now;Date.now=()=>now;try{return run();}finally{Date.now=clock;}};
const same=(a,b)=>isDeepStrictEqual(JSON.parse(JSON.stringify(a??null)),JSON.parse(JSON.stringify(b??null)));

export function assertRestoredCopy(url){
 if(!url)throw new Error('Set RESTORE_COPY_URL to the restored copy first.');
 const host=new URL(url).hostname;
 if(!host.startsWith('dpg-'))throw new Error('RESTORE_COPY_URL is not a Render database address.');
 if(url.includes(LIVE_DATABASE_ID))throw new Error('That is the live player database. Use the restored copy.');
}

export async function rehearse(pool,released,{now=Date.now(),current={...game,...encoding}}={}){
 const report={rows:{},saves:0,formats:{},upgraded:0,wentBack:0,wentBackFirst:0,deviceCopiesBeside:0,largestBytes:0,limitBytes:MAX_SAVE_BYTES,changedParts:{},problems:{}};
 const problem=kind=>{report.problems[kind]=(report.problems[kind]||0)+1;};
 for(const table of TABLES)report.rows[table]=Number((await pool.query(`SELECT count(*) AS n FROM ${table}`)).rows[0].n);
 const players=(await pool.query('SELECT user_id FROM pb_saves')).rows.map(row=>row.user_id);
 for(const id of players){
  report.saves++;
  try{
   const read=async()=>(await pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',[id])).rows[0];
   let row=await read();
   // An earlier run may have left this copy upgraded. Go back to the kept pre-update copy, then test again.
   if(plain(row.save_data).version===SAVE_FORMAT_VERSION){
    const older=(await listCloudHistory(pool,id)).rows.find(x=>x.archive_kind==='checkpoint'&&Number(x.version)<SAVE_FORMAT_VERSION);
    const kept=older&&(await selectArchivedSave(pool,id,older.revision,'checkpoint')).rows[0];
    if(!kept){problem('no copy from before the update');continue;}
    if(older.revision!==row.revision-1)problem('the kept copy is not the last one before the update');
    if(!await restoreArchivedCloudSave(pool,id,row.revision,plain(kept.save_data))){problem('going back was refused');continue;}
    report.wentBackFirst++;row=await read();
   }
   const original=plain(row.save_data),format=String(original.version??'none');
   report.formats[format]=(report.formats[format]||0)+1;
   const before=atMoment(now,()=>released.restore(released.decodeSave(structuredClone(original)),now));
   const after=atMoment(now,()=>current.restore(current.decodeSave(structuredClone(original)),now));
   // Compare what players have now with what the new version gives them. Only additions are expected.
   for(const key of Object.keys(before)){
    if(key==='version')continue;
    let was=before[key],is=after[key];
    if(key==='dinos')is=is.filter(d=>was.some(old=>old.id===d.id));
    if(key==='campSkills')is={...is,version:was.version,skills:Object.fromEntries(Object.keys(was.skills).map(id=>[id,is.skills[id]]))};
    if(!same(was,is))report.changedParts[key]=(report.changedParts[key]||0)+1;
   }
   if(before.dinos.some(d=>!after.dinos.some(x=>x.id===d.id)))problem('creature missing');
   for(const key of ['stage','wins','bones'])if(before[key]!==after[key])problem(key+' changed');
   const packed=current.encodeSave(after),bytes=Buffer.byteLength(JSON.stringify(packed));
   report.largestBytes=Math.max(report.largestBytes,bytes);
   if(bytes>MAX_SAVE_BYTES)problem('save too large');
   if(validateCloudSave(packed))problem('refused by the server check');
   if(!same(atMoment(now,()=>current.restore(current.decodeSave(structuredClone(packed)),now)),after))problem('does not read back the same');
   const stored=await persistCloudSave(pool,id,row.revision,packed);
   if(!stored||stored.blocked){problem('upgrade not stored');continue;}
   report.upgraded++;
   const list=(await listCloudHistory(pool,id)).rows;
   // Device copies can share the number, so ask for the checkpoint the way the game does.
   if(list.some(x=>x.archive_kind==='device'))report.deviceCopiesBeside++;
   const kept=list.find(x=>x.revision===row.revision&&x.archive_kind==='checkpoint');
   const copy=kept&&(await selectArchivedSave(pool,id,row.revision,'checkpoint')).rows[0];
   if(!copy||!same(plain(copy.save_data),original)){problem('no exact copy from before the update');continue;}
   const back=await restoreArchivedCloudSave(pool,id,stored.revision,plain(copy.save_data));
   const now2=plain((await pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',[id])).rows[0].save_data);
   if(!back||!same(now2,original)){problem('going back did not match');continue;}
   report.wentBack++;
  }catch(error){problem('error: '+(error.code||error.name));}
 }
 report.passed=!Object.keys(report.problems).length&&!Object.keys(report.changedParts).length&&report.upgraded===report.saves&&report.wentBack===report.saves;
 return report;
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const url=process.env.RESTORE_COPY_URL;assertRestoredCopy(url);
 const load=file=>import(pathToFileURL(path.resolve(process.env.RELEASED_WEB_SRC||'',file)).href);
 const released={...await load('game.js'),...await load('saveEncoding.js')};
 const {createRequire}=await import('node:module'),{Pool}=createRequire(new URL('../server/package.json',import.meta.url))('pg');
 const pool=new Pool({connectionString:url,max:2,ssl:{rejectUnauthorized:true}});
 try{const report=await rehearse(pool,released);console.log(JSON.stringify(report,null,1));if(!report.passed)process.exitCode=1;}
 catch(error){console.error('Rehearsal stopped: '+(error.code||error.name)+' '+String(error.message).replaceAll(url,'[address]'));process.exitCode=1;}
 finally{await pool.end();}
}
