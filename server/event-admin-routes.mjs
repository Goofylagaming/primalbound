import {safeOrigin,rateLimit} from './account-core.mjs';
import {eventProblem} from './event-admin-rules.mjs';

const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
async function body(req){
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>12000)eventProblem(413,'The event-control request is too large.');chunks.push(chunk);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{eventProblem(400,'Valid JSON is required.');}
}
export function eventAdminRoutes({service,authenticate,enabled=false,healthy=()=>true}){
 const reads=rateLimit(240,60000),writes=rateLimit(60,60000);
 return async(req,res,pathname)=>{
  if(!pathname.startsWith('/api/event-admin/'))return false;
  try{
   const available=enabled&&healthy()&&Boolean(service);
   if(pathname==='/api/event-admin/status'&&req.method==='GET'){
    const actor=available?await authenticate(req):null;
    // Keep signed-in players behind the same reverse proxy in separate buckets.
    if(reads(actor?.id||req.socket.remoteAddress||'anonymous'))eventProblem(429,'Too many event-control requests. Try again shortly.');
    send(res,200,{enabled:available,authorized:available&&service.isAdministrator(actor),accountId:actor?.id||null});return true;
   }
   if(!available)eventProblem(503,'Event controls are unavailable or their durable storage is protected. Existing progress is unchanged.');
   if(!['GET','POST'].includes(req.method))eventProblem(405,'Method not allowed.');
   if(req.method==='POST'){
    if((req.headers['content-type']||'').toLowerCase().split(';')[0]!=='application/json')eventProblem(415,'JSON content type required.');
    if(!safeOrigin(req.headers.origin,req.headers.host)||req.headers['x-primalbound-event-admin']!=='1')eventProblem(403,'Same-origin event-control confirmation required.');
   }
   const actor=await authenticate(req);
   if((req.method==='POST'?writes:reads)(actor?.id||req.socket.remoteAddress||'anonymous'))eventProblem(429,'Too many event-control requests. Try again shortly.');
   service.actor(actor);
   if(req.headers['x-primalbound-account']!==actor.id)eventProblem(409,'The signed-in account changed. Refresh before reviewing event controls.');
   if(req.method==='GET'){
    if(pathname==='/api/event-admin/state')send(res,200,await service.read(actor));
    else if(pathname==='/api/event-admin/audit'){
     const url=new URL(req.url,'https://'+req.headers.host),raw=url.searchParams.get('beforeRevision');
     if([...url.searchParams.keys()].some(key=>key!=='beforeRevision')||url.searchParams.getAll('beforeRevision').length>1||raw!==null&&!/^[1-9][0-9]{0,9}$/.test(raw))eventProblem(400,'Choose a valid audit-history page.');
     send(res,200,await service.audit(actor,raw===null?undefined:Number(raw)));
    }else eventProblem(404,'Event-control route not found.');
   }else if(pathname==='/api/event-admin/preview')send(res,200,await service.preview(actor,await body(req)));
   else if(pathname==='/api/event-admin/action')send(res,200,await service.mutate(actor,await body(req)));
   else eventProblem(404,'Event-control route not found.');
  }catch(error){send(res,error.status||503,{error:error.status?error.message:'Event controls are unavailable. No partial change was committed.'});}
  return true;
 };
}
