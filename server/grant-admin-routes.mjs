import {safeOrigin,rateLimit} from './account-core.mjs';
import {grantProblem} from './grant-admin-rules.mjs';

const send=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data));};
async function body(req){
 let size=0;const chunks=[];
 for await(const chunk of req){size+=chunk.length;if(size>32000)grantProblem(413,'The gift request is too large.');chunks.push(chunk);}
 try{return JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{grantProblem(400,'Valid JSON is required.');}
}
function fail(res,error){
 const status=error.status||503;
 const payload={error:error.status?error.message:'Gifts are unavailable. No save was changed.'};
 if(error.stale){payload.stale=true;payload.pending=true;if(Number.isInteger(error.revision))payload.revision=error.revision;}
 if(error.needsSave){payload.needsSave=true;payload.pending=true;}
 if(Number.isSafeInteger(error.slotsNeeded)){payload.slotsNeeded=error.slotsNeeded;payload.pending=true;}
 if(Number.isSafeInteger(error.capacity))payload.capacity=error.capacity;
 send(res,status,payload);
}
export function grantAdminRoutes({service,authenticate,enabled=false,healthy=()=>true,writeLimit=30}={}){
 const reads=rateLimit(240,60000),writes=rateLimit(writeLimit,60000);
 return async(req,res,pathname)=>{
  const admin=pathname.startsWith('/api/grant-admin/');
  const player=pathname==='/api/grants/pending'||pathname==='/api/grants/claim';
  if(!admin&&!player)return false;
  try{
   const available=enabled&&healthy()&&Boolean(service);
   if(pathname==='/api/grant-admin/status'&&req.method==='GET'){
    const actor=available?await authenticate(req):null;
    if(reads(actor?.id||req.socket?.remoteAddress||'anonymous'))grantProblem(429,'Too many gift requests. Try again shortly.');
    send(res,200,available?await service.status(actor):{enabled:false,authorized:false,accountId:null});
    return true;
   }
   if(!available){
    if(pathname==='/api/grants/pending'&&req.method==='GET'){send(res,200,{enabled:false,pending:[]});return true;}
    grantProblem(503,'Gifts are unavailable. No save was changed.');
   }
   if(!['GET','POST'].includes(req.method))grantProblem(405,'Method not allowed.');
   if(req.method==='POST'){
    if((req.headers['content-type']||'').toLowerCase().split(';')[0]!=='application/json')grantProblem(415,'JSON content type required.');
    if(!safeOrigin(req.headers.origin,req.headers.host)||req.headers['x-primalbound-grant-admin']!=='1')grantProblem(403,'Same-origin gift confirmation required.');
   }
   const actor=await authenticate(req);
   if((req.method==='POST'?writes:reads)(actor?.id||req.socket?.remoteAddress||'anonymous'))grantProblem(429,'Too many gift requests. Try again shortly.');
   if(!actor?.id)grantProblem(401,'Sign in before using gifts.');
   if(req.headers['x-primalbound-account']!==actor.id)grantProblem(409,'The signed-in account changed. Refresh before continuing.');
   if(req.method==='GET'&&pathname==='/api/grant-admin/catalogue')send(res,200,await service.catalogue(await service.requireAdmin(actor)));
   else if(req.method==='GET'&&pathname==='/api/grant-admin/grants'){
    const url=new URL(req.url,'https://'+req.headers.host),raw=url.searchParams.get('before');
    if([...url.searchParams.keys()].some(key=>key!=='before')||url.searchParams.getAll('before').length>1)grantProblem(400,'Choose a valid page.');
    send(res,200,await service.list(actor,raw));
   }else if(req.method==='GET'&&pathname==='/api/grant-admin/audit'){
    const url=new URL(req.url,'https://'+req.headers.host),raw=url.searchParams.get('before');
    if([...url.searchParams.keys()].some(key=>key!=='before')||url.searchParams.getAll('before').length>1)grantProblem(400,'Choose a valid page.');
    send(res,200,await service.audit(actor,raw));
   }else if(req.method==='GET'&&pathname==='/api/grants/pending')send(res,200,await service.pending(actor));
   else if(req.method==='POST'&&pathname==='/api/grant-admin/preview')send(res,200,await service.preview(actor,await body(req)));
   else if(req.method==='POST'&&pathname==='/api/grant-admin/grant')send(res,200,await service.commit(actor,await body(req),['player']));
   else if(req.method==='POST'&&pathname==='/api/grant-admin/grant-all')send(res,200,await service.commit(actor,await body(req),['all','campaign']));
   else if(req.method==='POST'&&pathname==='/api/grants/claim')send(res,200,await service.claim(actor,await body(req)));
   else grantProblem(404,'Gift route not found.');
  }catch(error){fail(res,error);}
  return true;
 };
}
