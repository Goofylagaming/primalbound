import {resolveCommunityModerators} from '../community-moderators.mjs';
// Explicit CI-only real PostgreSQL integration. Never point this at a live database.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import net from 'node:net';import {once} from 'node:events';import {spawn} from 'node:child_process';import {setTimeout as delay} from 'node:timers/promises';import {randomUUID} from 'node:crypto';import {Pool} from 'pg';
import {initializeCommunity,CommunityStore} from '../community-store.mjs';import {CommunityService} from '../community-service.mjs';import {counter,DAY} from '../community-rules.mjs';import {newSessionToken,hashSession,ACCOUNT_COOKIE} from '../account-core.mjs';import {newSave} from '../../web/src/game.js';
import {serverTestEnv} from './helpers/server-test-env.mjs';
const connectionString=process.env.COMMUNITY_TEST_DATABASE_URL;
if(!connectionString)throw Error('Set the isolated COMMUNITY_TEST_DATABASE_URL explicitly.');const url=new URL(connectionString);
assert.ok(['postgres','127.0.0.1','localhost'].includes(url.hostname)&&url.pathname==='/primalbound_community_test','Refusing a non-test database');
const pool=new Pool({connectionString,max:5});await pool.query(fs.readFileSync(new URL('../schema.sql',import.meta.url),'utf8'));await initializeCommunity(pool);
const prefix=randomUUID().slice(0,8),names=['alice','bob','moderator'].map(()=>randomUUID()),store=new CommunityStore(pool);let clock=Date.now();const service=new CommunityService(store,{now:()=>clock,moderators:[names[2]]});
for(const name of names)await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES($1,$2,$3,$4)',[name,'u'+name.replaceAll('-','').slice(0,20),'u'+name.replaceAll('-','').slice(0,20),'test-only']);
const act=(user,action,payload,requestId=randomUUID())=>service.mutate({id:user},{requestId,action,payload});
const state=user=>service.read({id:user},'state');const a=names[0],b=names[1];
let packId,runId;
test('moderator username resolution uses existing accounts and rejects missing accounts',async()=>{
 const username='u'+names[2].replaceAll('-','').slice(0,20);
 assert.deepEqual(await resolveCommunityModerators(pool,{usernames:username.toUpperCase()}),[names[2]]);
 await assert.rejects(resolveCommunityModerators(pool,{usernames:'Missing'+prefix}),/exactly one existing account/);
});
test('PostgreSQL atomic membership uniqueness and rollback under concurrent mutations',async()=>{const p={name:'Postgres Explorers',tag:prefix.slice(0,6).toUpperCase(),description:'Test only',listed:true};const r=await Promise.allSettled([act(a,'pack.create',p),act(a,'pack.create',{...p,tag:prefix.slice(1,7).toUpperCase()})]);assert.equal(r.filter(x=>x.status==='fulfilled').length,1);packId=r.find(x=>x.status==='fulfilled').value.packId;assert.equal((await state(a)).pack.members,1);await assert.rejects(store.transaction(async tx=>{await tx.put('test-rollback',prefix,{value:1});throw Error('fail');}));assert.equal(await store.transaction(tx=>tx.get('test-rollback',prefix)),null);});
test('PostgreSQL invites, revisions and canonical profile snapshot use the account store',async()=>{const saved=newSave(clock);await pool.query('INSERT INTO pb_saves(user_id,save_data) VALUES($1,$2)',[b,JSON.stringify(saved)]);const profile=await act(b,'profile.save',{revision:0,visibility:'public',fields:['collection'],displayName:'Test Explorer',bio:''});const p=(await state(a)).pack;const invite=await act(a,'pack.invite',{revision:p.revision,profileId:profile.profileId});await act(b,'invite.respond',{id:invite.inviteId,decision:'accept'});assert.equal((await state(a)).pack.members,2);assert.deepEqual((await pool.query('SELECT save_data FROM pb_saves WHERE user_id=$1',[b])).rows[0].save_data,saved);});
test('PostgreSQL complete co-op progression and duplicate settlement share one transaction',async()=>{let p=(await state(a)).pack;runId=(await act(a,'run.create',{revision:p.revision,mission:'rift-survey'})).runId;for(const user of [a,a,b,b]){await act(user,'attempt.start',{runId,formation:'balanced'});for(let n=0;n<20;n++){const attempt=(await state(user)).pack.runs[0].attempt;if(attempt.status==='won')break;clock+=1001;await act(user,'attempt.order',{id:attempt.id,revision:attempt.revision,order:counter(attempt.stance)});}}p=(await state(a)).pack;assert.equal(p.runs[0].status,'completed');assert.equal(p.weeks[0].score,70);const req=randomUUID();await act(a,'objective.claim',{week:p.weeks[0].week,index:0},req);await act(a,'objective.claim',{week:p.weeks[0].week,index:0},req);assert.equal((await state(a)).pack.weeks[0].score,100);});
test('real production server mounts community under the existing authenticated HTTPS-origin contract',async()=>{
 const socket=net.createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(r=>socket.close(r));
 const child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../',import.meta.url),env:serverTestEnv({PORT:String(port),GAME_BASE_PATH:'/web',DATABASE_URL:connectionString,PRIMALBOUND_DB_ENGINE:'postgres',STAGING_TEST_ONLY:'false',PRIMALBOUND_COMMUNITY_ENABLED:'true',PRIMALBOUND_COMMUNITY_MODERATORS:'',PRIMALBOUND_COMMUNITY_MODERATOR_USERNAMES:('u'+names[2].replaceAll('-','').slice(0,20)).toUpperCase()}),stdio:['ignore','pipe','pipe']});let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
 try{let ready=false;for(let i=0;i<100;i++){try{if((await fetch(`http://127.0.0.1:${port}/web/api/community/status`)).ok){ready=true;break;}}catch{}await delay(50);}assert.ok(ready,log);
  const token=newSessionToken();await pool.query("INSERT INTO pb_sessions(token_hash,user_id,expires_at) VALUES($1,$2,now()+interval '14 days')",[hashSession(token),a]);
  const origin=`https://127.0.0.1:${port}`,base=`http://127.0.0.1:${port}/web/api/community/`,headers={Cookie:ACCOUNT_COOKIE+'='+token,Origin:origin,'Content-Type':'application/json','X-Primalbound-Community':'1','X-Primalbound-Account':a};
  assert.equal((await (await fetch(base+'state',{headers})).json()).accountId,a);
  const response=await fetch(base+'action',{method:'POST',headers,body:JSON.stringify({requestId:randomUUID(),action:'profile.save',payload:{revision:0,visibility:'unlisted',fields:[],displayName:'HTTP Explorer',bio:''}})});assert.equal(response.status,200,await response.text());
  assert.equal((await fetch(base+'moderation',{headers})).status,403);assert.equal((await fetch(base+'action',{method:'POST',headers:{...headers,Origin:'https://foreign.example'},body:'{}'})).status,403);
 }finally{if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGTERM');await exited;}}
});
test.after(async()=>{await pool.end();});
