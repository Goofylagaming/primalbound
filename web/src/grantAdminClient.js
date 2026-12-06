import {gameApiPath} from './gameLocation.js';

const fail=(message,status=0)=>Object.assign(Error(message),{status});

export function createGrantAdminClient({fetcher=globalThis.fetch,pathname=globalThis.location?.pathname||'/'}={}){
 const root=gameApiPath(pathname,'/api/');
 async function request(resource,{accountId,body,signal}={}){
  const headers={};
  if(accountId)headers['X-Primalbound-Account']=accountId;
  if(body){headers['Content-Type']='application/json';headers['X-Primalbound-Grant-Admin']='1';}
  const timeout=AbortSignal.timeout(15000);
  let response,data;
  try{
   response=await fetcher(root+resource,{method:body?'POST':'GET',credentials:'same-origin',cache:'no-store',headers,
    ...(body?{body:JSON.stringify(body)}:{}),signal:signal?AbortSignal.any([signal,timeout]):timeout});
   try{data=await response.json();}catch{throw fail('The gift service returned an unreadable response.',response.status);}
  }catch(error){
   if(error.status!==undefined)throw error;
   throw fail('Gifts could not reach the server. Check your connection and refresh.',0);
  }
  if(!response.ok){
   const problem=fail(data?.error||'The gift service could not complete this request.',response.status);
   problem.stale=data?.stale===true;
   problem.pending=data?.pending===true;
   problem.needsSave=data?.needsSave===true;
   if(Number.isSafeInteger(data?.slotsNeeded))problem.slotsNeeded=data.slotsNeeded;
   if(Number.isInteger(data?.revision))problem.revision=data.revision;
   throw problem;
  }
  if(!data||typeof data!=='object')throw fail('The gift service returned an invalid response.',response.status);
  return data;
 }
 const page=(resource,accountId,before,signal)=>request(resource+(before?'?before='+encodeURIComponent(before):''),{accountId,signal});
 return {
  status:signal=>request('grant-admin/status',{signal}),
  catalogue:(accountId,signal)=>request('grant-admin/catalogue',{accountId,signal}),
  preview:(accountId,body,signal)=>request('grant-admin/preview',{accountId,body,signal}),
  grant:(accountId,body,signal)=>request('grant-admin/grant',{accountId,body,signal}),
  grantAll:(accountId,body,signal)=>request('grant-admin/grant-all',{accountId,body,signal}),
  grants:(accountId,before,signal)=>page('grant-admin/grants',accountId,before,signal),
  audit:(accountId,before,signal)=>page('grant-admin/audit',accountId,before,signal),
  pending:(accountId,signal)=>request('grants/pending',{accountId,signal}),
  claim:(accountId,body,signal)=>request('grants/claim',{accountId,body,signal})
 };
}

export const grantAdminClient=createGrantAdminClient();
export const GIFT_CLAIM_BATCH=20;
const CLAIM_REQUEST=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Claim only when this device's confirmed cloud copy has no unsynced local progress. */
export function giftClaimReady(cloud){
 if(!cloud?.connected||cloud.decision==='choose'||cloud.decision==='link')return false;
 return typeof cloud.cloudSaveSettled!=='function'||cloud.cloudSaveSettled();
}
export function giftClaimHold(cloud){
 if(giftClaimReady(cloud))return '';
 return cloud?.connected&&cloud.decision!=='choose'&&cloud.decision!=='link'?'sync':'choose';
}
export function claimRequestKey(accountId,grantIds=[]){return 'primalbound-grant-claim-'+accountId+':'+(Array.isArray(grantIds)?[...grantIds].sort().join(','):'');}
export function rememberClaimRequestId(accountId,storage,grantIds=[]){
 const key=claimRequestKey(accountId,grantIds);
 const existing=storage?.getItem?.(key);
 if(typeof existing==='string'&&CLAIM_REQUEST.test(existing))return existing.toLowerCase();
 const id=globalThis.crypto?.randomUUID?.()||'77777777-7777-4777-8777-777777777777';
 storage?.setItem?.(key,id);
 return id;
}
export function clearClaimRequestId(accountId,storage,grantIds=[]){storage?.removeItem?.(claimRequestKey(accountId,grantIds));}
export function batchClaimRequestId(base,index){
 if(!index)return base;
 return base.slice(0,24)+index.toString(16).padStart(12,'0').slice(-12);
}

/** Claim, and on a stale save refresh once and retry the same request. */
export async function claimPendingGrants({client,accountId,grantIds,revision,requestId,refreshRevision,acceptSave}){
 const send=next=>client.claim(accountId,{grantIds,revision:next,requestId});
 try{
  const result=await send(revision);
  if(acceptSave)await acceptSave(result);
  return result;
 }catch(error){
  if(!(error.status===409&&error.stale&&typeof refreshRevision==='function'))throw error;
  const current=await refreshRevision();
  if(!Number.isInteger(current?.revision))throw error;
  const result=await send(current.revision);
  if(acceptSave)await acceptSave(result);
  return result;
 }
}

/** Claim every waiting gift, twenty at a time, reusing each batch request if the response was lost. */
export async function claimAllPending(options){
 const ids=options.grantIds||[];
 let revision=options.revision,last;
 for(let index=0;index*GIFT_CLAIM_BATCH<ids.length;index++){
  const grantIds=ids.slice(index*GIFT_CLAIM_BATCH,(index+1)*GIFT_CLAIM_BATCH);
  last=await claimPendingGrants({...options,grantIds,revision,requestId:batchClaimRequestId(options.requestId,index)});
  revision=last.revision;
 }
 return last;
}
