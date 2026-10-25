import {validateWorldSave,checkSaveRevision} from "./account-core.mjs";

export async function readWorldSave(pool,userId){
 const found=await pool.query("SELECT payload_json,revision,checksum,updated_at FROM pb_world_saves WHERE user_id=$1",[userId]);
 return found.rowCount?{payloadJson:found.rows[0].payload_json,revision:found.rows[0].revision,checksum:found.rows[0].checksum,updatedAt:found.rows[0].updated_at}:{payloadJson:null,revision:0,checksum:null,updatedAt:null};
}

export async function persistWorldSave(pool,userId,revision,payloadJson,checksum){
 if(!checkSaveRevision(revision))return {error:"Invalid World save revision."};
 const problem=validateWorldSave(payloadJson,checksum);
 if(problem)return {error:problem};
 const client=await pool.connect();
 try{
  await client.query("BEGIN");
  const before=await client.query("SELECT revision,payload_json,checksum,updated_at FROM pb_world_saves WHERE user_id=$1 FOR UPDATE",[userId]);
  if(revision===0){
   if(before.rowCount){await client.query("ROLLBACK");return null;}
   const created=await client.query("INSERT INTO pb_world_saves(user_id,payload_json,checksum,revision) VALUES($1,$2,$3,1) ON CONFLICT(user_id) DO NOTHING RETURNING revision,updated_at",[userId,payloadJson,checksum]);
   if(!created.rowCount){await client.query("ROLLBACK");return null;}
   await client.query("COMMIT");
   return {revision:created.rows[0].revision,updated_at:created.rows[0].updated_at,checksum};
  }
  if(!before.rowCount||before.rows[0].revision!==revision){await client.query("ROLLBACK");return null;}
  const saved=await client.query("UPDATE pb_world_saves SET payload_json=$3,checksum=$4,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$2 RETURNING revision,updated_at",[userId,revision,payloadJson,checksum]);
  if(!saved.rowCount){await client.query("ROLLBACK");return null;}
  await client.query("INSERT INTO pb_world_save_history(user_id,revision,payload_json,checksum) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING",[userId,revision,before.rows[0].payload_json,before.rows[0].checksum]);
  await client.query("DELETE FROM pb_world_save_history WHERE user_id=$1 AND revision NOT IN (SELECT revision FROM pb_world_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT 10)",[userId]);
  await client.query("COMMIT");
  return {revision:saved.rows[0].revision,updated_at:saved.rows[0].updated_at,checksum};
 }catch(error){await client.query("ROLLBACK").catch(()=>{});throw error;}
 finally{client.release();}
}

export async function listWorldSaveHistory(pool,userId){
 const found=await pool.query("SELECT revision,saved_at,checksum FROM pb_world_save_history WHERE user_id=$1 ORDER BY revision DESC LIMIT 10",[userId]);
 return found.rows.map(row=>({revision:row.revision,savedAt:row.saved_at,checksum:row.checksum}));
}

export async function readWorldSaveHistory(pool,userId,revision){
 if(!Number.isInteger(revision)||revision<1)return null;
 const found=await pool.query("SELECT payload_json,checksum,saved_at FROM pb_world_save_history WHERE user_id=$1 AND revision=$2",[userId,revision]);
 if(!found.rowCount)return null;
 const row=found.rows[0];
 if(validateWorldSave(row.payload_json,row.checksum))return null;
 return {payloadJson:row.payload_json,checksum:row.checksum,savedAt:row.saved_at};
}
