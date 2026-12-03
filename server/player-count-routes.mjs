import {rateLimit} from './account-core.mjs';
import {readPlayerCounts} from './player-counts.mjs';

const send=(res,status,data)=>{
 res.writeHead(status,{
  'Content-Type':'application/json; charset=utf-8',
  'Cache-Control':'no-store',
  'X-Content-Type-Options':'nosniff',
 });
 res.end(JSON.stringify(data));
};

export function playerCountRoutes({
 pool,authenticate,enabled=false,administrators=async()=>[],cacheMs=60000,readLimit=60,now=Date.now,
}={}){
 const reads=rateLimit(readLimit,60000);
 const cache=new Map();
 return async(req,res,pathname)=>{
  if(pathname!=='/api/admin/player-counts')return false;
  try{
   if(!pool||!enabled){
    send(res,404,{enabled:false});
    return true;
   }
   if(req.method!=='GET'){
    send(res,405,{error:'Method not allowed.'});
    return true;
   }
   const at=now();
   const actor=await authenticate(req);
   if(reads(actor?.id||req.socket?.remoteAddress||'anonymous',at)){
    send(res,429,{error:'Too many player-count requests. Try again shortly.'});
    return true;
   }
   if(!actor?.id){
    send(res,401,{error:'Sign in before viewing player counts.'});
    return true;
   }
   if(!(await administrators()).includes(actor.id)){
    send(res,403,{error:'This account cannot view player counts.'});
    return true;
   }
   const header=req.headers['x-primalbound-account'];
   if(header!==undefined&&header!==actor.id){
    send(res,409,{error:'The signed-in account changed. Refresh before continuing.'});
    return true;
   }
   const hit=cache.get(actor.id);
   if(hit&&at>=hit.at&&at-hit.at<cacheMs){
    send(res,200,hit.body);
    return true;
   }
   const body=await readPlayerCounts(pool,actor.id,at);
   cache.set(actor.id,{at,body});
   send(res,200,body);
  }catch(error){
   if(!error.status)console.error('Player counts query failed.');
   send(res,error.status||503,{error:error.status?error.message:'Player counts are unavailable.'});
  }
  return true;
 };
}
