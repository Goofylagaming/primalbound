import {configuredSeason,seasonLifecycle} from './season-lifecycle.mjs';
import {discoverySlot} from '../web/src/explorationCatalog.js';

export const EVENT_ADMIN_LEAD_MS=5*60*1000;
export const EVENT_ADMIN_REASON_MAX=240;
export const EVENT_ADMIN_ACTIONS=Object.freeze(['saveDraft','discardDraft','publishDraft','cancelSchedule','rollback','pauseEnrollment','resumeEnrollment']);
export const eventProblem=(status,message)=>{throw Object.assign(Error(message),{status});};
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const keys=(object,fields)=>object&&typeof object==='object'&&!Array.isArray(object)&&Object.keys(object).sort().join()===fields.slice().sort().join();
const integer=(n,min=0,max=1000000000)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const timestamp=n=>Number.isSafeInteger(n)&&n>=0&&n<=8000000000000000;
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export function checkedNow(now){if(!timestamp(now)||discoverySlot(now)<0)eventProblem(503,'The event clock is unavailable. Earned progress is unchanged.');return now;}
export function checkedSeason(value,{stored=false}={}){
 if(value===null)return null;
 try{
  const input=stored?{...value,startsAt:new Date(value.startsAt).toISOString(),endsAt:new Date(value.endsAt).toISOString()}:value;
  const result=configuredSeason({config:JSON.stringify(input)});
  if(!result||stored&&!same(result,value))throw Error();
  return {...result};
 }catch{eventProblem(stored?503:400,stored?'The durable event configuration is invalid. No calendar was issued.':'Use the supported Season Zero identity, canonical UTC dates, and its fixed 28-day duration.');}
}
const actorValid=actor=>keys(actor,['id','username'])&&typeof actor.id==='string'&&actor.id.length>0&&actor.id.length<=100&&typeof actor.username==='string'&&actor.username.length>0&&actor.username.length<=24;
export function checkedControl(raw){
 const bad=()=>eventProblem(503,'The durable event configuration is invalid. No calendar was issued.');
 if(!keys(raw,['version','managed','revision','createdAt','bootstrapSeason','published','draft','enrollmentPaused','lockedAt','closedAt'])||raw.version!==1||typeof raw.managed!=='boolean'||!integer(raw.revision)||!timestamp(raw.createdAt)||typeof raw.enrollmentPaused!=='boolean')bad();
 checkedSeason(raw.bootstrapSeason,{stored:true});checkedSeason(raw.published,{stored:true});
 if(raw.draft!==null){
  if(!keys(raw.draft,['season','reason','updatedAt','updatedBy'])||!timestamp(raw.draft.updatedAt)||!actorValid(raw.draft.updatedBy))bad();
  checkedSeason(raw.draft.season,{stored:true});if(!raw.draft.season)bad();
  try{checkedReason(raw.draft.reason);}catch{bad();}
 }
 if(raw.lockedAt!==null&&(!raw.published||raw.lockedAt!==raw.published.startsAt)||raw.closedAt!==null&&(!raw.published||raw.closedAt!==raw.published.endsAt||raw.lockedAt!==raw.published.startsAt)||!raw.published&&raw.enrollmentPaused)bad();
 if(!raw.managed&&(raw.revision!==0||raw.bootstrapSeason!==null||raw.published!==null||raw.draft!==null||raw.enrollmentPaused||raw.lockedAt!==null||raw.closedAt!==null))bad();
 return structuredClone(raw);
}
export function checkedReason(value){
 if(typeof value!=='string')eventProblem(400,'Give a reason of 5–240 characters for the audit history.');
 const reason=value.trim();
 if(reason.length<5||reason.length>EVENT_ADMIN_REASON_MAX||/[\u0000-\u001f\u007f]/.test(reason))eventProblem(400,'Give a reason of 5–240 characters without control characters.');
 return reason;
}
export function checkedEnvelope(body,{mutation=false}={}){
 if(!keys(body,mutation?['requestId','expectedRevision','action','reason','payload']:['expectedRevision','action','reason','payload'])||!integer(body.expectedRevision)||!EVENT_ADMIN_ACTIONS.includes(body.action))eventProblem(400,'Use a valid reviewed event action and expected revision.');
 if(mutation&&(typeof body.requestId!=='string'||!UUID.test(body.requestId)))eventProblem(400,'A valid unique request ID is required.');
 const action=body.action,reason=checkedReason(body.reason);let payload;
 if(action==='saveDraft'){
  if(!keys(body.payload,['season'])||body.payload.season===null)eventProblem(400,'Review a complete Season Zero draft.');
  const season=checkedSeason(body.payload.season);
  payload={season:{version:season.version,id:season.id,startsAt:new Date(season.startsAt).toISOString(),endsAt:new Date(season.endsAt).toISOString()}};
 }else if(action==='rollback'){
  if(!keys(body.payload,['targetRevision'])||!integer(body.payload.targetRevision,1))eventProblem(400,'Choose a published snapshot from the audit history.');
  payload={targetRevision:body.payload.targetRevision};
 }else{
  if(!keys(body.payload,[]))eventProblem(400,'This event action does not accept additional parameters.');
  payload={};
 }
 return {expectedRevision:body.expectedRevision,action,reason,payload,...(mutation?{requestId:body.requestId}: {})};
}
export function eventStateFlags(state,now){
 const season=state.published;
 const locked=Boolean(state.lockedAt!==null||season&&now>=season.startsAt);
 const closed=Boolean(state.closedAt!==null||season&&now>=season.endsAt);
 const clockProtected=state.lockedAt!==null&&now<state.lockedAt||state.closedAt!==null&&now<state.closedAt;
 const lifecycle=seasonLifecycle(now,season);
 if(closed)lifecycle.state='closed';else if(locked&&season)lifecycle.state='active';
 lifecycle.enrollmentOpen=lifecycle.state==='active'&&!state.enrollmentPaused&&!clockProtected;
 return {locked,closed,clockProtected:Boolean(clockProtected),lifecycle};
}
export function rollbackEligibility(state,entry,now){
 if(!entry||!entry.after||entry.after.managed!==true)return {canRollback:false,rollbackReason:'This entry has no managed published snapshot.'};
 const flags=eventStateFlags(state,now);
 if(flags.locked)return {canRollback:false,rollbackReason:'Published dates are locked. Pause new enrollment instead.'};
 const target=checkedControl(entry.after).published;
 if(target&&target.startsAt<now+EVENT_ADMIN_LEAD_MS)return {canRollback:false,rollbackReason:'That snapshot is no longer at least five minutes in the future.'};
 if(same(target,state.published))return {canRollback:false,rollbackReason:'That snapshot has the same published schedule.'};
 return {canRollback:true,rollbackReason:'Restore this published schedule; the pending draft will be cleared.'};
}
export function auditView(entry,state,now){
 return {revision:entry.revision,action:entry.action,actor:entry.actor,reason:entry.reason,at:entry.at,
  publishedBefore:entry.before.published,publishedAfter:entry.after.published,
  enrollmentPausedBefore:entry.before.enrollmentPaused,enrollmentPausedAfter:entry.after.enrollmentPaused,
  ...rollbackEligibility(state,entry,now)};
}
