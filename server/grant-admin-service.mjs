import {randomUUID} from 'node:crypto';
import {EQUIPMENT} from '../web/src/equipmentCatalog.js';
import {checkSaveRevision} from './account-core.mjs';
import {resolveGrantAdministrators} from './grant-admin-permissions.mjs';
import {applyGrantToSave} from './grant-apply.mjs';
import {GRANT_SQL} from './grant-admin-store.mjs';
import {
 CURRENCY_LABELS,checkedGrant,checkedGrantIds,checkedTarget,checkedUuid,grantCaps,grantJson,grantProblem
} from './grant-admin-rules.mjs';

const PREVIEW_MS=20*60*1000;
const PAGE=20;
const when=value=>{
 if(value instanceof Date)return value.getTime();
 const parsed=typeof value==='number'?value:Date.parse(value);
 return Number.isFinite(parsed)?parsed:NaN;
};
const stamp=value=>{const time=when(value);return Number.isFinite(time)?new Date(time).toISOString():null;};
const dayStart=now=>{const date=new Date(now);return new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate())).toISOString();};
const parse=payload=>{try{return JSON.parse(payload);}catch{return null;}};

function pageCursor(value){
 if(value===undefined||value===null||value==='')return null;
 if(typeof value!=='string'||!value.includes(' '))grantProblem(400,'Choose a valid page.');
 const at=value.slice(0,value.lastIndexOf(' ')),id=value.slice(value.lastIndexOf(' ')+1);
 if(!Number.isFinite(Date.parse(at)))grantProblem(400,'Choose a valid page.');
 checkedUuid(id,'page');
 return {at,id};
}

export class GrantAdminService{
 constructor(store,{pool=store.pool,ids='',usernames='',clock=Date.now,caps=grantCaps,usernameAccountCreatedBefore=Date.now()}={}){
  this.store=store;this.pool=pool;this.ids=ids;this.usernames=usernames;this.clock=clock;this.caps=caps;
  this.usernameAccountCreatedBefore=usernameAccountCreatedBefore;
 }
 async administrators(){return resolveGrantAdministrators(this.pool,{ids:this.ids,usernames:this.usernames,usernameAccountCreatedBefore:this.usernameAccountCreatedBefore});}
 async status(actor){
  if(!actor?.id)return {enabled:true,authorized:false,accountId:null};
  const admins=await this.administrators();
  return {enabled:true,authorized:admins.includes(actor.id),accountId:actor.id};
 }
 async requireAdmin(actor){
  if(!actor?.id)grantProblem(401,'Sign in before using gift controls.');
  if(!(await this.administrators()).includes(actor.id))grantProblem(403,'This account cannot give gifts.');
  return actor;
 }
 catalogue(){
  const caps=this.caps();
  return {
   currencies:CURRENCY_LABELS.map(([id,label])=>({id,label,cap:caps[id]})),
   gear:EQUIPMENT.map(item=>({id:item.id,name:item.name,slot:item.slot,rarity:item.rarity})).sort((a,b)=>a.name.localeCompare(b.name)||a.id.localeCompare(b.id)),
   gearCap:caps.gear,levelCap:caps.level,dailyCap:caps.daily
  };
 }
 async account(id,query=null){
  const run=query||((sql,args)=>this.pool.query(sql,args));
  const found=await run(GRANT_SQL.userAccount,[id]);
  return found.rows.length===1?found.rows[0]:null;
 }
 async accountByName(username,query=null){
  const run=query||((sql,args)=>this.pool.query(sql,args));
  const found=await run(GRANT_SQL.userName,[username]);
  return found.rows.length===1&&found.rows[0].username_lower===username?found.rows[0]:null;
 }
 async resolvedTarget(target,query=null){
  if(target.type!=='player')return target;
  const user=target.userId?await this.account(target.userId,query):await this.accountByName(target.username,query);
  if(!user)grantProblem(404,'That player account was not found.');
  return {type:'player',userId:user.id,username:user.username};
 }
 async audience(target,query=null){
  const run=query||((sql,args)=>this.pool.query(sql,args));
  const users=(await run(GRANT_SQL.users)).rows;
  if(target.type==='player')return users.filter(user=>user.id===target.userId);
  if(target.type==='all')return users;
  const cutoff=Date.parse(target.cutoff);
  return users.filter(user=>when(user.created_at)<cutoff);
 }
 normalize(body){
  const gift=checkedGrant(body,this.caps());
  const target=checkedTarget(body);
  const storedTarget=target.type==='player'?{type:'player',...(target.userId?{userId:target.userId}:{username:target.username})}:target;
  return {...gift,target:storedTarget};
 }
 async preview(actor,body){
  await this.requireAdmin(actor);
  const draft=this.normalize(body);
  const resolved=await this.resolvedTarget(draft.target);
  const grant={reason:draft.reason,currencies:draft.currencies,gear:draft.gear,level:draft.level,target:resolved.type==='player'?{type:'player',userId:resolved.userId}:resolved};
  const now=this.clock();
  const people=await this.audience(grant.target);
  const previewId=randomUUID();
  await this.store.transaction(async tx=>tx.insertPreview(previewId,actor.id,grantJson(grant),new Date(now).toISOString(),null));
  return {previewId,expiresAt:new Date(now+PREVIEW_MS).toISOString(),grant,summary:{players:people.length,laterSignups:grant.target.type==='campaign',cutoff:grant.target.cutoff||null,username:resolved.username||null}};
 }
 async commit(actor,body,kinds){
  await this.requireAdmin(actor);
  const requestId=checkedUuid(body?.requestId,'request');
  const previewId=checkedUuid(body?.previewId,'preview');
  if(!body?.grant||typeof body.grant!=='object'||Array.isArray(body.grant))grantProblem(400,'Preview this gift before confirming it.');
  const grant=this.normalize(body.grant);
  if(!kinds.includes(grant.target.type))grantProblem(400,'Use the matching gift action for this target.');
  const canonical={reason:grant.reason,currencies:grant.currencies,gear:grant.gear,level:grant.level,target:grant.target.type==='player'?{type:'player',userId:grant.target.userId}:grant.target};
  if(canonical.target.type==='player'&&!canonical.target.userId)grantProblem(409,'Preview this gift before confirming it.');
  const now=this.clock();
  return this.store.transaction(async tx=>{
   const existing=await tx.definitionByRequest(requestId);
   if(existing){
    if(existing.actor_id!==actor.id||existing.payload!==grantJson(canonical))grantProblem(409,'That gift request was already used for a different gift.');
    return {replayed:true,grant:await this.publicGrant(tx,existing)};
   }
   const preview=await tx.lockPreview(previewId);
   if(!preview||preview.actor_id!==actor.id||preview.payload!==grantJson(canonical))grantProblem(409,'Preview this gift before confirming it.');
   if(preview.consumed_at||when(preview.created_at)+PREVIEW_MS<now)grantProblem(409,'Preview this gift again before confirming it.');
   const resolved=await this.resolvedTarget(canonical.target,tx.query);
   if(grantJson({...canonical,target:canonical.target.type==='player'?{type:'player',userId:resolved.userId}:canonical.target})!==grantJson(canonical))grantProblem(409,'That player changed. Preview the gift again.');
   const people=await this.audience(canonical.target,tx.query);
   const used=await tx.operatorReceipts(actor.id,dayStart(now));
   if(used+people.length>this.caps().daily)grantProblem(409,'This gift is above the daily operator cap. Nothing was granted.');
   const id=randomUUID(),createdAt=new Date(now).toISOString();
   await tx.insertDefinition(id,canonical.target.type,canonical.target.userId||null,canonical.target.cutoff||null,grantJson(canonical),canonical.reason,actor.id,requestId,createdAt);
   for(const user of people)await tx.insertReceipt(randomUUID(),id,user.id,'pending',null,null,createdAt,null);
   const consumed=await tx.consumePreview(createdAt,previewId);
   if((consumed.rowCount||0)!==1)grantProblem(409,'Preview this gift again before confirming it.');
   await tx.insertAudit(randomUUID(),createdAt,actor.id,canonical.target.type==='player'?'grant':canonical.target.type==='campaign'?'campaign':'grant-all',requestId,JSON.stringify({grantId:id,players:people.length,reason:canonical.reason}));
   return {replayed:false,grant:await this.publicGrant(tx,await tx.definitionByRequest(requestId))};
  });
 }
 async publicGrant(tx,row){
  const payload=parse(row.payload)||{};
  const counts=await tx.receiptCounts(row.id);
  const tally=Object.fromEntries(counts.map(item=>[item.status,Number(item.total)]));
  return {
   id:row.id,kind:row.kind,reason:row.reason,createdAt:stamp(row.created_at),actorId:row.actor_id,requestId:row.request_id,
   target:payload.target||{type:row.kind},currencies:payload.currencies||{},gear:payload.gear||[],level:payload.level||1,
   recipients:(tally.pending||0)+(tally.claimed||0)+(tally.rejected||0),pending:tally.pending||0,claimed:tally.claimed||0,rejected:tally.rejected||0
  };
 }
 async list(actor,cursor){
  await this.requireAdmin(actor);
  const page=pageCursor(cursor);
  return this.store.transaction(async tx=>{
   const rows=await tx.grantPage(page?.at||'',page?.id||'',PAGE+1);
   const slice=rows.slice(0,PAGE),last=slice.at(-1);
   return {grants:await Promise.all(slice.map(row=>this.publicGrant(tx,row))),nextBefore:rows.length>PAGE&&last?stamp(last.created_at)+' '+last.id:null};
  });
 }
 async audit(actor,cursor){
  await this.requireAdmin(actor);
  const page=pageCursor(cursor);
  return this.store.transaction(async tx=>{
   const rows=await tx.auditPage(page?.at||'',page?.id||'',PAGE+1);
   const slice=rows.slice(0,PAGE),last=slice.at(-1);
   return {entries:slice.map(row=>({id:row.id,at:stamp(row.at),actorId:row.actor_id,action:row.action,requestId:row.request_id,data:parse(row.data)})),nextBefore:rows.length>PAGE&&last?stamp(last.at)+' '+last.id:null};
  });
 }
 async enrol(actor){
  const user=await this.account(actor.id);
  const created=when(user?.created_at);
  if(!Number.isFinite(created))return;
  const now=new Date(this.clock()).toISOString();
  await this.store.transaction(async tx=>{
   for(const campaign of await tx.campaigns()){
    if(created<Date.parse(campaign.cutoff))await tx.insertReceipt(randomUUID(),campaign.id,actor.id,'pending',null,null,now,null);
   }
  });
 }
 async pending(actor){
  if(!actor?.id)grantProblem(401,'Sign in before viewing gifts.');
  await this.enrol(actor);
  const rows=await this.store.transaction(tx=>tx.pendingForUser(actor.id,'pending'));
  return {enabled:true,pending:rows.map(row=>{
   const payload=parse(row.payload)||{};
   return {id:row.id,grantId:row.grant_id,reason:row.reason,kind:row.kind,grantedAt:stamp(row.granted_at),currencies:payload.currencies||{},gear:payload.gear||[],level:payload.level||1};
  })};
 }
 async claim(actor,body){
  if(!actor?.id)grantProblem(401,'Sign in before claiming a gift.');
  const ids=checkedGrantIds(body?.grantIds);
  const requestId=checkedUuid(body?.requestId,'request');
  if(!checkSaveRevision(body?.revision))grantProblem(400,'The cloud save revision is required.');
  const requested=body.revision,now=this.clock();
  return this.store.transaction(async tx=>{
   const prior=await tx.claimByRequest(requestId);
   if(prior){
    if(prior.user_id!==actor.id||prior.grant_ids!==JSON.stringify(ids))grantProblem(409,'That claim request was already used.');
    const current=await tx.lockSave(actor.id);
    return {replayed:true,revision:current?.revision??prior.revision,updatedAt:stamp(current?.updated_at)||stamp(prior.created_at),save:current?.save_data??null,claimedIds:ids};
   }
   const receipts=[];
   for(const id of ids){
    const receipt=await tx.lockReceipt(actor.id,id);
    if(!receipt)grantProblem(404,'That gift is no longer pending.');
    if(receipt.status==='pending')receipts.push(receipt);
    else if(receipt.status!=='claimed')grantProblem(404,'That gift is no longer pending.');
   }
   if(!receipts.length){
    const current=await tx.lockSave(actor.id);
    return {replayed:true,revision:current?.revision??prior?.revision??requested,updatedAt:stamp(current?.updated_at)||new Date(now).toISOString(),save:current?.save_data??null,claimedIds:ids};
   }
   const saveRow=await tx.lockSave(actor.id);
   if(!saveRow)grantProblem(409,'Upload a cloud save before claiming this gift. It stays pending.',{needsSave:true,pending:true});
   if(saveRow.revision!==requested)grantProblem(409,'The cloud save changed. Refresh and claim again. The gift stays pending.',{stale:true,pending:true,revision:saveRow.revision});
   let next=saveRow.save_data;
   for(const receipt of receipts){
    const definition=await tx.definitionById(receipt.grant_id);
    if(!definition)grantProblem(409,'That gift could not be read. It stays pending.',{pending:true});
    const applied=applyGrantToSave(next,parse(definition.payload),now);
    if(!applied.ok)grantProblem(409,applied.message,{pending:true,...(applied.slotsNeeded?{slotsNeeded:applied.slotsNeeded,capacity:applied.capacity}:{})});
    next=applied.save;
   }
   const saved=await tx.writeSave(actor.id,requested,next);
   if(!saved)grantProblem(409,'The cloud save changed. Refresh and claim again. The gift stays pending.',{stale:true,pending:true});
   await tx.archiveSave(actor.id,requested,saveRow.save_data);
   const claimedAt=new Date(now).toISOString();
   for(const receipt of receipts){
    const marked=await tx.markReceipt('claimed',requestId,saved.revision,claimedAt,receipt.id,actor.id,'pending');
    if((marked.rowCount||0)!==1)grantProblem(409,'That gift is no longer pending.');
   }
   await tx.insertClaim(requestId,actor.id,JSON.stringify(ids),saved.revision,claimedAt);
   await tx.insertAudit(randomUUID(),claimedAt,actor.id,'claim',requestId,JSON.stringify({grantIds:ids,revision:saved.revision}));
   return {replayed:false,revision:saved.revision,updatedAt:stamp(saved.updated_at)||claimedAt,save:next,claimedIds:ids};
  });
 }
}
