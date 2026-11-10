import {gameApiPath} from './gameLocation.js';
export async function communityRequest(path,{body,signal,fetcher=globalThis.fetch,pathname=globalThis.location?.pathname||'/'}={}){
 if(typeof path!=='string'||!path.startsWith('/api/community/'))throw Error('Invalid community API route.');
 const controller=signal?null:new AbortController();
 const timer=controller?setTimeout(()=>controller.abort(),15000):null;
 try{
  const response=await fetcher(gameApiPath(pathname,path),{method:body===undefined?'GET':'POST',credentials:'same-origin',cache:'no-store',signal:signal||controller.signal,
   headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
  const data=await response.json().catch(()=>null);
  if(!response.ok||!data||typeof data!=='object'){const error=Error(data?.error||'Community service is unavailable.');error.status=response.status;throw error;}
  return data;
 }catch(error){
  if(controller?.signal.aborted)throw Error('Community request timed out. Refresh to check whether the change was saved before retrying.');
  throw error;
 }finally{if(timer)clearTimeout(timer);}
}
export function communityActionReview(state,request){
 if(!state?.accountId||!request||typeof request.action!=='string')throw Error('Refresh your signed-in community account first.');
 return {...request,accountId:state.accountId};
}
