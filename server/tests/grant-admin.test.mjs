import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {Readable} from 'node:stream';
import {spawn as spawnProcess} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {initializeGrantAdministration,GrantAdminStore} from '../grant-admin-store.mjs';
import {GrantAdminService} from '../grant-admin-service.mjs';
import {grantAdminRoutes} from '../grant-admin-routes.mjs';
import {resolveGrantAdministrators,sealGrantAdministratorUsernames} from '../grant-admin-permissions.mjs';
import {applyGrantToSave} from '../grant-apply.mjs';
import {grantCaps} from '../grant-admin-rules.mjs';
import {validateCloudSave} from '../account-core.mjs';
import {persistCloudSave} from '../cloud-save-store.mjs';
import {newSave} from '../../web/src/game.js';
import {packGear} from '../../web/src/gearSaveEncoding.js';
import {decodeSave} from '../../web/src/saveEncoding.js';
import {inventoryCapacity} from '../../web/src/facilityState.js';

const ADMIN={id:'11111111-1111-4111-8111-111111111111',username:'GiftOwner'};
const PLAYER={id:'33333333-3333-4333-8333-333333333333',username:'GiftPlayer'};
const LATER={id:'44444444-4444-4444-8444-444444444444',username:'LaterPlayer'};
const giftBody=(extra={})=>({reason:'Database loss compensation for returning explorers',target:{type:'player',username:PLAYER.username},currencies:{bones:25},gear:[],level:1,...extra});

async function fixture(t,{usernames=ADMIN.username,ids='',users=[ADMIN,PLAYER],saveFor=[PLAYER.id]}={}){
 const directory=await mkdtemp(path.join(tmpdir(),'pb-grants-'));
 const pool=openSqlitePool(path.join(directory,'grants.sqlite'));
 await initializeGrantAdministration(pool);
 const service=new GrantAdminService(new GrantAdminStore(pool),{pool,ids,usernames});
 t.after(async()=>{await pool.end();await rm(directory,{recursive:true,force:true});});
 for(const user of users){
  await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4)',[user.id,user.username,user.username.toLowerCase(),'fixture-only']);
  if(saveFor.includes(user.id))await persistCloudSave(pool,user.id,0,newSave(1));
 }
 await service.seal();
 return {pool,service,definitions:()=>pool.raw.prepare('SELECT * FROM pb_grant_definitions').all(),receipts:()=>pool.raw.prepare('SELECT * FROM pb_grant_receipts ORDER BY created_at,id').all()};
}
async function preview(service,body=giftBody(),actor=ADMIN){return service.preview(actor,body);}
async function grant(service,body,actor=ADMIN){
 const reviewed=await preview(service,body,actor);
 return service.commit(actor,{requestId:randomUUID(),previewId:reviewed.previewId,grant:reviewed.grant},[reviewed.grant.target.type]);
}
const rejected=(fn,status,pattern)=>assert.rejects(fn,error=>error.status===status&&(!pattern||pattern.test(error.message)));

test('gift caps use the documented defaults and ignore invalid env overrides',()=>{
 const caps=grantCaps({});
 assert.deepEqual({bones:caps.bones,essence:caps.essence,shards:caps.shards,herbs:caps.herbs,stones:caps.stones,insight:caps.insight,tonics:caps.tonics,gear:caps.gear,level:caps.level},{bones:100000,essence:500,shards:500,herbs:5000,stones:5000,insight:200,tonics:50,gear:20,level:10});
 assert.equal(grantCaps({PRIMALBOUND_GRANT_CAP_BONES:'50'}).bones,50);
 assert.equal(grantCaps({PRIMALBOUND_GRANT_CAP_BONES:'0',PRIMALBOUND_GRANT_CAP_GEAR_LEVEL:'99'}).bones,100000);
 assert.equal(grantCaps({PRIMALBOUND_GRANT_CAP_GEAR_LEVEL:'4'}).level,4);
});

test('a username missing at startup stays unbound after signup, without waiting for a signed-in lookup',async t=>{
 const directory=await mkdtemp(path.join(tmpdir(),'pb-grant-lazy-'));
 const pool=openSqlitePool(path.join(directory,'lazy.sqlite'));
 t.after(async()=>{await pool.end();await rm(directory,{recursive:true,force:true});});
 await initializeGrantAdministration(pool);
 await sealGrantAdministratorUsernames(pool,{usernames:'FutureAdmin'});
 await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4)',[ADMIN.id,'FutureAdmin','futureadmin','fixture-only']);
 assert.deepEqual(await resolveGrantAdministrators(pool,{usernames:'FutureAdmin',ids:'not-a-uuid'}),[]);
 const restarted=new GrantAdminService(new GrantAdminStore(pool),{pool,usernames:'FutureAdmin'});
 await restarted.seal();
 assert.equal((await restarted.status(ADMIN)).authorized,false);
 const ready=await mkdtemp(path.join(tmpdir(),'pb-grant-ready-'));
 const readyPool=openSqlitePool(path.join(ready,'ready.sqlite'));
 t.after(async()=>{await readyPool.end();await rm(ready,{recursive:true,force:true});});
 await initializeGrantAdministration(readyPool);
 await readyPool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4)',[ADMIN.id,'FutureAdmin','futureadmin','fixture-only']);
 await sealGrantAdministratorUsernames(readyPool,{usernames:' futureadmin '});
 assert.deepEqual(await resolveGrantAdministrators(readyPool,{usernames:' futureadmin '}),[ADMIN.id]);
});

test('preview stores nothing and commit is idempotent for one player',async t=>{
 const f=await fixture(t);
 const reviewed=await preview(f.service);
 assert.equal(f.definitions().length,0);
 assert.equal(reviewed.summary.players,1);
 assert.equal(reviewed.grant.currencies.bones,25);
 await rejected(()=>f.service.commit(ADMIN,{requestId:randomUUID(),grant:reviewed.grant},['player']),400);
 const requestId=randomUUID();
 const first=await f.service.commit(ADMIN,{requestId,previewId:reviewed.previewId,grant:reviewed.grant},['player']);
 const second=await f.service.commit(ADMIN,{requestId,previewId:reviewed.previewId,grant:reviewed.grant},['player']);
 assert.equal(first.replayed,false);assert.equal(second.replayed,true);
 assert.equal(f.definitions().length,1);assert.equal(f.receipts().length,1);
 assert.equal(f.receipts()[0].status,'pending');
 await rejected(()=>f.service.commit(ADMIN,{requestId,previewId:reviewed.previewId,grant:{...reviewed.grant,currencies:{bones:30}}},['player']),409);
});

test('caps, unknown gear, excluded fields and a missing preview are refused',async t=>{
 const f=await fixture(t);
 await rejected(()=>preview(f.service,giftBody({currencies:{bones:100001}})),400,/cap/);
 await rejected(()=>preview(f.service,giftBody({currencies:{bones:1},gear:[{baseId:'not-a-real-fang',count:1}]})),400,/Unknown gear/);
 await rejected(()=>preview(f.service,giftBody({currencies:{stamina:1,bones:1}})),400,/stamina/);
 await rejected(()=>preview(f.service,giftBody({gear:[{baseId:'flint-fangs',count:21}]})),400,/20/);
 await rejected(()=>preview(f.service,giftBody({level:11,gear:[{baseId:'flint-fangs',count:1}]})),400,/level/);
 await rejected(()=>preview(f.service,giftBody({target:{type:'campaign'}})),400,/cutoff/);
 await rejected(()=>preview(f.service,{reason:'nope'}),400);
 assert.equal(f.definitions().length,0);
});

test('claim applies a matching revision once, archives it, and replays the same request',async t=>{
 const f=await fixture(t);
 const granted=await grant(f.service);
 const receipt=f.receipts()[0];
 const requestId=randomUUID();
 const claimed=await f.service.claim(PLAYER,{grantIds:[receipt.id],revision:1,requestId});
 assert.equal(claimed.replayed,false);assert.equal(claimed.revision,2);
 assert.equal(validateCloudSave(claimed.save),null);
 assert.equal(claimed.save.bones,newSave(1).bones+25);
 assert.equal(claimed.save.version,newSave(1).version);
 const again=await f.service.claim(PLAYER,{grantIds:[receipt.id],revision:2,requestId});
 assert.equal(again.replayed,true);assert.equal(again.save.bones,claimed.save.bones);
 assert.equal(f.receipts()[0].status,'claimed');
 const recovered=await f.service.claim(PLAYER,{grantIds:[receipt.id],revision:1,requestId:randomUUID()});
 assert.equal(recovered.replayed,true);assert.equal(recovered.save.bones,claimed.save.bones);
 const history=f.pool.raw.prepare('SELECT revision FROM pb_save_history WHERE user_id=?').all(PLAYER.id);
 assert.ok(history.some(row=>row.revision===1));
});

test('a stale revision and a missing cloud save leave the gift pending',async t=>{
 const f=await fixture(t);
 const granted=await grant(f.service);
 const receipt=f.receipts()[0];
 await rejected(()=>f.service.claim(PLAYER,{grantIds:[receipt.id],revision:9,requestId:randomUUID()}),409,/stays pending/);
 assert.equal(f.receipts()[0].status,'pending');
 assert.equal((await f.pool.query('SELECT revision,save_data FROM pb_saves WHERE user_id=$1',[PLAYER.id])).rows[0].revision,1);
 const bare=await fixture(t,{saveFor:[]});
 const bareGrant=await grant(bare.service);
 await rejected(()=>bare.service.claim(PLAYER,{grantIds:[bare.receipts()[0].id],revision:1,requestId:randomUUID()}),409,/Upload a cloud save/);
 assert.equal(bare.receipts()[0].status,'pending');
 assert.equal(granted.grant.id.length,36);assert.equal(bareGrant.grant.pending,1);
});

test('a full bag reports the missing slots and does not consume the gift',async t=>{
 const f=await fixture(t);
 const row=f.pool.raw.prepare('SELECT save_data,revision FROM pb_saves WHERE user_id=?').get(PLAYER.id);
 const save=JSON.parse(row.save_data);
 const room=inventoryCapacity(save)-save.inventory.items.length;
 const items=save.inventory.items.slice();
 for(let i=0;i<room;i++)items.push({uid:'full-'+i,baseId:'flint-fangs',level:1,obtainedAt:1});
 save.inventory={...save.inventory,items};
 assert.equal(validateCloudSave(save),null);
 await persistCloudSave(f.pool,PLAYER.id,row.revision,save);
 await grant(f.service,giftBody({currencies:{},gear:[{baseId:'flint-fangs',count:2}]}));
 const receipt=f.receipts().find(item=>item.status==='pending');
 await rejected(()=>f.service.claim(PLAYER,{grantIds:[receipt.id],revision:2,requestId:randomUUID()}),409,/2 more slots/);
 assert.equal(f.receipts().find(item=>item.id===receipt.id).status,'pending');
});

test('the daily operator cap refuses the whole gift',async t=>{
 const f=await fixture(t);
 f.service.caps=()=>({...grantCaps({}),daily:1});
 await rejected(()=>grant(f.service,{reason:'Too many gifts for one operator today',target:{type:'all'},currencies:{bones:1},gear:[],level:1}),409,/daily operator cap/);
 assert.equal(f.definitions().length,0);
 assert.equal(f.receipts().length,0);
});

test('grant-all reaches current accounts only, and a campaign also enrols a later signup before the cutoff',async t=>{
 const all=await fixture(t);
 const granted=await grant(all.service,{reason:'Replace lost currencies for every current account',target:{type:'all'},currencies:{essence:2},gear:[],level:1});
 assert.equal(granted.grant.recipients,2);
 await all.pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4)',[LATER.id,LATER.username,LATER.username.toLowerCase(),'fixture-only']);
 assert.equal((await all.service.pending(LATER)).pending.length,0);
 const campaign=await fixture(t);
 const cutoff=new Date(Date.now()+86400000).toISOString();
 await grant(campaign.service,{reason:'Compensation for accounts created before recovery day',target:{type:'campaign',cutoff},currencies:{shards:3},gear:[],level:1});
 await campaign.pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4)',[LATER.id,LATER.username,LATER.username.toLowerCase(),'fixture-only']);
 const enrolled=(await campaign.service.pending(LATER)).pending;
 assert.equal(enrolled.length,1);assert.equal(enrolled[0].currencies.shards,3);
 const closed=await fixture(t);
 await grant(closed.service,{reason:'Compensation window already closed before new accounts',target:{type:'campaign',cutoff:new Date(Date.now()-86400000).toISOString()},currencies:{shards:1},gear:[],level:1});
 await closed.pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4)',[LATER.id,LATER.username,LATER.username.toLowerCase(),'fixture-only']);
 assert.equal((await closed.service.pending(LATER)).pending.length,0);
 assert.equal(closed.receipts().length,0);
});

test('keep this device replaces the cloud save and leaves the unclaimed gift pending',async t=>{
 const f=await fixture(t);
 await grant(f.service,giftBody({currencies:{bones:40}}));
 const kept=newSave(1);kept.bones=80;
 const saved=await persistCloudSave(f.pool,PLAYER.id,1,kept);
 assert.equal(saved.revision,2);
 assert.equal(f.receipts()[0].status,'pending');
 const claimed=await f.service.claim(PLAYER,{grantIds:[f.receipts()[0].id],revision:2,requestId:randomUUID()});
 assert.equal(claimed.save.bones,120);
 assert.equal(validateCloudSave(claimed.save),null);
 assert.equal(f.receipts()[0].status,'claimed');
});

test('packed gear bags gain new levelled pieces without a format bump or discovery change',()=>{
 const original=newSave(1);
 const packed=packGear(original);
 assert.ok(packed);assert.equal(packed.inventory.items[0],'g1');
 original.inventory=packed.inventory;original.equipmentBuilds=packed.equipmentBuilds;original.saveEncoding=4;
 const before=JSON.stringify(decodeSave(JSON.parse(JSON.stringify(original))).operations);
 const applied=applyGrantToSave(original,{currencies:{bones:5,herbs:2,stones:3,insight:1,tonics:1},gear:[{baseId:'flint-fangs',count:1}],level:10},50);
 assert.equal(applied.ok,true,applied.message);
 assert.equal(validateCloudSave(applied.save),null);
 assert.equal(applied.save.version,original.version);
 const plain=applied.save.saveEncoding?decodeSave(JSON.parse(JSON.stringify(applied.save))):applied.save;
 assert.equal(JSON.stringify(plain.operations),before);
 assert.equal(plain.bones,newSave(1).bones+5);
 assert.equal(plain.idle.herbs,2);assert.equal(plain.idle.stones,3);assert.equal(plain.idle.claws,0);assert.equal(plain.idle.guard,0);
 assert.equal(plain.researchArchive.insight,1);assert.equal(plain.workshop.tonics,1);
 const added=plain.inventory.items.find(item=>item.uid===applied.added[0]);
 assert.equal(added.baseId,'flint-fangs');assert.equal(added.level,10);
 assert.equal(plain.stamina.bank,original.stamina?decodeSave(JSON.parse(JSON.stringify({...original}))).stamina.bank:plain.stamina.bank);
});

function request(handler,route,{method='GET',actor=ADMIN,payload,headers={}}={}){
 const req=Readable.from(payload===undefined?[]:[Buffer.from(typeof payload==='string'?payload:JSON.stringify(payload))]);
 req.method=method;req.url=route;req.socket={remoteAddress:'127.0.0.1'};
 req.headers={host:'primalbound.test',...(actor?{cookie:'session='+actor.id,'x-primalbound-account':actor.id}:{}),
  ...(method==='POST'?{'content-type':'application/json',origin:'https://primalbound.test','x-primalbound-grant-admin':'1'}:{}),...headers};
 let status,data;
 const res={writeHead(code){status=code;},end(text){data=JSON.parse(text);}};
 return handler(req,res,route.split('?')[0]).then(()=>({status,data}));
}
const routes=(service,options={})=>grantAdminRoutes({service,authenticate:async req=>[ADMIN,PLAYER,LATER].find(user=>req.headers.cookie==='session='+user.id)||null,enabled:true,healthy:()=>true,...options});

test('HTTP auth refuses a disabled flag, a signed-out caller, another account, and a foreign origin',async t=>{
 const f=await fixture(t);
 const off=grantAdminRoutes({service:f.service,authenticate:async()=>ADMIN,enabled:false,healthy:()=>true});
 assert.deepEqual((await request(off,'/api/grant-admin/status')).data,{enabled:false,authorized:false,accountId:null});
 assert.equal((await request(off,'/api/grant-admin/catalogue')).status,503);
 assert.deepEqual((await request(off,'/api/grants/pending')).data,{enabled:false,pending:[]});
 const handler=routes(f.service);
 assert.equal((await request(handler,'/api/grant-admin/catalogue',{actor:null})).status,401);
 assert.equal((await request(handler,'/api/grant-admin/catalogue',{actor:PLAYER})).status,403);
 assert.equal((await request(handler,'/api/grant-admin/preview',{method:'POST',headers:{origin:'https://elsewhere.example'},payload:giftBody()})).status,403);
 assert.equal((await request(handler,'/api/grant-admin/status',{actor:PLAYER})).data.authorized,false);
 assert.equal((await request(handler,'/api/grant-admin/status')).data.authorized,true);
 assert.equal(f.definitions().length,0);
 const limited=routes(f.service,{writeLimit:1});
 assert.equal((await request(limited,'/api/grant-admin/preview',{method:'POST',payload:giftBody()})).status,200);
 assert.equal((await request(limited,'/api/grant-admin/preview',{method:'POST',payload:giftBody()})).status,429);
 assert.equal(f.definitions().length,0);
});

test('the gift service boots while the allowlist username is still missing',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'pb-grant-boot-'));
 const port=25000+Math.floor(Math.random()*10000);
 const child=spawnProcess(process.execPath,['index.mjs'],{cwd:new URL('../',import.meta.url),env:{
  PATH:process.env.PATH,LANG:'C.UTF-8',PORT:String(port),PRIMALBOUND_DB_ENGINE:'sqlite',PRIMALBOUND_DATA_ROOT:root,
  DATABASE_URL:'',STAGING_TEST_ONLY:'false',GAME_BASE_PATH:'',PRIMALBOUND_BACKUP_BUCKET:'',PRIMALBOUND_BACKUP_REGION:'',PRIMALBOUND_BACKUP_KEY:'',
  PRIMALBOUND_COMMUNITY_ENABLED:'false',PRIMALBOUND_EVENT_ADMIN_ENABLED:'false',
  PRIMALBOUND_GRANT_ADMIN_ENABLED:'true',PRIMALBOUND_GRANT_ADMINS:'',PRIMALBOUND_GRANT_ADMIN_USERNAMES:'MissingGiftAdmin'
 },stdio:['ignore','pipe','pipe']});
 let log='';child.stdout.on('data',chunk=>log+=chunk);child.stderr.on('data',chunk=>log+=chunk);
 t.after(async()=>{if(child.exitCode===null)child.kill('SIGTERM');await delay(100);await rm(root,{recursive:true,force:true});});
 let ready=false;
 for(let i=0;i<40&&child.exitCode===null;i++){
  try{const response=await fetch('http://127.0.0.1:'+port+'/api/health');if(response.ok){ready=true;break;}}catch{}
  await delay(100);
 }
 assert.equal(ready,true,'Gift admin should boot before the allowlist account exists: '+log);
 const status=await fetch('http://127.0.0.1:'+port+'/api/grant-admin/status').then(response=>response.json());
 assert.equal(status.enabled,false);
 assert.equal(child.exitCode,null);
});
