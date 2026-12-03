import {gameApiPath} from './gameLocation.js';

const integer=value=>Number.isSafeInteger(value)&&value>=0;
const windows=value=>Boolean(value)&&integer(value.last24h)&&integer(value.last7d)&&integer(value.last30d);

export function checkedPlayerCounts(data){
 if(!data||typeof data!=='object'||Array.isArray(data))return null;
 if(!integer(data.accounts?.total)||!windows(data.accounts))return null;
 if(!windows(data.activeAccounts))return null;
 if(!integer(data.unexpiredSessions))return null;
 const excluding=data.excludingYou;
 if(!integer(excluding?.accounts?.total)||!windows(excluding?.accounts)||!windows(excluding?.activeAccounts)||!integer(excluding?.unexpiredSessions))return null;
 return {
  accounts:{total:data.accounts.total,last24h:data.accounts.last24h,last7d:data.accounts.last7d,last30d:data.accounts.last30d},
  activeAccounts:{last24h:data.activeAccounts.last24h,last7d:data.activeAccounts.last7d,last30d:data.activeAccounts.last30d},
  unexpiredSessions:data.unexpiredSessions,
  excludingYou:{
   accounts:{total:excluding.accounts.total,last24h:excluding.accounts.last24h,last7d:excluding.accounts.last7d,last30d:excluding.accounts.last30d},
   activeAccounts:{last24h:excluding.activeAccounts.last24h,last7d:excluding.activeAccounts.last7d,last30d:excluding.activeAccounts.last30d},
   unexpiredSessions:excluding.unexpiredSessions,
  },
 };
}

export function createPlayerCountClient({fetcher=globalThis.fetch,pathname=globalThis.location?.pathname||'/'}={}){
 const url=gameApiPath(pathname,'/api/admin/player-counts');
 return {
  async counts(accountId,signal){
   const timeout=AbortSignal.timeout(15000);
   let response,data;
   try{
    response=await fetcher(url,{
     method:'GET',credentials:'same-origin',cache:'no-store',
     headers:accountId?{'X-Primalbound-Account':accountId}:{},
     signal:signal?AbortSignal.any([signal,timeout]):timeout,
    });
    if(response.status===401||response.status===403||response.status===404)return null;
    try{data=await response.json();}catch{throw Object.assign(Error('Player counts could not be read.'),{status:response.status});}
   }catch(error){
    if(error.name==='AbortError'||error.status!==undefined)throw error;
    throw Object.assign(Error('Player counts could not reach the server.'),{status:0});
   }
   if(!response.ok)throw Object.assign(Error(typeof data?.error==='string'?data.error:'Player counts could not be loaded.'),{status:response.status});
   const checked=checkedPlayerCounts(data);
   if(!checked)throw Object.assign(Error('Player counts could not be read.'),{status:response.status});
   return checked;
  },
 };
}

export const playerCountClient=createPlayerCountClient();
