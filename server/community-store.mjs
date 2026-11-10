import {communitySchema} from './community-schema.mjs';
import {COMMUNITY_LIMITS as limits,problem,objectFields,text,code,revision,newCommunityId,profileInput,profileChoices,selectShowcase,profileView,REPORT_REASONS} from './community-model.mjs';

/** All SQL is fixed source text with bound parameters. SQLite shares the existing pool's queue. */
export function communityQuery(pool,client){
 return async(sql,args=[])=>{
  if(!pool.raw)return client.query(sql,args);
  const values=[];
  const source=sql.replace(/ FOR UPDATE\b/g,'').replace(/\$(\d+)/g,(_,n)=>{values.push(args[Number(n)-1]);return '?';});
  const statement=pool.raw.prepare(source);
  if(/^\s*SELECT\b/i.test(source)||/\bRETURNING\b/i.test(source)){
   const rows=statement.all(...values).map(row=>({...row}));return {rows,rowCount:rows.length};
  }
  return {rows:[],rowCount:Number(statement.run(...values).changes)};
 };
}
export async function initializeCommunity(pool){
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  if(pool.raw)pool.raw.exec(communitySchema(true));else {await client.query('SELECT pg_advisory_xact_lock(73107677)');await client.query(communitySchema(false));}
  await client.query('COMMIT');
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
export function createCommunityStore(pool,{now=Date.now,moderators=new Set()}={}){
 if(!pool)throw Error('Community requires persistent account storage.');
 const row=async(q,sql,args=[]) => (await q(sql,args)).rows[0]||null;
 async function tx(work){
  const client=await pool.connect();
  try{
   await client.query('BEGIN');
   const q=communityQuery(pool,client);
   // One small community guard serializes membership mutations across workers.
   // This is intentionally conservative for the first bounded pack implementation.
   await q('SELECT id FROM pb_community_guard WHERE id=1 FOR UPDATE');
   const result=await work(q);
   await client.query('COMMIT');return result;
  }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
 }
 const profile=(q,id)=>row(q,'SELECT * FROM pb_community_profiles WHERE user_id=$1',[id]);
 const member=(q,id)=>row(q,'SELECT * FROM pb_community_members WHERE user_id=$1',[id]);
 const record=(q,id)=>row(q,'SELECT * FROM pb_community_packs WHERE id=$1',[id]);
 async function audit(q,scope,actor,action){
  await q('INSERT INTO pb_community_audit(id,scope,actor_id,action,created_at) VALUES($1,$2,$3,$4,$5)',[newCommunityId(),scope,actor,action,now()]);
  await q('DELETE FROM pb_community_audit WHERE scope=$1 AND id NOT IN (SELECT id FROM pb_community_audit WHERE scope=$1 ORDER BY created_at DESC,id DESC LIMIT 100)',[scope]);
 }
 async function current(q,id){
  const p=await profile(q,id),m=await member(q,id),pack=m?await record(q,m.pack_id):null;
  const cloud=await row(q,'SELECT save_data FROM pb_saves WHERE user_id=$1',[id]);
  let raw=cloud?.save_data; if(typeof raw==='string'){try{raw=JSON.parse(raw);}catch{raw=null;}}
  const choices=profileChoices(raw);
  let packView=null;
  if(pack){
   const members=(await q('SELECT p.code,p.display_name,m.role,m.joined_at FROM pb_community_members m JOIN pb_community_profiles p ON p.user_id=m.user_id WHERE m.pack_id=$1 ORDER BY m.joined_at,p.code',[pack.id])).rows;
   packView={id:pack.id,name:pack.name,description:pack.description,revision:pack.revision,blocked:pack.blocked===1,role:m.role,
    members:members.map(v=>({code:v.code,name:v.display_name,role:v.role,joinedAt:Number(v.joined_at)})),invitations:[]};
   if(['owner','officer'].includes(m.role))packView.invitations=(await q('SELECT i.id,p.code,p.display_name,i.expires_at FROM pb_community_invites i JOIN pb_community_profiles p ON p.user_id=i.target_id WHERE i.pack_id=$1 AND i.expires_at>$2 ORDER BY i.expires_at',[pack.id,now()])).rows.map(v=>({id:v.id,code:v.code,name:v.display_name,expiresAt:Number(v.expires_at)}));
  }
  const invitations=(await q('SELECT i.id,i.expires_at,p.id AS pack_id,p.name FROM pb_community_invites i JOIN pb_community_packs p ON p.id=i.pack_id WHERE i.target_id=$1 AND i.expires_at>$2 AND p.blocked=0 ORDER BY i.expires_at',[id,now()])).rows.map(v=>({id:v.id,expiresAt:Number(v.expires_at),packId:v.pack_id,name:v.name}));
  return {profile:profileView(p,{privateView:true}),pack:packView,invitations,choices,moderator:moderators.has(id),limits};
 }
 async function activeProfile(q,id){const p=await profile(q,id);if(!p)problem(409,'Create a private community profile first.');if(p.blocked)problem(403,'Community actions are restricted for this profile.');return p;}
 async function packAccess(q,id,expected,roles=['owner','officer','member'],{allowBlocked=false}={}){
  const m=await member(q,id);if(!m)problem(403,'You are not a member of this pack.');
  const pack=await record(q,m.pack_id);
  if(!roles.includes(m.role))problem(403,'Your pack role does not permit this action.');
  if(pack.blocked&&!allowBlocked)problem(403,'This pack is restricted. Members may leave; its owner may disband it.');
  if(revision(expected)!==pack.revision)problem(409,'The pack changed. Refresh and review the action again.');
  return {m,pack};
 }
 async function bump(q,id){await q('UPDATE pb_community_packs SET revision=revision+1 WHERE id=$1',[id]);}
 async function cancelIssued(q,id){await q('DELETE FROM pb_community_invites WHERE invited_by=$1',[id]);}
 async function publicProfile(publicCode){
  if(typeof publicCode!=='string'||! /^[a-f0-9]{24}$/.test(publicCode))return null;
  return tx(async q=>{const p=await row(q,'SELECT * FROM pb_community_profiles WHERE code=$1 AND visibility=1 AND blocked=0',[publicCode]);return profileView(p);});
 }
 async function mutate(id,body){
  objectFields(body,['action','revision','name','bio','visibility','allowInvites','showcase','achievements','description','target','role','invitation','confirmation','targetType','reason','details','blocked','report']);
  return tx(async q=>{
   const action=body.action;
   await q('DELETE FROM pb_community_invites WHERE expires_at<=$1',[now()]);
   if(action==='profile-save'){
    const input=profileInput(body),before=await profile(q,id);
    if((before?.revision||0)!==input.revision)problem(409,'Your profile changed. Refresh before saving.');
    if(before?.blocked)problem(403,'This profile is restricted. It cannot be republished.');
    const mine=await current(q,id),selected=selectShowcase(input,mine.choices);
    if(before)await q('UPDATE pb_community_profiles SET display_name=$2,bio=$3,visibility=$4,allow_invites=$5,showcase=$6,achievements=$7,revision=revision+1,updated_at=$8 WHERE user_id=$1',
     [id,input.name,input.bio,input.visibility==='public'?1:0,input.allowInvites?1:0,JSON.stringify(selected.showcase),JSON.stringify(selected.achievements),now()]);
    else await q('INSERT INTO pb_community_profiles(user_id,code,display_name,bio,visibility,allow_invites,showcase,achievements,created_at,updated_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$9)',
     [id,newCommunityId(),input.name,input.bio,input.visibility==='public'?1:0,input.allowInvites?1:0,JSON.stringify(selected.showcase),JSON.stringify(selected.achievements),now()]);
    if(!input.allowInvites)await q('DELETE FROM pb_community_invites WHERE target_id=$1',[id]);
    await audit(q,(await profile(q,id)).code,id,action);
   }else if(action==='profile-hide'){
    objectFields(body,['action']);const p=await profile(q,id);if(!p)problem(404,'No community profile exists.');
    await q('UPDATE pb_community_profiles SET visibility=0,revision=revision+1,updated_at=$2 WHERE user_id=$1',[id,now()]);await audit(q,p.code,id,action);
   }else if(action==='report'){
    objectFields(body,['action','targetType','target','reason','details']);
    if(!['profile','pack'].includes(body.targetType)||!REPORT_REASONS.includes(body.reason))problem(400,'Choose a report type and reason.');
    code(body.target);const details=text(body.details||'',500);
    const target=body.targetType==='profile'?await row(q,'SELECT * FROM pb_community_profiles WHERE code=$1 AND visibility=1 AND blocked=0',[body.target]):await record(q,body.target);
    if(!target||body.targetType==='pack'&&(await member(q,id))?.pack_id!==target.id)problem(404,'This community record is unavailable.');
    const count=await row(q,"SELECT count(*) AS n FROM pb_community_reports WHERE reporter_id=$1 AND status='open'",[id]);if(Number(count.n)>=20)problem(429,'You have reached the open report limit.');
    await q('INSERT INTO pb_community_reports(id,reporter_id,target_type,target_code,reason,details,snapshot_name,snapshot_text,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(reporter_id,target_type,target_code) DO UPDATE SET reason=excluded.reason,details=excluded.details,snapshot_name=excluded.snapshot_name,snapshot_text=excluded.snapshot_text,status=\'open\',created_at=excluded.created_at',[newCommunityId(),id,body.targetType,body.target,body.reason,details,target.display_name||target.name,target.bio??target.description,now()]);
   }else if(action==='moderate'){
    objectFields(body,['action','targetType','target','blocked']);
    if(!moderators.has(id))problem(403,'Moderator access is required.');
    code(body.target);if(typeof body.blocked!=='boolean'||!['profile','pack'].includes(body.targetType))problem(400,'Invalid moderation request.');
    const found=body.targetType==='profile'?await row(q,'SELECT * FROM pb_community_profiles WHERE code=$1',[body.target]):await record(q,body.target);if(!found)problem(404,'Community record not found.');
    if(body.targetType==='profile'){
     await q('UPDATE pb_community_profiles SET blocked=$2,visibility=0,allow_invites=0,revision=revision+1,updated_at=$3 WHERE code=$1',[body.target,body.blocked?1:0,now()]);
     await q('DELETE FROM pb_community_invites WHERE target_id=$1 OR invited_by=$1',[found.user_id]);
    }else await q('UPDATE pb_community_packs SET blocked=$2,revision=revision+1 WHERE id=$1',[body.target,body.blocked?1:0]);
    await audit(q,body.target,id,body.blocked?'moderation-restrict':'moderation-restore');
   }else if(action==='report-close'){
    objectFields(body,['action','report']);if(!moderators.has(id))problem(403,'Moderator access is required.');code(body.report);
    await q("UPDATE pb_community_reports SET status='closed' WHERE id=$1",[body.report]);
   }else{
    // Restricted members must retain the ability to leave or disband their pack.
    if(!['pack-leave','pack-disband','invite-decline'].includes(action))await activeProfile(q,id);
    if(action==='pack-create'){
     objectFields(body,['action','name','description']);if(await member(q,id))problem(409,'Leave your current pack before creating another.');
     const name=text(body.name,32,{min:3,name:true}),description=text(body.description,240),packId=newCommunityId();
     await q('INSERT INTO pb_community_packs(id,name,description,created_at) VALUES($1,$2,$3,$4)',[packId,name,description,now()]);
     await q("INSERT INTO pb_community_members(user_id,pack_id,role,joined_at) VALUES($1,$2,'owner',$3)",[id,packId,now()]);
     await q('DELETE FROM pb_community_invites WHERE target_id=$1',[id]);await audit(q,packId,id,action);
    }else if(action==='invite-accept'||action==='invite-decline'){
     objectFields(body,['action','invitation']);code(body.invitation);
     const invite=await row(q,'SELECT * FROM pb_community_invites WHERE id=$1 AND target_id=$2',[body.invitation,id]);if(!invite)problem(409,'This invitation is no longer available.');
     if(action==='invite-accept'){
      const p=await profile(q,id);if(!p.allow_invites)problem(409,'Pack invitations are disabled.');
      if(await member(q,id))problem(409,'You already belong to a pack.');
      const pack=await record(q,invite.pack_id),issuer=await member(q,invite.invited_by),issuerProfile=await profile(q,invite.invited_by);
      if(pack.blocked||issuerProfile?.blocked||issuer?.pack_id!==pack.id||!['owner','officer'].includes(issuer?.role))problem(409,'This invitation is no longer available.');
      const count=await row(q,'SELECT count(*) AS n FROM pb_community_members WHERE pack_id=$1',[pack.id]);if(Number(count.n)>=limits.members)problem(409,'This pack is full.');
      await q("INSERT INTO pb_community_members(user_id,pack_id,role,joined_at) VALUES($1,$2,'member',$3)",[id,pack.id,now()]);
      await q('DELETE FROM pb_community_invites WHERE target_id=$1',[id]);await audit(q,pack.id,id,action);
     }else await q('DELETE FROM pb_community_invites WHERE id=$1',[invite.id]);
     await bump(q,invite.pack_id);
    }else if(action==='pack-invite'){
     objectFields(body,['action','revision','target']);code(body.target);
     const {pack}=await packAccess(q,id,body.revision,['owner','officer']);
     const target=await row(q,'SELECT * FROM pb_community_profiles WHERE code=$1 AND allow_invites=1 AND blocked=0',[body.target]);
     if(!target||target.user_id===id||await member(q,target.user_id))problem(409,'That player cannot receive a pack invitation.');
     const size=await row(q,'SELECT count(*) AS n FROM pb_community_members WHERE pack_id=$1',[pack.id]);if(Number(size.n)>=limits.members)problem(409,'This pack is full.');
     for(const [sql,args] of [['SELECT count(*) AS n FROM pb_community_invites WHERE pack_id=$1',[pack.id]],['SELECT count(*) AS n FROM pb_community_invites WHERE target_id=$1',[target.user_id]]])if(Number((await row(q,sql,args)).n)>=limits.invitations)problem(429,'The invitation limit has been reached.');
     const existing=await row(q,'SELECT id FROM pb_community_invites WHERE pack_id=$1 AND target_id=$2',[pack.id,target.user_id]);if(existing)problem(409,'An invitation is already pending.');
     await q('INSERT INTO pb_community_invites(id,pack_id,target_id,invited_by,expires_at) VALUES($1,$2,$3,$4,$5)',[newCommunityId(),pack.id,target.user_id,id,now()+limits.inviteDays*86400000]);
     await bump(q,pack.id);await audit(q,pack.id,id,action);
    }else if(action==='pack-revoke'){
     objectFields(body,['action','revision','invitation']);code(body.invitation);const {pack}=await packAccess(q,id,body.revision,['owner','officer']);
     const changed=await q('DELETE FROM pb_community_invites WHERE id=$1 AND pack_id=$2',[body.invitation,pack.id]);if(!changed.rowCount)problem(409,'Invitation no longer available.');await bump(q,pack.id);await audit(q,pack.id,id,action);
    }else if(action==='pack-update'){
     objectFields(body,['action','revision','name','description']);const {pack}=await packAccess(q,id,body.revision,['owner']);
     await q('UPDATE pb_community_packs SET name=$2,description=$3,revision=revision+1 WHERE id=$1',[pack.id,text(body.name,32,{min:3,name:true}),text(body.description,240)]);await audit(q,pack.id,id,action);
    }else if(['pack-role','pack-kick','pack-transfer'].includes(action)){
     objectFields(body,action==='pack-role'?['action','revision','target','role']:['action','revision','target']);code(body.target);
     const {pack}=await packAccess(q,id,body.revision,['owner']);
     const target=await row(q,'SELECT m.user_id,m.role FROM pb_community_members m JOIN pb_community_profiles p ON p.user_id=m.user_id WHERE p.code=$1 AND m.pack_id=$2',[body.target,pack.id]);
     if(!target||target.user_id===id)problem(409,'Select another current pack member.');
     if(action==='pack-kick'){await q('DELETE FROM pb_community_members WHERE user_id=$1',[target.user_id]);await cancelIssued(q,target.user_id);}
     else if(action==='pack-transfer'){
      if((await profile(q,target.user_id))?.blocked)problem(409,'This member cannot take ownership.');
      await q("UPDATE pb_community_members SET role='officer' WHERE user_id=$1",[id]);
      await q("UPDATE pb_community_members SET role='owner' WHERE user_id=$1",[target.user_id]);
     }else{
      if(!['member','officer'].includes(body.role))problem(400,'Choose member or officer.');
      await q('UPDATE pb_community_members SET role=$2 WHERE user_id=$1',[target.user_id,body.role]);
      if(body.role==='member')await cancelIssued(q,target.user_id);
     }
     await bump(q,pack.id);await audit(q,pack.id,id,action);
    }else if(action==='pack-leave'||action==='pack-disband'){
     objectFields(body,action==='pack-disband'?['action','revision','confirmation']:['action','revision']);
     const {pack,m}=await packAccess(q,id,body.revision,action==='pack-disband'?['owner']:['owner','officer','member'],{allowBlocked:true});
     if(action==='pack-disband'){
      if(body.confirmation!==pack.name)problem(400,'Type the current pack name to confirm disbanding.');
      await q('DELETE FROM pb_community_packs WHERE id=$1',[pack.id]);
     }else{
      if(m.role==='owner')problem(409,'Transfer ownership or explicitly disband the pack before leaving.');
      await q('DELETE FROM pb_community_members WHERE user_id=$1',[id]);await cancelIssued(q,id);await bump(q,pack.id);
     }
     await audit(q,pack.id,id,action);
    }else problem(400,'Unsupported community action.');
   }
   return current(q,id);
  });
 }
 async function reports(id){
  if(!moderators.has(id))problem(403,'Moderator access is required.');
  return tx(async q=>({reports:(await q("SELECT id,target_type,target_code,reason,details,snapshot_name,snapshot_text,created_at FROM pb_community_reports WHERE status='open' ORDER BY created_at,id LIMIT 100")).rows.map(r=>({id:r.id,targetType:r.target_type,target:r.target_code,reason:r.reason,details:r.details,name:r.snapshot_name,context:r.snapshot_text,createdAt:Number(r.created_at)}))}));
 }
 return {mine:id=>tx(q=>current(q,id)),publicProfile,mutate,reports};
/** Durable community records. Never reads or writes local/browser saves. */
export const COMMUNITY_SQL = Object.freeze({
 schema: `CREATE TABLE IF NOT EXISTS pb_community_gate (id INTEGER PRIMARY KEY, revision INTEGER NOT NULL);
INSERT INTO pb_community_gate(id,revision) VALUES(1,0) ON CONFLICT(id) DO NOTHING;
CREATE TABLE IF NOT EXISTS pb_community_records (
 kind TEXT NOT NULL, id TEXT NOT NULL, owner_id TEXT NOT NULL, group_id TEXT NOT NULL,
 data TEXT NOT NULL, updated_at BIGINT NOT NULL, PRIMARY KEY(kind,id)
);
CREATE INDEX IF NOT EXISTS pb_community_owner ON pb_community_records(kind,owner_id,updated_at);
CREATE INDEX IF NOT EXISTS pb_community_group ON pb_community_records(kind,group_id,updated_at);
CREATE INDEX IF NOT EXISTS pb_community_recent ON pb_community_records(kind,updated_at);`,
 lock:'SELECT revision FROM pb_community_gate WHERE id=1 FOR UPDATE',
 get:'SELECT data FROM pb_community_records WHERE kind=$1 AND id=$2',
 put:'INSERT INTO pb_community_records(kind,id,owner_id,group_id,data,updated_at) VALUES($1,$2,$3,$4,$5,$6) ON CONFLICT(kind,id) DO UPDATE SET owner_id=excluded.owner_id,group_id=excluded.group_id,data=excluded.data,updated_at=excluded.updated_at',
 remove:'DELETE FROM pb_community_records WHERE kind=$1 AND id=$2',
 owner:'SELECT data FROM pb_community_records WHERE kind=$1 AND owner_id=$2 ORDER BY updated_at DESC,id LIMIT $3',
 group:'SELECT data FROM pb_community_records WHERE kind=$1 AND group_id=$2 ORDER BY updated_at DESC,id LIMIT $3',
 recent:'SELECT data FROM pb_community_records WHERE kind=$1 ORDER BY updated_at DESC,id LIMIT $2',
 prune:'DELETE FROM pb_community_records WHERE kind=$1 AND updated_at<$2',
 save:'SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1'
});
const parsed = result => result.rows.map(r=>JSON.parse(r.data));
export async function initializeCommunity(pool){ await pool.query(COMMUNITY_SQL.schema); }
export class CommunityStore {
 constructor(pool){this.pool=pool;}
 async transaction(work){
  const client=await this.pool.connect();
  try {
   await client.query('BEGIN');
   // One short community-only critical section; account/save transactions do not use it.
   await client.query(COMMUNITY_SQL.lock);
   const limit=n=>Math.max(1,Math.min(500,Number.isSafeInteger(n)?n:50));
   const tx={
    get:async(kind,id)=>(parsed(await client.query(COMMUNITY_SQL.get,[kind,id]))[0]||null),
    put:async(kind,id,value,owner='',group='',now=Date.now())=>{await client.query(COMMUNITY_SQL.put,[kind,id,owner,group,JSON.stringify(value),now]);return value;},
    remove:(kind,id)=>client.query(COMMUNITY_SQL.remove,[kind,id]),
    list:async(kind,{owner,group,limit:n=50}={})=>parsed(await client.query(owner!==undefined?COMMUNITY_SQL.owner:group!==undefined?COMMUNITY_SQL.group:COMMUNITY_SQL.recent,owner!==undefined?[kind,owner,limit(n)]:group!==undefined?[kind,group,limit(n)]:[kind,limit(n)])),
    prune:(kind,before)=>client.query(COMMUNITY_SQL.prune,[kind,before]),
    saved:async user=>(await client.query(COMMUNITY_SQL.save,[user])).rows[0]?.save_data||null
   };
   const result=await work(tx);
   await client.query('COMMIT');return result;
  } catch(error){try{await client.query('ROLLBACK');}catch{}throw error;}
  finally {client.release();}
 }
}
/** Extend the strict SQLite adapter only for these exact queries. */
export function sqliteCommunityQuery(db,sql,args){
 if(sql===COMMUNITY_SQL.schema){db.exec(sql);return {rows:[],rowCount:0};}
 if(sql===COMMUNITY_SQL.lock)return {rows:[db.prepare('SELECT revision FROM pb_community_gate WHERE id=1').get()],rowCount:1};
 if(!Object.values(COMMUNITY_SQL).includes(sql)||sql===COMMUNITY_SQL.save)return null;
 const statement=db.prepare(sql.replace(/\$\d+/g,'?'));
 if(sql.startsWith('SELECT')){const rows=statement.all(...args).map(r=>({...r}));return {rows,rowCount:rows.length};}
 return {rows:[],rowCount:Number(statement.run(...args).changes)};
}
