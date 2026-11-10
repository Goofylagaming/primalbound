import {safeOrigin} from './account-core.mjs';
import {COMMUNITY_LIMITS,problem} from './community-model.mjs';

/** Bounded limiter: saturation rejects new keys rather than silently forgetting limits. */
export function boundedLimit(max,windowMs,{capacity=2000,now=Date.now}={}){
 const buckets=new Map();
 return key=>{
  const time=now();for(const [id,entry] of buckets)if(entry.until<=time)buckets.delete(id);
  let entry=buckets.get(key);
  if(!entry){if(buckets.size>=capacity)return true;entry={until:time+windowMs,count:0};buckets.set(key,entry);}
  return ++entry.count>max;
 };
}
export async function readCommunityBody(req){
 let length=0;const chunks=[];
 for await(const part of req){length+=part.length;if(length>8192)problem(413,'Community requests are limited to 8 KB.');chunks.push(part);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{problem(400,'Invalid JSON.');}
}
const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function publicProfileHtml(profile,base=''){
 const title=profile?profile.name+' · Primalbound':'Profile unavailable · Primalbound';
 const collection=rows=>rows.length?'<ul>'+rows.map(row=>'<li>'+esc(row.name)+'</li>').join('')+'</ul>':'<p>Nothing shared in this section.</p>';
 return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${esc(title)}</title><style>body{margin:0;background:#12251a;color:#edf0df;font:17px/1.6 system-ui,sans-serif}main{max-width:720px;margin:4vh auto;padding:24px;overflow-wrap:anywhere}h1{font-size:2.2rem;line-height:1.2}section{margin:20px 0;padding:20px;border:1px solid #61774d;border-radius:12px;background:#1a3021}a{color:#dbe7a3}small{color:#b9c9aa}li{margin:8px 0}.label{letter-spacing:.12em;font-size:.8rem}a:focus-visible{outline:3px solid #eee}@media(max-width:400px){main{padding:16px}section{padding:16px}}</style></head><body><main><p class="label">PRIMALBOUND COMMUNITY</p>${profile?`<h1>${esc(profile.name)}</h1><p>${esc(profile.bio)}</p><p><small>Profile code: <code>${esc(profile.code)}</code></small></p><section><h2>Companion showcase</h2>${collection(profile.showcase)}</section><section><h2>Journey achievements</h2>${collection(profile.achievements)}</section><p><small>${esc(profile.progressLabel)}</small></p><p><small>A player-selected community alias is not an official staff identity. Sharing is optional; the owner can hide this page.</small></p>`:'<h1>Profile unavailable</h1><p>This profile is private, unavailable or no longer shared.</p>'}<p><a href="${esc(base||'/')}">Open Primalbound</a></p><p><small>To report a shared profile, open Expedition Journal → Community in the game, sign in and look up its share code.</small></p></main></body></html>`;
}
/** Routes use the existing session authenticator; no identity or role is accepted from JSON. */
export function createCommunityHandler({store,enabled=false,healthy=()=>true,getUser,base='',clientIp=req=>req.socket.remoteAddress||'unknown'}){
 const publicLimit=boundedLimit(120,60000),writeLimit=boundedLimit(40,60000),readLimit=boundedLimit(120,60000),createLimit=boundedLimit(3,86400000);
 const json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end(JSON.stringify(data));};
 return async(req,res,path)=>{
  const api=path.startsWith('/api/community/'),page=path.startsWith('/community/profiles/');
  if(!api&&!page)return false;
  try{
   if(path==='/api/community/capabilities'&&req.method==='GET'){
    json(res,200,{enabled:Boolean(enabled&&store&&healthy()),requiresAccount:true,limits:COMMUNITY_LIMITS});return true;
   }
   if(!enabled||!store||!healthy())problem(503,'Community features are not available on this host.');
   if(req.method==='GET'&&(page||path.startsWith('/api/community/profiles/'))){
    if(publicLimit(clientIp(req)))problem(429,'Too many profile requests. Try again later.');
    const prefix=page?'/community/profiles/':'/api/community/profiles/';
    const found=await store.publicProfile(path.slice(prefix.length));
    if(page){res.writeHead(found?200:404,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex, nofollow'});res.end(publicProfileHtml(found,base));}
    else json(res,found?200:404,found?{profile:found}:{error:'This profile is unavailable.'});
    return true;
   }
   const user=await getUser(req);if(!user)problem(401,'Sign in to use profiles and packs.');
   if(req.method==='GET'){
    if(readLimit(user.id))problem(429,'Too many community requests. Try again later.');
    if(path==='/api/community/me'){json(res,200,{...await store.mine(user.id),accountId:user.id});return true;}
    if(path==='/api/community/reports'){json(res,200,await store.reports(user.id));return true;}
   }
   if(path==='/api/community/actions'&&req.method==='POST'){
    if(!safeOrigin(req.headers.origin,req.headers.host))problem(403,'Invalid request origin.');
    if((req.headers['content-type']||'').toLowerCase().split(';')[0]!=='application/json')problem(415,'JSON content type required.');
    if(writeLimit(user.id))problem(429,'Too many community changes. Try again later.');
    const body=await readCommunityBody(req);
    if(!body||typeof body!=='object'||Array.isArray(body)||body.accountId!==user.id)problem(409,'The signed-in account changed. Refresh before confirming.');
    const {accountId,...request}=body;
    if(body?.action==='pack-create'&&createLimit(user.id))problem(429,'A maximum of three pack creation attempts is allowed per day.');
    json(res,200,{...await store.mutate(user.id,request),accountId:user.id});return true;
   }
   problem(404,'Community route not found.');
  }catch(error){
   const status=Number.isInteger(error.status)&&(error.status>=400&&error.status<500||error.status===503)?error.status:500;
   json(res,status,{error:status===500?'Community request could not be confirmed. Refresh before retrying.':error.message});return true;
  }
 };
}
