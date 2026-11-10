// Disposable loopback-only fixture. Uses real sessions, SQL and the production community handler.
import http from 'node:http';
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import {once} from 'node:events';
import {newSessionToken,hashSession,tokenFromCookie} from '../../account-core.mjs';
import {createCommunityHandler} from '../../community-http.mjs';
import {mountedGamePath} from '../../route-base.mjs';
export async function communityTestServer(f,{enabled=true,healthy=()=>true,staticDir=null,base='/web',tls=null}={}){
 const tokens=[];
 for(const user of f.users){const token=newSessionToken();tokens.push(token);await f.pool.query("INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now()+interval '14 days')",[hashSession(token),user]);}
 async function getUser(req){const token=tokenFromCookie(req.headers.cookie);if(!token)return null;return (await f.pool.query('SELECT u.id,u.username FROM pb_sessions s JOIN pb_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() LIMIT 1',[hashSession(token)])).rows[0]||null;}
 const handler=createCommunityHandler({store:f.store,enabled,healthy,getUser,base});
 const respond=async(req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Content-Security-Policy',"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; frame-ancestors 'none'");
  try{
   const route=mountedGamePath(new URL(req.url,'http://localhost').pathname,base,false);if(route.redirect){res.writeHead(302,{Location:route.redirect});return res.end();}if(route.missing){res.writeHead(404);return res.end();}
   if(await handler(req,res,route.path))return;
   if(route.path==='/api/capabilities'){res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify({accounts:false,cloudSaves:false}));}
   if(!staticDir){res.writeHead(404);return res.end();}
   const requested=route.path==='/'?'/index.html':route.path,filename=path.resolve(staticDir,'.'+requested);
   if(!filename.startsWith(path.resolve(staticDir)+path.sep)||!fs.existsSync(filename)||!fs.statSync(filename).isFile()){res.writeHead(404);return res.end();}
   const type={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.webp':'image/webp','.svg':'image/svg+xml'}[path.extname(filename)]||'application/octet-stream';
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});fs.createReadStream(filename).pipe(res);
  }catch{res.writeHead(500);res.end();}
 };
 const server=tls?https.createServer(tls,respond):http.createServer(respond);
 server.listen(0,'127.0.0.1');await once(server,'listening');const origin=(tls?'https':'http')+'://127.0.0.1:'+server.address().port;
 return {server,origin,base,tokens,close:()=>new Promise(resolve=>{server.close(resolve);server.closeAllConnections();})};
}
