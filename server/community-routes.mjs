import {COMMUNITY_LIMITS,problem} from './community-rules.mjs';
import {safeOrigin,rateLimit} from './account-core.mjs';
const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
async function body(req){let size=0,parts=[];for await(const p of req){size+=p.length;if(size>COMMUNITY_LIMITS.bodyBytes)problem(413,'Community request is too large.');parts.push(p);}try{return JSON.parse(Buffer.concat(parts).toString('utf8'));}catch{problem(400,'Valid JSON is required.');}}
/** Same-origin cookie sessions only. No trusted user/role comes from the request body. */
export function communityRoutes({service,authenticate,enabled=false,healthy=()=>true}){
 const reads=rateLimit(360,60000),writes=rateLimit(140,60000);
 return async(req,res,pathname)=>{
  if(!pathname.startsWith('/api/community/'))return false;
  try {
   if(pathname==='/api/community/status'&&req.method==='GET'){send(res,200,{enabled:enabled&&healthy(),requiresAccount:true});return true;}
   if(!enabled||!healthy())problem(503,'Community is not enabled or its account storage is temporarily protected. Solo progress is unchanged.');
   if(!['GET','POST'].includes(req.method))problem(405,'Method not allowed.');
   if(req.method==='POST'){
    if((req.headers['content-type']||'').toLowerCase().split(';')[0]!=='application/json')problem(415,'JSON content type required.');
    if(!safeOrigin(req.headers.origin,req.headers.host)||req.headers['x-primalbound-community']!=='1')problem(403,'Same-origin community confirmation required.');
   }
   const actor=await authenticate(req);
   const key=actor?.id||req.socket.remoteAddress||'anonymous';
   if((req.method==='POST'?writes:reads)(key))problem(429,'Too many community requests. Try again shortly.');
   if(req.method==='POST'){
    if(pathname!=='/api/community/action')problem(404,'Community route not found.');
    if(!actor)problem(401,'Sign in to your Primalbound account first.');
    if(req.headers['x-primalbound-account']!==actor.id)problem(409,'The signed-in account changed. Refresh before confirming.');
    send(res,200,await service.mutate(actor,await body(req)));return true;
   }
   const match=pathname.match(/^\/api\/community\/(state|lodge|profiles|packs|feed|leaderboard|moderation)$/);
   const single=pathname.match(/^\/api\/community\/profiles\/([A-Za-z0-9_-]{24})$/);
   if(!match&&!single)problem(404,'Community route not found.');
   send(res,200,await service.read(actor,single?'profile':match[1],single?.[1]));
  }catch(error){send(res,error.status||500,{error:error.status?error.message:'Community request failed. No partial change was committed.'});}
  return true;
 };
}
