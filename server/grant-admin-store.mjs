import fs from 'node:fs';
import {trimCloudHistory} from './cloud-history.mjs';

export const GRANT_SQL=Object.freeze({
 schema:fs.readFileSync(new URL('./migrations/admin-grants.sql',import.meta.url),'utf8'),
 definitionByRequest:'SELECT id,kind,target_user_id,cutoff,payload,reason,actor_id,request_id,created_at FROM pb_grant_definitions WHERE request_id=$1',
 definitionById:'SELECT id,kind,target_user_id,cutoff,payload,reason,actor_id,request_id,created_at FROM pb_grant_definitions WHERE id=$1',
 userAccount:'SELECT id,username,username_lower,created_at FROM pb_users WHERE id=$1 LIMIT 2',
 userName:'SELECT id,username,username_lower,created_at FROM pb_users WHERE username_lower=$1 LIMIT 2',
 usernameSeal:'SELECT username_lower,user_id FROM pb_grant_admin_usernames WHERE username_lower=$1',
 insertUsernameSeal:'INSERT INTO pb_grant_admin_usernames(username_lower,user_id,sealed_at) VALUES($1,$2,$3) ON CONFLICT(username_lower) DO NOTHING',
 insertDefinition:'INSERT INTO pb_grant_definitions(id,kind,target_user_id,cutoff,payload,reason,actor_id,request_id,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',
 insertReceipt:'INSERT INTO pb_grant_receipts(id,grant_id,user_id,status,claim_request_id,claimed_revision,created_at,claimed_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8) ON CONFLICT(grant_id, user_id) DO NOTHING',
 receiptsForGrant:'SELECT id,grant_id,user_id,status,claim_request_id,claimed_revision,created_at,claimed_at FROM pb_grant_receipts WHERE grant_id=$1 ORDER BY created_at,id',
 pendingForUser:'SELECT r.id,r.grant_id,r.user_id,r.status,r.created_at,d.reason,d.payload,d.kind,d.created_at AS granted_at FROM pb_grant_receipts r JOIN pb_grant_definitions d ON d.id=r.grant_id WHERE r.user_id=$1 AND r.status=$2 ORDER BY r.created_at,r.id',
 lockReceipt:'SELECT id,grant_id,user_id,status,claim_request_id FROM pb_grant_receipts WHERE user_id=$1 AND id=$2 FOR UPDATE',
 markReceipt:'UPDATE pb_grant_receipts SET status=$1,claim_request_id=$2,claimed_revision=$3,claimed_at=$4 WHERE id=$5 AND user_id=$6 AND status=$7',
 insertPreview:'INSERT INTO pb_grant_previews(id,actor_id,payload,created_at,consumed_at) VALUES($1,$2,$3,$4,$5)',
 lockPreview:'SELECT id,actor_id,payload,created_at,consumed_at FROM pb_grant_previews WHERE id=$1 FOR UPDATE',
 consumePreview:'UPDATE pb_grant_previews SET consumed_at=$1 WHERE id=$2 AND consumed_at IS NULL',
 insertAudit:'INSERT INTO pb_grant_audit(id,at,actor_id,action,request_id,data) VALUES($1,$2,$3,$4,$5,$6)',
 auditPage:'SELECT id,at,actor_id,action,request_id,data FROM pb_grant_audit WHERE at<$1 OR (at=$1 AND id<$2) ORDER BY at DESC,id DESC LIMIT $3',
 auditFirst:'SELECT id,at,actor_id,action,request_id,data FROM pb_grant_audit ORDER BY at DESC,id DESC LIMIT $1',
 grantPage:'SELECT id,kind,target_user_id,cutoff,payload,reason,actor_id,request_id,created_at FROM pb_grant_definitions WHERE created_at<$1 OR (created_at=$1 AND id<$2) ORDER BY created_at DESC,id DESC LIMIT $3',
 grantFirst:'SELECT id,kind,target_user_id,cutoff,payload,reason,actor_id,request_id,created_at FROM pb_grant_definitions ORDER BY created_at DESC,id DESC LIMIT $1',
 operatorReceipts:'SELECT COUNT(*) AS total FROM pb_grant_receipts r JOIN pb_grant_definitions d ON d.id=r.grant_id WHERE d.actor_id=$1 AND d.created_at>=$2',
 users:'SELECT id,username,created_at FROM pb_users ORDER BY created_at,id',
 userById:'SELECT id,username,created_at FROM pb_users WHERE id=$1 LIMIT 2',
 campaigns:'SELECT id,kind,target_user_id,cutoff,payload,reason,actor_id,request_id,created_at FROM pb_grant_definitions WHERE kind=$1 ORDER BY created_at,id',
 claimByRequest:'SELECT request_id,user_id,grant_ids,revision,created_at FROM pb_grant_claims WHERE request_id=$1',
 insertClaim:'INSERT INTO pb_grant_claims(request_id,user_id,grant_ids,revision,created_at) VALUES($1,$2,$3,$4,$5)',
 receiptCounts:'SELECT status,COUNT(*) AS total FROM pb_grant_receipts WHERE grant_id=$1 GROUP BY status'
});

const rowsOf=result=>result?.rows||[];
export async function initializeGrantAdministration(pool){
 await pool.query(GRANT_SQL.schema);
}

export class GrantAdminStore{
 constructor(pool){this.pool=pool;}
 async transaction(work){
  const client=await this.pool.connect();
  try{
   await client.query('BEGIN');
   const tx={
    query:(sql,args)=>client.query(sql,args),
    definitionByRequest:async id=>rowsOf(await client.query(GRANT_SQL.definitionByRequest,[id]))[0]||null,
    definitionById:async id=>rowsOf(await client.query(GRANT_SQL.definitionById,[id]))[0]||null,
    insertDefinition:(...args)=>client.query(GRANT_SQL.insertDefinition,args),
    insertReceipt:(...args)=>client.query(GRANT_SQL.insertReceipt,args),
    receiptsForGrant:async id=>rowsOf(await client.query(GRANT_SQL.receiptsForGrant,[id])),
    pendingForUser:async(userId,status)=>rowsOf(await client.query(GRANT_SQL.pendingForUser,[userId,status])),
    lockReceipt:async(userId,id)=>rowsOf(await client.query(GRANT_SQL.lockReceipt,[userId,id]))[0]||null,
    markReceipt:(...args)=>client.query(GRANT_SQL.markReceipt,args),
    insertPreview:(...args)=>client.query(GRANT_SQL.insertPreview,args),
    lockPreview:async id=>rowsOf(await client.query(GRANT_SQL.lockPreview,[id]))[0]||null,
    consumePreview:(...args)=>client.query(GRANT_SQL.consumePreview,args),
    insertAudit:(...args)=>client.query(GRANT_SQL.insertAudit,args),
    auditPage:async(at,id,limit)=>rowsOf(await client.query(at?GRANT_SQL.auditPage:GRANT_SQL.auditFirst,at?[at,id,limit]:[limit])),
    grantPage:async(at,id,limit)=>rowsOf(await client.query(at?GRANT_SQL.grantPage:GRANT_SQL.grantFirst,at?[at,id,limit]:[limit])),
    operatorReceipts:async(actorId,since)=>Number(rowsOf(await client.query(GRANT_SQL.operatorReceipts,[actorId,since]))[0]?.total||0),
    users:async()=>rowsOf(await client.query(GRANT_SQL.users)),
    userById:async id=>rowsOf(await client.query(GRANT_SQL.userById,[id]))[0]||null,
    campaigns:async()=>rowsOf(await client.query(GRANT_SQL.campaigns,['campaign'])),
    claimByRequest:async id=>rowsOf(await client.query(GRANT_SQL.claimByRequest,[id]))[0]||null,
    insertClaim:(...args)=>client.query(GRANT_SQL.insertClaim,args),
    receiptCounts:async id=>rowsOf(await client.query(GRANT_SQL.receiptCounts,[id])),
    lockSave:async userId=>rowsOf(await client.query('SELECT revision,save_data FROM pb_saves WHERE user_id=$1 FOR UPDATE',[userId]))[0]||null,
    writeSave:async(userId,revision,data)=>{
     const saved=await client.query('UPDATE pb_saves SET save_data=$3::jsonb,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$2 RETURNING revision,updated_at',[userId,revision,JSON.stringify(data)]);
     return saved.rows?.[0]||null;
    },
    archiveSave:async(userId,revision,data)=>{
     await client.query('INSERT INTO pb_save_history(user_id,revision,save_data) VALUES($1,$2,$3::jsonb) ON CONFLICT DO NOTHING',[userId,revision,JSON.stringify(data)]);
     await trimCloudHistory(client,userId);
    }
   };
   const result=await work(tx);
   await client.query('COMMIT');
   return result;
  }catch(error){
   try{await client.query('ROLLBACK');}catch{}
   throw error;
  }finally{client.release();}
 }
}

/** The compatibility layer accepts only this module's exact SQL vocabulary. */
export function sqliteGrantAdminQuery(db,sql,args){
 if(sql===GRANT_SQL.schema){db.exec(sql);return {rows:[],rowCount:0};}
 if(!Object.values(GRANT_SQL).includes(sql))return null;
 const statement=db.prepare(sql.replace(' FOR UPDATE','').replace(/\$\d+/g,'?'));
 if(/^\s*SELECT\b/i.test(sql)){
  const rows=statement.all(...(args||[])).map(row=>({...row}));
  return {rows,rowCount:rows.length};
 }
 return {rows:[],rowCount:Number(statement.run(...(args||[])).changes)};
}
