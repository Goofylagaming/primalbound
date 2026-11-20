import {gameApiPath} from './gameLocation.js';
import {SEASON_DURATION} from './explorationClock.js';

const fail=(message,status=0,uncertain=false)=>Object.assign(Error(message),{status,uncertain});
const uint=value=>Number.isSafeInteger(value)&&value>=0;
const season=value=>value===null||Boolean(value&&value.version===1&&value.id==='season-zero'&&uint(value.startsAt)&&value.endsAt===value.startsAt+SEASON_DURATION);
const actor=value=>Boolean(value&&typeof value.id==='string'&&typeof value.username==='string');
const draft=value=>value===null||Boolean(value&&value.season!==null&&season(value.season)&&typeof value.reason==='string'&&uint(value.updatedAt)&&actor(value.updatedBy));
const audit=entry=>Boolean(entry&&uint(entry.revision)&&typeof entry.action==='string'&&(entry.actor===null||actor(entry.actor))&&typeof entry.reason==='string'&&uint(entry.at)&&season(entry.publishedBefore)&&season(entry.publishedAfter)&&typeof entry.enrollmentPausedAfter==='boolean'&&typeof entry.canRollback==='boolean');
function checkedState(state,uncertain=false){
 if(!(state?.version===1&&uint(state.now)&&uint(state.revision)&&season(state.published)&&draft(state.draft)&&
  typeof state.enrollmentPaused==='boolean'&&typeof state.locked==='boolean'&&typeof state.clockProtected==='boolean'&&
  ['unscheduled','scheduled','active','closed'].includes(state.lifecycle?.state)&&
  ['canEditSchedule','canPauseEnrollment','canResumeEnrollment'].every(key=>typeof state.permissions?.[key]==='boolean')&&
  Array.isArray(state.audit)&&state.audit.every(audit)&&(state.nextAuditBeforeRevision===null||uint(state.nextAuditBeforeRevision))))
  throw fail('The event state could not be verified. Refresh before continuing.',200,uncertain);
 return state;
}
function checkedAccount(data,accountId){
 if(accountId&&data?.accountId!==accountId)throw Object.assign(fail('The signed-in account changed. Reopen Event controls from your account panel.',409),{accountChanged:true});
 return data;
}

export function createEventAdminClient({fetcher=globalThis.fetch,pathname=globalThis.location?.pathname||'/'}={}){
 const base=gameApiPath(pathname,'/api/event-admin/');
 async function request(resource,{accountId,body,signal,mutation=false}={}){
  const headers={};
  if(accountId)headers['X-Primalbound-Account']=accountId;
  if(body){headers['Content-Type']='application/json';headers['X-Primalbound-Event-Admin']='1';}
  const timeout=AbortSignal.timeout(15000);
  let response,data;
  try{
   response=await fetcher(base+resource,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers,
    ...(body?{body:JSON.stringify(body)}:{}),signal:signal?AbortSignal.any([signal,timeout]):timeout});
   try{data=await response.json();}catch{throw fail('The event service returned an unreadable response. Refresh before continuing.',response.status,mutation);}
  }catch(error){
   if(error.status!==undefined)throw error;
   throw fail(mutation?'The result was not confirmed. Retry this same change to recover its receipt safely.':'Event controls could not reach the server. Check your connection and refresh.',0,mutation);
  }
  if(!response.ok)throw Object.assign(fail(data?.error||'The event service could not complete this request.',response.status,mutation&&response.status>=500),
   {accountChanged:response.status===409&&data?.error?.startsWith('The signed-in account changed.')});
  if(!data||typeof data!=='object')throw fail('The event service returned an invalid response.',response.status,mutation);
  checkedAccount(mutation?data.state:data,accountId);
  return data;
 }
 return {
  status:signal=>request('status',{signal}),
  state:async(accountId,signal)=>checkedState(await request('state',{accountId,signal})),
  audit:async(accountId,beforeRevision,signal)=>{
   const result=await request('audit?beforeRevision='+encodeURIComponent(beforeRevision),{accountId,signal});
   if(!Array.isArray(result.entries)||!result.entries.every(audit)||!(result.nextBeforeRevision===null||uint(result.nextBeforeRevision)))throw fail('The audit history could not be verified. Refresh before continuing.');
   return result;
  },
  preview:async(accountId,envelope,signal)=>{
   const result=await request('preview',{accountId,body:envelope,signal}),preview=result.preview;
   if(!uint(result.now)||!preview||preview.action!==envelope.action||preview.expectedRevision!==envelope.expectedRevision||
    typeof preview.summary!=='string'||!season(preview.publishedBefore)||!season(preview.publishedAfter)||!draft(preview.draftAfter)||typeof preview.enrollmentPausedAfter!=='boolean')
    throw fail('The event preview could not be verified. Refresh before continuing.');
   return result;
  },
  action:async(accountId,envelope,signal)=>{
   // The full immutable envelope, including requestId, is retained by the review UI for retries.
   const result=await request('action',{accountId,body:envelope,signal,mutation:true});
   checkedAccount(result.state,accountId);
   checkedState(result.state,true);
   if(!result.receipt||result.receipt.requestId!==envelope.requestId||result.receipt.action!==envelope.action)
    throw fail('The event receipt could not be verified. Retry this same change safely.',200,true);
   return result;
  },
 };
}

export const eventAdminClient=createEventAdminClient();
