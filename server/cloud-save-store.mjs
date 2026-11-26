import {explorationTransitionProblem} from './exploration-transition.mjs';
import {progressionTransitionProblem} from './progression-transition.mjs';
import {difficultyTransitionProblem} from './difficulty-transition.mjs';
import {validateCloudSaveVersionTransition,shouldCreateCloudHistoryCheckpoint} from "./account-core.mjs";
import {recordCloudDevice} from "./cloud-save-conflict.mjs";

export async function persistCloudSave(pool,userId,revision,data,{alwaysArchiveHistory=false,device=null}={}){
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  let saved;
  if(revision===0){
   saved=await client.query("INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2::jsonb,1) ON CONFLICT(user_id) DO NOTHING RETURNING revision,updated_at",[userId,JSON.stringify(data)]);
  }else{
   const before=await client.query("SELECT revision,save_data FROM pb_saves WHERE user_id=$1 FOR UPDATE",[userId]);
   if(!before.rowCount||before.rows[0].revision!==revision){await client.query("ROLLBACK");return null;}
   if(!alwaysArchiveHistory){
    const versionProblem=validateCloudSaveVersionTransition(before.rows[0].save_data,data)||difficultyTransitionProblem(before.rows[0].save_data,data)||progressionTransitionProblem(before.rows[0].save_data,data)||explorationTransitionProblem(before.rows[0].save_data,data);
    if(versionProblem){await client.query("ROLLBACK");return {blocked:true,message:versionProblem};}
   }
   saved=await client.query("UPDATE pb_saves SET save_data=$3::jsonb,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$2 RETURNING revision,updated_at",[userId,revision,JSON.stringify(data)]);
   if(saved.rowCount){
    const formatUpgrade=(before.rows[0].save_data.version??0)<(data.version??0);
    const latestHistory=alwaysArchiveHistory||formatUpgrade?null:await client.query("SELECT saved_at FROM pb_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT 1",[userId]);
    if(alwaysArchiveHistory||formatUpgrade||shouldCreateCloudHistoryCheckpoint(latestHistory.rows[0]?.saved_at)){
     await client.query("INSERT INTO pb_save_history(user_id,revision,save_data) VALUES($1,$2,$3::jsonb) ON CONFLICT DO NOTHING",[userId,revision,JSON.stringify(before.rows[0].save_data)]);
     await client.query("DELETE FROM pb_save_history WHERE user_id=$1 AND revision NOT IN (SELECT revision FROM pb_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT 10)",[userId]);
    }
   }
  }
  if(saved.rows[0]&&device){
   await client.query("UPDATE pb_saves SET last_device_label=$2 WHERE user_id=$1",[userId,device.label]);
   await recordCloudDevice(client,userId,device,saved.rows[0].revision,"synced");
  }
  await client.query("COMMIT");return saved.rows[0]||null;
 }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}
 finally{client.release();}
}
