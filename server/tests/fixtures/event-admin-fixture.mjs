// CI-only fixture around the actual mounted production server and a private PG schema.
// Real cookie sessions and production routes; no authentication or response mocks.
// The HTTPS proxy only forwards to the loopback child and retains Host/Origin.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import net from 'node:net';
import path from 'node:path';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {execFileSync,spawn} from 'node:child_process';
import {once} from 'node:events';
import {randomUUID} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {Pool} from 'pg';
import {serverTestEnv} from '../helpers/server-test-env.mjs';
import {newSessionToken,hashSession,ACCOUNT_COOKIE,validateCloudSave} from '../../account-core.mjs';
import {configuredSeason} from '../../season-lifecycle.mjs';
import {newSave} from '../../../web/src/game.js';
import {SEASON_DURATION} from '../../../web/src/explorationCatalog.js';

export const EVENT_TEST_DATABASE='primalbound_season_admin_test';
export const DAY=24*60*60*1000;

export function isolatedEventDatabase(raw=process.env.SEASON_ADMIN_TEST_DATABASE_URL){
 if(!raw)throw Error('Set the isolated SEASON_ADMIN_TEST_DATABASE_URL explicitly.');
 const url=new URL(raw);
 assert.ok(['postgres:','postgresql:'].includes(url.protocol),'PostgreSQL test URL required');
 assert.ok(['postgres','127.0.0.1','localhost'].includes(url.hostname),'Refusing a non-test database host');
 assert.equal(url.pathname,'/'+EVENT_TEST_DATABASE,'Refusing a non-test database name');
 assert.equal(url.username,'pb_test','Use the dedicated CI test role');
 assert.equal(url.search,'','Test database URL must not override connection parameters');
 assert.equal(url.hash,'','Test database URL must not contain a fragment');
 return url;
}

export function fixtureSeasonConfiguration(startsAt){
 const config=startsAt===null?'':JSON.stringify({version:1,id:'season-zero',
  startsAt:new Date(startsAt).toISOString(),endsAt:new Date(startsAt+SEASON_DURATION).toISOString()});
 const parsed=configuredSeason({legacyStart:'',config});
 assert.deepEqual(parsed,startsAt===null?null:{version:1,id:'season-zero',startsAt,endsAt:startsAt+SEASON_DURATION});
 return config;
}

async function unusedPort(){
 const socket=net.createServer();
 socket.listen(0,'127.0.0.1');await once(socket,'listening');
 const port=socket.address().port;
 await new Promise(resolve=>socket.close(resolve));return port;
}

export async function eventAdminFixture({
 label='event-admin',seasonStart=null,adminEnabled=true,communityEnabled=true,saves={},extraEnv={},
}={}){
 const database=isolatedEventDatabase(),schema='w83_'+randomUUID().replaceAll('-','');
 assert.match(schema,/^[a-z][a-z0-9_]{1,62}$/);
 const adminPool=new Pool({connectionString:database.href,max:2});
 let pool=null,proxy=null,child=null,upstreamPort=null,closed=false,origin=null;
 const directory=await mkdtemp(path.join(tmpdir(),'pb-w83-mounted-'));
 const logSegments=[];
 let currentLog='';
 const roles={};
 async function stopChild(){
  const active=child;child=null;
  if(active&&active.exitCode===null&&active.signalCode===null){
   const exited=once(active,'exit').catch(()=>{});
   active.kill('SIGTERM');
   const timer=setTimeout(()=>active.kill('SIGKILL'),5000);timer.unref();
   await exited;clearTimeout(timer);
  }
  if(currentLog){logSegments.push(currentLog);currentLog='';}
 }
 async function close(){
  if(closed)return;closed=true;
  if(proxy){
   proxy.closeAllConnections();
   await new Promise(resolve=>proxy.close(resolve));proxy=null;
  }
  await stopChild();
  if(pool)await pool.end();
  try{await adminPool.query('DROP SCHEMA IF EXISTS '+schema+' CASCADE');}
  finally{await adminPool.end();await rm(directory,{recursive:true,force:true});}
 }
 try{
  await adminPool.query('CREATE SCHEMA '+schema);
  const scoped=new URL(database.href);
  scoped.searchParams.set('options','-c search_path='+schema);
  pool=new Pool({connectionString:scoped.href,max:4});
  await pool.query(fs.readFileSync(new URL('../../schema.sql',import.meta.url),'utf8'));
  const suffix=randomUUID().replaceAll('-','').slice(0,8);
  for(const [role,stem] of [['admin','W83Admin'],['secondAdmin','W83Other'],['player','W83Player'],['moderator','W83Mod']]){
   const id=randomUUID(),username=stem+suffix,token=newSessionToken(),save=structuredClone(saves[role]||newSave(Date.now()));
   assert.equal(validateCloudSave(save),null,'Fixture save must satisfy production validation');
   await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES($1,$2,$3,$4)',
    [id,username,username.toLowerCase(),'isolated-fixture-only']);
   await pool.query("INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '14 days')",
    [hashSession(token),id]);
   await pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2,1)',[id,JSON.stringify(save)]);
   roles[role]={user:{id,username},token,save};
  }
  execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes',
   '-keyout',path.join(directory,'key.pem'),'-out',path.join(directory,'cert.pem'),
   '-subj','/CN=127.0.0.1','-addext','subjectAltName=IP:127.0.0.1','-days','1'],{stdio:'ignore'});
  proxy=https.createServer({
   key:fs.readFileSync(path.join(directory,'key.pem')),cert:fs.readFileSync(path.join(directory,'cert.pem')),
  },(req,res)=>{
   if(!upstreamPort){res.writeHead(503,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end('{"error":"Isolated test server is restarting."}');return;}
   const forward=http.request({hostname:'127.0.0.1',port:upstreamPort,path:req.url,method:req.method,headers:req.headers},incoming=>{
    res.writeHead(incoming.statusCode,incoming.headers);incoming.pipe(res);
   });
   forward.on('error',()=>{
    if(!res.headersSent)res.writeHead(502,{'Content-Type':'application/json','Cache-Control':'no-store'});
    res.end('{"error":"Isolated test upstream unavailable."}');
   });
   req.on('aborted',()=>forward.destroy());req.pipe(forward);
  });
  proxy.listen(0,'127.0.0.1');await once(proxy,'listening');
  origin='https://127.0.0.1:'+proxy.address().port;
  for(const actor of Object.values(roles))actor.cookie={name:ACCOUNT_COOKIE,value:actor.token,url:origin+'/',
   httpOnly:true,secure:true,sameSite:'Lax'};

  async function start({enabled=adminEnabled,configuration=fixtureSeasonConfiguration(seasonStart)}={}){
   await stopChild();upstreamPort=null;
   let ready=false,port=0;
   for(let bind=0;bind<5&&!ready;bind++){
    currentLog='';
    port=await unusedPort();
    const env=serverTestEnv({
     LANG:'C.UTF-8',
     PORT:String(port),GAME_BASE_PATH:'/web',DATABASE_URL:scoped.href,PRIMALBOUND_DB_ENGINE:'postgres',
     DATABASE_SSL:'',STAGING_TEST_ONLY:'false',TEMP_DATABASE:'false',
     PRIMALBOUND_COMMUNITY_ENABLED:String(communityEnabled),PRIMALBOUND_COMMUNITY_MODERATORS:'',
     PRIMALBOUND_COMMUNITY_MODERATOR_USERNAMES:roles.moderator.user.username,
     PRIMALBOUND_EVENT_ADMIN_ENABLED:String(enabled),
     PRIMALBOUND_EVENT_ADMINS:'',
     PRIMALBOUND_EVENT_ADMIN_USERNAMES:roles.admin.user.username+','+roles.secondAdmin.user.username,
     PRIMALBOUND_GRANT_ADMIN_ENABLED:'false',PRIMALBOUND_GRANT_ADMINS:'',PRIMALBOUND_GRANT_ADMIN_USERNAMES:'',
     PRIMALBOUND_SEASON_ZERO_START:'',PRIMALBOUND_SEASON_CONFIG:configuration,
     ...(typeof extraEnv==='function'?extraEnv(roles):extraEnv),
    });
    child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../../',import.meta.url),env,stdio:['ignore','pipe','pipe']});
    let spawnError=null;
    child.on('error',error=>{spawnError=error;});
    child.stdout.on('data',value=>currentLog+=value);
    child.stderr.on('data',value=>currentLog+=value);
    for(let attempt=0;attempt<150;attempt++){
     if(spawnError)throw spawnError;
     if(/EADDRINUSE/.test(currentLog))break;
     if(child.exitCode!==null){await delay(50);break;}
     try{
      const response=await fetch('http://127.0.0.1:'+port+'/web/api/health',{signal:AbortSignal.timeout(1000)});
      if(response.ok){ready=true;break;}
     }catch{}
     await delay(100);
    }
    if(!ready&&/EADDRINUSE/.test(currentLog))await stopChild();
    else break;
   }
   assert.ok(ready,'Actual mounted production server failed to start: '+currentLog);
   upstreamPort=port;
  }
  await start();
  return {
   label,origin,base:origin+'/web/',pool,roles,schema,
   restart:start,
   log:()=>[...logSegments,currentLog].filter(Boolean).join('\n--- process restart ---\n'),
   async saveRows(){return (await pool.query('SELECT user_id,save_data,revision FROM pb_saves ORDER BY user_id')).rows;},
   close,
  };
 }catch(error){await close();throw error;}
}

export function eventFixtureRequest(origin,pathname,{method='GET',actor,body,headers={}}={}){
 assert.match(origin,/^https:\/\/127\.0\.0\.1:\d+$/,'Fixture requests stay on local HTTPS');
 assert.ok(pathname.startsWith('/web/'),'Use the actual mounted game path');
 return new Promise((resolve,reject)=>{
  const payload=body===undefined?null:typeof body==='string'?body:JSON.stringify(body);
  const req=https.request(origin+pathname,{method,rejectUnauthorized:false,headers:{
   ...(actor?{Cookie:ACCOUNT_COOKIE+'='+actor.token,'X-Primalbound-Account':actor.user.id}:{}),
   ...(payload!==null?{'Content-Type':'application/json','X-Primalbound-Event-Admin':'1',Origin:origin}:{}),
   ...headers,
  }},res=>{
   let text='';res.on('data',chunk=>text+=chunk);
   res.on('end',()=>{let data;try{data=JSON.parse(text);}catch{data=text;}resolve({status:res.statusCode,headers:res.headers,data});});
  });
  req.setTimeout(15000,()=>req.destroy(Error('Isolated fixture request timed out.')));
  req.on('error',reject);if(payload!==null)req.write(payload);req.end();
 });
}
