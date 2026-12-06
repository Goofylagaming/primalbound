import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import path from 'node:path';
import {once} from 'node:events';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {spawn} from 'node:child_process';
import {randomUUID} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import {serverTestEnv} from './helpers/server-test-env.mjs';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {ACCOUNT_COOKIE,hashSession,newSessionToken} from '../account-core.mjs';
import {PLAYER_COUNT_POSTGRES,publicPlayerCounts,readPlayerCounts} from '../player-counts.mjs';
import {playerCountRoutes} from '../player-count-routes.mjs';

const DAY=24*60*60*1000;
const NOW=Date.parse('2026-06-15T12:00:00.000Z');
const iso=ms=>new Date(ms).toISOString();
const ADMIN={id:'11111111-1111-4111-8111-111111111111',username:'CountOwner'};
const RECENT={id:'33333333-3333-4333-8333-333333333333',username:'RecentPlayer'};
const HISTORY={id:'44444444-4444-4444-8444-444444444444',username:'HistoryPlayer'};
const EDGE={id:'55555555-5555-4555-8555-555555555555',username:'EdgePlayer'};
const DEVICE={id:'66666666-6666-4666-8666-666666666666',username:'DeviceOnly'};
const MONTH={id:'77777777-7777-4777-8777-777777777777',username:'MonthPlayer'};
const PEOPLE=[ADMIN,RECENT,HISTORY,EDGE,DEVICE,MONTH];
const EXPECTED={
 accounts:{total:6,last24h:2,last7d:3,last30d:5},
 activeAccounts:{last24h:4,last7d:5,last30d:5},
 unexpiredSessions:3,
 excludingYou:{
  accounts:{total:5,last24h:1,last7d:2,last30d:4},
  activeAccounts:{last24h:3,last7d:4,last30d:4},
  unexpiredSessions:1,
 },
};

function assertCountsOnly(value,forbidden=[]){
 const text=JSON.stringify(value);
 for(const item of forbidden)assert.equal(text.includes(item),false,item);
 const walk=node=>{
  if(typeof node==='number'){
   assert.equal(Number.isSafeInteger(node)&&node>=0,true);
   return;
  }
  assert.equal(node!==null&&typeof node==='object'&&!Array.isArray(node),true);
  for(const child of Object.values(node))walk(child);
 };
 walk(value);
}
function user(db,person,createdAt){
 db.prepare('INSERT INTO pb_users(id,username,username_lower,password_hash,created_at) VALUES(?,?,?,?,?)')
  .run(person.id,person.username,person.username.toLowerCase(),'fixture-only',iso(createdAt));
}
function save(db,id,updatedAt){
 db.prepare('INSERT INTO pb_saves(user_id,save_data,revision,updated_at) VALUES(?,?,1,?)').run(id,'{}',iso(updatedAt));
}
function history(db,id,savedAt,revision){
 db.prepare('INSERT INTO pb_save_history(user_id,revision,save_data,saved_at,archive_kind,device_id,archive_id) VALUES(?,?,?,?,?,?,?)')
  .run(id,revision,'{}',iso(savedAt),'checkpoint','','h-'+revision+'-'+id.slice(0,8));
}
function session(db,id,expiresAt,suffix){
 db.prepare('INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hashSession(id+':'+suffix),id,iso(expiresAt));
}

async function fixture(t){
 const directory=await mkdtemp(path.join(tmpdir(),'pb-player-counts-'));
 const pool=openSqlitePool(path.join(directory,'counts.sqlite'));
 t.after(async()=>{await pool.end();await rm(directory,{recursive:true,force:true});});
 const db=pool.raw;
 user(db,ADMIN,NOW-60*60*1000);
 save(db,ADMIN.id,NOW-60*60*1000);
 history(db,ADMIN.id,NOW-60*60*1000,1);
 session(db,ADMIN.id,NOW+DAY,'open-a');
 session(db,ADMIN.id,NOW+2*DAY,'open-b');
 session(db,ADMIN.id,NOW-60*60*1000,'expired');
 user(db,RECENT,NOW-2*60*60*1000);
 save(db,RECENT.id,NOW-23*60*60*1000);
 session(db,RECENT.id,NOW+DAY,'open');
 user(db,HISTORY,NOW-8*DAY);
 save(db,HISTORY.id,NOW-40*DAY);
 history(db,HISTORY.id,NOW-3*DAY,1);
 history(db,HISTORY.id,NOW-3*DAY,2);
 user(db,EDGE,NOW-40*DAY);
 save(db,EDGE.id,NOW-DAY);
 session(db,EDGE.id,NOW,'exact');
 user(db,DEVICE,NOW-DAY-1);
 db.prepare('INSERT INTO pb_save_devices(user_id,device_id,label,last_revision,last_synced_at,sync_state) VALUES(?,?,?,?,?,?)')
  .run(DEVICE.id,'tent','Field tent',1,iso(NOW-60*60*1000),'synced');
 user(db,MONTH,NOW-30*DAY);
 save(db,MONTH.id,NOW-2*60*60*1000);
 history(db,MONTH.id,NOW-2*60*60*1000,1);
 return pool;
}
function routes(pool,options={}){
 let clock=options.clock??NOW;
 const handler=playerCountRoutes({
  pool,authenticate:async req=>PEOPLE.find(person=>person.id===req.headers['x-test-user'])||null,
  enabled:options.enabled??true,administrators:async()=>options.admins??[ADMIN.id],
  now:()=>clock,cacheMs:options.cacheMs,readLimit:options.readLimit,
 });
 return {handler,setClock(value){clock=value;}};
}
async function call(handler,{userId,accountHeader,method='GET'}={}){
 let status,data,headers={};
 const req={method,headers:{...(userId?{'x-test-user':userId}:{}),...(accountHeader!==undefined?{'x-primalbound-account':accountHeader}:{})},socket:{remoteAddress:'127.0.0.1'}};
 const res={writeHead(code,extra){status=code;headers=extra||{};},end(text){data=JSON.parse(text);}};
 const handled=await handler(req,res,'/api/admin/player-counts');
 return {handled,status,data,headers};
}

test('sqlite counts windows, distinct save activity, sessions and the caller',async t=>{
 const pool=await fixture(t);
 const counts=await readPlayerCounts(pool,ADMIN.id,NOW);
 assert.deepEqual(counts,EXPECTED);
 assertCountsOnly(counts,PEOPLE.flatMap(person=>[person.id,person.username,'email']));
 const emptyDir=await mkdtemp(path.join(tmpdir(),'pb-player-counts-empty-'));
 const empty=openSqlitePool(path.join(emptyDir,'empty.sqlite'));
 t.after(async()=>{await empty.end();await rm(emptyDir,{recursive:true,force:true});});
 const none=await readPlayerCounts(empty,ADMIN.id,NOW);
 assert.equal(none.accounts.total,0);
 assert.equal(none.unexpiredSessions,0);
 assert.equal(none.excludingYou.accounts.total,0);
 assert.throws(()=>publicPlayerCounts({accounts_total:0,accounts_24h:0,accounts_7d:0,accounts_30d:0,active_24h:0,active_7d:0,active_30d:0,sessions:0,self_accounts:1,self_accounts_24h:0,self_accounts_7d:0,self_accounts_30d:0,self_active_24h:0,self_active_7d:0,self_active_30d:0,self_sessions:0}),error=>error.status===503);
});

test('postgres totals use the same columns and leave the caller out',async()=>{
 let sql='',args=[];
 const pool={query(text,values){sql=text;args=values;return Promise.resolve({rows:[{
  accounts_total:6,accounts_24h:2,accounts_7d:3,accounts_30d:5,active_24h:4,active_7d:5,active_30d:5,sessions:'3',
  self_accounts:1,self_accounts_24h:1,self_accounts_7d:1,self_accounts_30d:1,self_active_24h:1,self_active_7d:1,self_active_30d:1,self_sessions:2,
 }]});}};
 assert.equal(pool.raw,undefined);
 assert.deepEqual(await readPlayerCounts(pool,ADMIN.id,NOW),EXPECTED);
 assert.equal(sql,PLAYER_COUNT_POSTGRES);
 assert.match(sql,/pb_users/);
 assert.match(sql,/pb_sessions/);
 assert.match(sql,/pb_saves/);
 assert.match(sql,/pb_save_history/);
 assert.match(sql,/created_at/);
 assert.match(sql,/updated_at/);
 assert.match(sql,/saved_at/);
 assert.match(sql,/expires_at/);
 assert.doesNotMatch(sql,/username|email|password|pb_save_devices/i);
 assert.deepEqual(args,[iso(NOW-DAY),iso(NOW-7*DAY),iso(NOW-30*DAY),iso(NOW),ADMIN.id]);
});

test('player count auth allows only a signed-in gift administrator',async t=>{
 const pool=await fixture(t);
 const {handler,setClock}=routes(pool);
 assert.equal((await call(handler)).status,401);
 assert.equal((await call(handler,{userId:RECENT.id,accountHeader:RECENT.id})).status,403);
 assert.deepEqual((await call(handler,{userId:ADMIN.id,accountHeader:ADMIN.id})).data,EXPECTED);
 assert.equal((await call(handler,{userId:ADMIN.id})).status,200);
 assert.equal((await call(handler,{userId:ADMIN.id,accountHeader:RECENT.id})).status,409);
 assert.equal((await call(handler,{method:'POST',userId:ADMIN.id})).status,405);
 const off=playerCountRoutes({pool,authenticate(){throw Error('storage disabled');},enabled:false,administrators:async()=>[ADMIN.id]});
 assert.equal((await call(off,{userId:ADMIN.id})).status,404);
 assert.deepEqual((await call(off,{userId:ADMIN.id})).data,{enabled:false});
 const missing=playerCountRoutes({pool:null,authenticate(){throw Error('no storage');},enabled:true});
 assert.equal((await call(missing)).status,404);
 assert.equal((await call(missing)).handled,true);
 const other=playerCountRoutes({pool,authenticate:async req=>({id:req.headers['x-test-user']}),enabled:true,administrators:async()=>[ADMIN.id,'22222222-2222-4222-8222-222222222222']});
 user(pool.raw,{id:'22222222-2222-4222-8222-222222222222',username:'OtherAdmin'},NOW-40*DAY);
 const first=await call(handler,{userId:ADMIN.id});
 const secondAdmin=await call(other,{userId:'22222222-2222-4222-8222-222222222222'});
 assert.equal(secondAdmin.status,200);
 assert.notDeepEqual(secondAdmin.data.excludingYou,first.data.excludingYou);
 assert.equal(secondAdmin.data.accounts.total,first.data.accounts.total+1);
 const limited=routes(pool,{readLimit:1});
 assert.equal((await call(limited.handler,{userId:ADMIN.id})).status,200);
 assert.equal((await call(limited.handler,{userId:ADMIN.id})).status,429);
 pool.raw.prepare('INSERT INTO pb_users(id,username,username_lower,password_hash,created_at) VALUES(?,?,?,?,?)')
  .run('88888888-8888-4888-8888-888888888888','LatePlayer','lateplayer','fixture-only',iso(NOW));
 setClock(NOW+1000);
 assert.deepEqual((await call(handler,{userId:ADMIN.id})).data,EXPECTED);
 setClock(NOW+60000);
 assert.deepEqual((await call(handler,{userId:ADMIN.id})).data,await readPlayerCounts(pool,ADMIN.id,NOW+60000));
 assert.equal((await call(handler,{userId:ADMIN.id})).data.accounts.total,EXPECTED.accounts.total+2);
});

async function freePort(){
 const socket=net.createServer();
 socket.listen(0,'127.0.0.1');
 await once(socket,'listening');
 const port=socket.address().port;
 await new Promise(resolve=>socket.close(resolve));
 return port;
}
async function startServer(t,overrides){
 const port=await freePort();
 const child=spawn(process.execPath,['index.mjs'],{
  cwd:fileURLToPath(new URL('../',import.meta.url)),
  env:serverTestEnv({LANG:'C.UTF-8',PORT:String(port),DATABASE_URL:'',STAGING_TEST_ONLY:'false',GAME_BASE_PATH:'',PRIMALBOUND_DB_ENGINE:'postgres',...overrides}),
  stdio:['ignore','pipe','pipe'],
 });
 let log='';
 child.stdout.on('data',chunk=>{log+=chunk;});
 child.stderr.on('data',chunk=>{log+=chunk;});
 t.after(()=>{if(child.exitCode===null)child.kill('SIGTERM');});
 for(let i=0;i<50&&child.exitCode===null;i++){
  try{const response=await fetch('http://127.0.0.1:'+port+'/api/health');if(response.ok)return port;}catch{}
  await delay(100);
 }
 throw Error('Player-count server did not start: '+log.slice(-400));
}
function ask(port,actor,header=actor?.id){
 return fetch('http://127.0.0.1:'+port+'/api/admin/player-counts',{headers:{
  ...(actor?{cookie:ACCOUNT_COOKIE+'='+actor.token}:{}),
  ...(header!==undefined?{'x-primalbound-account':header}:{}),
 }});
}

test('unconfigured account storage returns a clean 404 and the analytics CSP',async t=>{
 const port=await startServer(t,{});
 const response=await ask(port,null,undefined);
 assert.equal(response.status,404);
 assert.deepEqual(await response.json(),{enabled:false});
 const policy=response.headers.get('content-security-policy');
 assert.ok(policy.includes("script-src 'self' https://static.cloudflareinsights.com;"));
 assert.ok(policy.includes("connect-src 'self' https://cloudflareinsights.com;"));
 assert.equal(policy.includes('google-analytics'),false);
});

test('the live server counts a gift administrator and refuses everyone else',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'pb-player-counts-live-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const pool=openSqlitePool(path.join(root,'primalbound-cloud','primalbound.sqlite'));
 const now=Date.now(),day=DAY;
 const admin={id:randomUUID(),username:'CountOwner',token:newSessionToken()};
 const player={id:randomUUID(),username:'CountPlayer',token:newSessionToken()};
 const dormant={id:randomUUID(),username:'DormantOne',token:newSessionToken()};
 const db=pool.raw;
 for(const person of [admin,player])user(db,person,now);
 user(db,dormant,now-40*day);
 save(db,admin.id,now);
 save(db,dormant.id,now-40*day);
 history(db,dormant.id,now-2*day,1);
 db.prepare('INSERT INTO pb_save_devices(user_id,device_id,label,last_revision,last_synced_at,sync_state) VALUES(?,?,?,?,?,?)')
  .run(dormant.id,'tent','Field tent',1,iso(now),'synced');
 for(const person of [admin,player])db.prepare('INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').run(hashSession(person.token),person.id,iso(now+7*day));
 session(db,dormant.id,now-day,'expired');
 db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
 await pool.end();
 const port=await startServer(t,{
  PRIMALBOUND_DB_ENGINE:'sqlite',PRIMALBOUND_DATA_ROOT:root,
  PRIMALBOUND_GRANT_ADMIN_ENABLED:'true',PRIMALBOUND_GRANT_ADMINS:'',PRIMALBOUND_GRANT_ADMIN_USERNAMES:admin.username,
 });
 const allowed=await ask(port,admin);
 assert.equal(allowed.status,200,await allowed.clone().text());
 const body=await allowed.json();
 assert.deepEqual(body,{
  accounts:{total:3,last24h:2,last7d:2,last30d:2},
  activeAccounts:{last24h:1,last7d:2,last30d:2},
  unexpiredSessions:2,
  excludingYou:{
   accounts:{total:2,last24h:1,last7d:1,last30d:1},
   activeAccounts:{last24h:0,last7d:1,last30d:1},
   unexpiredSessions:1,
  },
 });
 assertCountsOnly(body,[admin.username,admin.id,player.username,player.id,dormant.username,dormant.id]);
 assert.equal((await ask(port,player)).status,403);
 assert.equal((await ask(port,null,undefined)).status,401);
 assert.equal((await ask(port,admin,player.id)).status,409);
 assert.equal((await allowed).headers.get('cache-control'),'no-store');
});
