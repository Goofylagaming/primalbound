import {explorationTransitionProblem} from './exploration-transition.mjs';
import {progressionTransitionProblem} from './progression-transition.mjs';
import {difficultyTransitionProblem} from './difficulty-transition.mjs';
import {validateCloudSave,validateCloudSaveVersionTransition,checkSaveRevision} from './account-core.mjs';
import {cleanDeviceLabel,validDeviceId} from '../web/src/saveConflictSummary.js';

const STALE="The cloud save changed before this choice was saved. Compare the saves again. Nothing was overwritten.";

export function readOptionalDevice(body){
 if(body?.deviceId==null&&body?.deviceLabel==null)return {ok:true,device:null};
 if(!validDeviceId(body?.deviceId)||!cleanDeviceLabel(body?.deviceLabel))return {ok:false,error:"Name this device with 1–40 characters before saving."};
 return {ok:true,device:{id:body.deviceId,label:cleanDeviceLabel(body.deviceLabel)}};
}

export async function recordCloudDevice(client,userId,device,revision,state){
 await client.query("INSERT INTO pb_save_devices(user_id,device_id,label,last_revision,last_synced_at,sync_state) VALUES($1,$2,$3,$4,now(),$5) ON CONFLICT(user_id,device_id) DO UPDATE SET label=EXCLUDED.label,last_revision=EXCLUDED.last_revision,last_synced_at=now(),sync_state=EXCLUDED.sync_state",[userId,device.id,device.label,revision,state]);
 await client.query("DELETE FROM pb_save_devices WHERE user_id=$1 AND device_id NOT IN (SELECT device_id FROM pb_save_devices WHERE user_id=$1 ORDER BY last_synced_at DESC LIMIT 8)",[userId]);
}

async function archive(client,userId,revision,save,kind,replace){
 const sql=replace
  ?"INSERT INTO pb_save_history(user_id,revision,save_data,archive_kind) VALUES($1,$2,$3::jsonb,$4) ON CONFLICT(user_id,revision,archive_kind) DO UPDATE SET save_data=EXCLUDED.save_data,saved_at=now()"
  :"INSERT INTO pb_save_history(user_id,revision,save_data,archive_kind) VALUES($1,$2,$3::jsonb,$4) ON CONFLICT(user_id,revision,archive_kind) DO NOTHING";
 await client.query(sql,[userId,revision,JSON.stringify(save),kind]);
}

export async function resolveCloudConflict(pool,userId,body){
 const choice=body?.choice;
 if(!["device","cloud","both"].includes(choice))return {status:400,error:"Choose keep this device, keep cloud, or keep both."};
 const device=readOptionalDevice(body);
 if(!device.ok||!device.device)return {status:400,error:device.error||"Name this device with 1–40 characters before choosing a save."};
 if(!checkSaveRevision(body?.expectedRevision)||body.expectedRevision<1)return {status:400,error:"The cloud revision in this choice is invalid. Reload the cloud save."};
 const problem=validateCloudSave(body.data);
 if(problem)return {status:400,error:problem,blocked:true};
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const before=await client.query("SELECT revision,save_data,updated_at,last_device_label FROM pb_saves WHERE user_id=$1 FOR UPDATE",[userId]);
  if(!before.rowCount||before.rows[0].revision!==body.expectedRevision){await client.query("ROLLBACK");return {status:409,conflict:true,error:STALE};}
  const current=before.rows[0];
  if(choice==="device"){
   const blocked=validateCloudSaveVersionTransition(current.save_data,body.data)||difficultyTransitionProblem(current.save_data,body.data)||progressionTransitionProblem(current.save_data,body.data)||explorationTransitionProblem(current.save_data,body.data);
   if(blocked){await client.query("ROLLBACK");return {status:409,error:blocked,blocked:true};}
   await archive(client,userId,current.revision,current.save_data,"checkpoint",false);
   const saved=await client.query("UPDATE pb_saves SET save_data=$3::jsonb,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$2 RETURNING revision,updated_at",[userId,current.revision,JSON.stringify(body.data)]);
   if(!saved.rowCount){await client.query("ROLLBACK");return {status:409,conflict:true,error:STALE};}
   await client.query("UPDATE pb_saves SET last_device_label=$2 WHERE user_id=$1",[userId,device.device.label]);
   await client.query("DELETE FROM pb_save_history WHERE user_id=$1 AND revision NOT IN (SELECT revision FROM pb_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT 10)",[userId]);
   await recordCloudDevice(client,userId,device.device,saved.rows[0].revision,"synced");
   await client.query("COMMIT");
   return {status:200,choice,archived:"cloud",revision:saved.rows[0].revision,updatedAt:saved.rows[0].updated_at,data:body.data};
  }
  await archive(client,userId,current.revision,body.data,"device",true);
  if(choice==="both")await archive(client,userId,current.revision,current.save_data,"checkpoint",false);
  else await client.query("UPDATE pb_saves SET last_device_label=$2 WHERE user_id=$1",[userId,device.device.label]);
  await client.query("DELETE FROM pb_save_history WHERE user_id=$1 AND revision NOT IN (SELECT revision FROM pb_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT 10)",[userId]);
  await recordCloudDevice(client,userId,device.device,current.revision,choice==="both"?"separate":"synced");
  await client.query("COMMIT");
  return {status:200,choice,archived:choice==="both"?"both":"device",revision:current.revision,updatedAt:current.updated_at,data:current.save_data};
 }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}
 finally{client.release();}
}

export async function noteMatchingDevice(pool,userId,body){
 const device=readOptionalDevice(body);
 if(!device.ok||!device.device)return {status:400,error:device.error||"Name this device with 1–40 characters before saving."};
 if(!checkSaveRevision(body?.revision)||body.revision<1)return {status:400,error:"The cloud revision in this choice is invalid. Reload the cloud save."};
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const current=await client.query("SELECT revision,last_device_label FROM pb_saves WHERE user_id=$1 FOR UPDATE",[userId]);
  if(!current.rowCount||current.rows[0].revision!==body.revision){await client.query("ROLLBACK");return {status:409,conflict:true,error:STALE};}
  if(!current.rows[0].last_device_label)await client.query("UPDATE pb_saves SET last_device_label=$2 WHERE user_id=$1",[userId,device.device.label]);
  await recordCloudDevice(client,userId,device.device,body.revision,"synced");
  const devices=await client.query("SELECT device_id,label,last_revision,last_synced_at,sync_state FROM pb_save_devices WHERE user_id=$1 ORDER BY last_synced_at DESC LIMIT 8",[userId]);
  await client.query("COMMIT");
  return {status:200,revision:body.revision,deviceLabel:current.rows[0].last_device_label||device.device.label,devices:devices.rows};
 }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}
 finally{client.release();}
}
