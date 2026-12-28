const base=()=>new URL('./api/community/',new URL('.',window.location.href)).pathname;
export async function communityRead(resource,{signal}={}){
 const r=await fetch(base()+resource,{credentials:'same-origin',cache:'no-store',signal});
 const data=await r.json().catch(()=>({error:'Community did not answer properly. Try again soon.'}));
 if(!r.ok)throw Object.assign(Error(data.error||'Community could not be loaded.'),{status:r.status});return data;
}
export function communityRequest(action,payload){return {requestId:crypto.randomUUID(),action,payload};}
export async function communityWrite(request,{signal,account}={}){
 const r=await fetch(base()+'action',{method:'POST',credentials:'same-origin',cache:'no-store',signal,headers:{'Content-Type':'application/json','X-Primalbound-Community':'1','X-Primalbound-Account':account||''},body:JSON.stringify(request)});
 const data=await r.json().catch(()=>({error:'We could not tell if that worked. Press the button again. It will not happen twice.'}));
 if(!r.ok)throw Object.assign(Error(data.error||'That did not work. Nothing was changed.'),{status:r.status});return data;
}
export function sharedProfileId(hash=window.location.hash){const m=hash.match(/^#community-profile=([A-Za-z0-9_-]{24})$/);return m?.[1]||null;}
export function profileLink(id){const u=new URL(window.location.href);u.hash='community-profile='+id;return u.href;}
