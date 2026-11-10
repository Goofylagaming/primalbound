// Test-only isolated HTTPS host. Uses real sessions, SQL storage and community routes.
// There is no debug/login bypass endpoint and this file is never imported by production.
import https from 'node:https';
import fs from 'node:fs';
import path from 'node:path';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {once} from 'node:events';
import {openSqlitePool} from '../../sqlite-pg-compat.mjs';
import {initializeCommunity,CommunityStore} from '../../community-store.mjs';
import {CommunityService} from '../../community-service.mjs';
import {communityRoutes} from '../../community-routes.mjs';
import {tokenFromCookie,hashSession,newSessionToken,ACCOUNT_COOKIE} from '../../account-core.mjs';
import {newSave} from '../../../web/src/game.js';
export async function communityFixture({enabled=true}={}){
 const dir=await mkdtemp(path.join(tmpdir(),'pb-community-http-')),pool=openSqlitePool(path.join(dir,'test.sqlite'));await initializeCommunity(pool);
 execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-keyout',path.join(dir,'key.pem'),'-out',path.join(dir,'cert.pem'),'-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-days','1'],{stdio:'ignore'});
 const service=new CommunityService(new CommunityStore(pool));let healthy=true;
 const authenticate=async req=>{const token=tokenFromCookie(req.headers.cookie);if(!token)return null;return (await pool.query('SELECT u.id,u.username FROM pb_sessions s JOIN pb_users u ON u.id=s.user_id WHERE s.token_hash=$1 AND s.expires_at>now() LIMIT 1',[hashSession(token)])).rows[0]||null;};
 const community=communityRoutes({service,authenticate,enabled,healthy:()=>healthy});
 const publicDir=path.resolve(new URL('../../../web/dist/',import.meta.url).pathname),json=(res,status,data)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(data));};
 const server=https.createServer({key:fs.readFileSync(path.join(dir,'key.pem')),cert:fs.readFileSync(path.join(dir,'cert.pem'))},async(req,res)=>{
  try {
   const url=new URL(req.url,'https://'+req.headers.host);if(!url.pathname.startsWith('/web/'))return json(res,404,{error:'Use the mounted test path.'});const route=url.pathname.slice(4);
   if(await community(req,res,route))return;
   if(route==='/api/capabilities'&&req.method==='GET')return json(res,200,{accounts:true,cloudSaves:true,temporaryDatabase:false});
   if(route==='/api/auth/me'&&req.method==='GET')return json(res,200,{user:await authenticate(req)});
   if(route==='/api/cloud-save'&&req.method==='GET'){
    const user=await authenticate(req);if(!user)return json(res,401,{error:'Sign in first.'});const row=(await pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',[user.id])).rows[0];return json(res,200,{data:row?.save_data||null,revision:row?.revision||0});
   }
   if(route.startsWith('/api/'))return json(res,405,{error:'Only explicitly tested read routes are enabled in this fixture.'});
   let filename=path.resolve(publicDir,'.'+(route==='/'?'/index.html':route));if(!filename.startsWith(publicDir+'/'))return json(res,403,{error:'Forbidden'});if(!fs.existsSync(filename))filename=path.join(publicDir,'index.html');
   const type=filename.endsWith('.js')?'text/javascript':filename.endsWith('.css')?'text/css':filename.endsWith('.html')?'text/html':filename.endsWith('.json')?'application/json':filename.endsWith('.svg')?'image/svg+xml':'application/octet-stream';
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});fs.createReadStream(filename).pipe(res);
  }catch(e){json(res,500,{error:e.message});}
 });server.listen(0,'127.0.0.1');await once(server,'listening');const origin='https://127.0.0.1:'+server.address().port;
 return {origin,base:origin+'/web/',pool,service,setHealthy:v=>healthy=v,
  async createUser(name,{moderator=false}={}){
   await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',[name,name,name.toLowerCase(),'fixture-only']);const token=newSessionToken();await pool.query("INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES ($1,$2,now()+interval '14 days')",[hashSession(token),name]);
   const save=newSave(Date.now());save.equipmentBuilds={version:1,builds:[{slot:0,name:'Field Pack',crew:['rex'],gear:[{fang:'starter-weapon'}]}]};await pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2,1) RETURNING revision,updated_at',[name,JSON.stringify(save)]);if(moderator)service.moderators.add(name);
   return {user:{id:name,username:name},save,token,cookie:{name:ACCOUNT_COOKIE,value:token,url:origin+'/',httpOnly:true,secure:true,sameSite:'Lax'}};
  },async close(){server.closeAllConnections();await new Promise(resolve=>server.close(resolve));await pool.end();await rm(dir,{recursive:true,force:true});}
 };
}
export function fixtureRequest(origin,pathname,{method='GET',actor,body,headers={}}={}){
 return new Promise((resolve,reject)=>{
  const payload=body===undefined?null:typeof body==='string'?body:JSON.stringify(body);
  const req=https.request(origin+pathname,{method,rejectUnauthorized:false,headers:{...(actor?{Cookie:ACCOUNT_COOKIE+'='+actor.token,'X-Primalbound-Account':actor.user.id}:{}),...(payload?{'Content-Type':'application/json','X-Primalbound-Community':'1',Origin:origin}:{}),...headers}},res=>{let text='';res.on('data',b=>text+=b);res.on('end',()=>{let data;try{data=JSON.parse(text);}catch{data=text;}resolve({status:res.statusCode,headers:res.headers,data});});});req.on('error',reject);if(payload)req.write(payload);req.end();
 });
}
