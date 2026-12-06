import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {dungeonFixture} from './helpers/shared-dungeon-fixture.mjs';
import {CommunityService} from '../community-service.mjs';
import {ROUND_MS,stepDungeon,stackCount,CAPACITY,MAX_ROUNDS} from '../shared-dungeon-rules.mjs';
const reject=(p,status)=>assert.rejects(p,e=>e.status===status);
async function transfer(e,user,item,quantity,direction){const d=await e.read(user);return e.act(user,'lodge.transfer',{revision:d.pack.revision,explorerRevision:d.explorer.revision,item,quantity,direction});}
async function upgrade(e,facility='workshop'){const d=await e.read();return e.act('alice','lodge.upgrade',{revision:d.pack.revision,facility});}
async function craft(e,user,recipe,shared){const d=await e.read(user);return e.act(user,'lodge.craft',{revision:d.pack.revision,explorerRevision:d.explorer.revision,recipe,shared});}
async function seed(e,kind,key,edit){return e.store.transaction(async tx=>{const value=await tx.get(kind,key);edit(value);return tx.put(kind,key,value,kind==='expedition-explorer'?key:'',kind==='lodge'?key:'',e.now());});}

test('real two-player shared run awards separate personal and clan rewards once and never writes solo saves',async t=>{
 const e=await dungeonFixture(t),id=await e.prepare(),before=await e.read();assert.equal(before.pack.credits,0);await e.start();const done=await e.finish();assert.equal(done.run.status,'won');assert.equal(done.run.cleared,3);assert.equal(done.pack.credits,10);assert.equal(done.pack.earned,10);assert.equal(done.pack.items.ironroot,6);assert.equal(done.explorer.items.ironroot,3);assert.equal(done.explorer.xp,3);assert.equal((await e.read('bob')).explorer.xp,3);
 await e.act('bob','dungeon.sync',{id});assert.equal((await e.read()).pack.credits,10);
 for(const user of ['alice','bob']){const row=(await e.pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',[user])).rows[0];assert.equal(row.revision,1);assert.deepEqual(row.save_data,e.originals[user]);}
});
test('three companions act on the same health pool and Guardian can absorb attacks for allies',async t=>{
 const e=await dungeonFixture(t);await e.join('charlie');await e.register('charlie');const id=await e.prepare('dangerous',['alice','bob','charlie']);await e.start();let d=await e.read('bob');await e.act('bob','dungeon.order',{id,revision:d.run.revision,order:'guard'});d=await e.read('alice');const previous=d.run.enemyHp;e.tick(ROUND_MS);await e.act('alice','dungeon.sync',{id});d=await e.read();assert.equal(d.run.round,1);assert.ok(d.run.enemyHp<previous);assert.equal(d.run.log[0].events.filter(x=>/counter|assault|scout|guard/.test(x)).length>=3,true);assert.ok(d.run.log[0].events.some(x=>x.includes('guarding allies')));
});
test('lodge construction is funded by actual shared rewards and enables a useful next-run recipe',async t=>{
 const e=await dungeonFixture(t);await e.prepare();await e.start();await e.finish();await upgrade(e);const d=await e.read();assert.equal(d.pack.workshop,1);assert.equal(d.pack.credits,0);assert.equal(d.pack.earned,10);await craft(e,'alice','rations',false);assert.equal((await e.read()).explorer.items.rations,2);await e.prepare();let ready=await e.read();await e.act('alice','dungeon.ready',{id:ready.run.id,revision:ready.run.revision,behaviour:'guardian',rations:2,tonic:0});await e.start();ready=await e.read();assert.equal(ready.explorer.items.rations,0);assert.equal(ready.run.party.find(p=>p.me).maxHp,150);
});
test('untrusted solo power and inventory cannot fund or strengthen co-op',async t=>{
 const e=await dungeonFixture(t);const raw=structuredClone(e.originals.alice);raw.dinos[0].atk=999999;raw.bones=999999;raw.inventory.items.push({uid:'invented',baseId:'starter-weapon',level:999});await e.pool.query('UPDATE pb_saves SET save_data=$3,revision=revision+1,updated_at=now() WHERE user_id=$1 AND revision=$2 RETURNING revision,updated_at',['alice',1,JSON.stringify(raw)]);await e.register('alice');const d=await e.read();assert.equal(d.explorer.attack,18);assert.equal(d.explorer.items.ironroot,0);await reject(transfer(e,'alice','ironroot',1,'deposit'),409);
});
for(const bad of [0,-1,1.5,1001,'1',null])test('invalid transfer amount fails atomically '+bad,async t=>{const e=await dungeonFixture(t),d=await e.read();await reject(e.act('alice','lodge.transfer',{revision:d.pack.revision,explorerRevision:d.explorer.revision,item:'ironroot',quantity:bad,direction:'deposit'}),400);assert.equal((await e.read()).pack.credits,0);});
test('neither another actor nor extra authority/reward fields can manufacture shared rewards',async t=>{
 const e=await dungeonFixture(t);await reject(e.act('outsider','lodge.upgrade',{revision:0,facility:'workshop'}),403);await reject(e.act('alice','dungeon.create',{route:'safe',reward:1000}),400);await reject(e.act('alice','lodge.companion',{revision:1,sourceId:'rex',attack:1000}),400);
 const id=await e.prepare();await reject(e.act('outsider','dungeon.sync',{id}),403);assert.equal((await e.read()).run.status,'lobby');
});
test('two or three ready current members required; invitation or officer permission cannot spend another bag',async t=>{
 const e=await dungeonFixture(t);await e.act('alice','dungeon.create',{route:'safe'});let d=await e.read();await reject(e.start(),409);await e.act('bob','dungeon.join',{id:d.run.id,revision:d.run.revision});await reject(e.start(),409);d=await e.read('bob');await reject(e.act('alice','dungeon.ready',{id:d.run.id,revision:d.run.revision,behaviour:'balanced',rations:0,tonic:0,user:'bob'}),400);
});
test('start rolls back ALL charges when a ready member no longer owns approved supplies',async t=>{
 const e=await dungeonFixture(t);await e.prepare();for(const u of ['alice','bob'])await seed(e,'expedition-explorer',u,v=>v.items.rations=1);
 for(const u of ['alice','bob']){const d=await e.read(u);await e.act(u,'dungeon.ready',{id:d.run.id,revision:d.run.revision,behaviour:'balanced',rations:1,tonic:0});}
 await seed(e,'expedition-explorer','bob',v=>v.items.rations=0);await reject(e.start(),409);const d=await e.read();assert.equal(d.explorer.items.rations,1);assert.equal(d.run.status,'lobby');
});
test('concurrent withdrawals use current vault and personal revisions; total item ownership is conserved',async t=>{
 const e=await dungeonFixture(t);await e.prepare();await e.start();await e.finish();const d=await e.read();const payload={revision:d.pack.revision,explorerRevision:d.explorer.revision,item:'ironroot',quantity:4,direction:'withdraw'};
 const attempts=await Promise.allSettled([e.act('alice','lodge.transfer',payload),e.act('alice','lodge.transfer',payload)]);assert.equal(attempts.filter(x=>x.status==='fulfilled').length,1);const result=await e.read();assert.equal(result.pack.items.ironroot+result.explorer.items.ironroot,9);
});
test('duplicate request keys replay once; changing terms under the same key fails even after restart',async t=>{
 const e=await dungeonFixture(t);await e.prepare();await e.start();await e.finish();const d=await e.read(),requestId=randomUUID(),payload={revision:d.pack.revision,explorerRevision:d.explorer.revision,item:'ironroot',quantity:1,direction:'deposit'};await e.act('alice','lodge.transfer',payload,requestId);const restarted=new CommunityService(e.store,{now:e.now});const res=await restarted.mutate({id:'alice'},{requestId,action:'lodge.transfer',payload});assert.equal(res.replayed,true);assert.equal((await e.read()).pack.items.ironroot,7);await reject(restarted.mutate({id:'alice'},{requestId,action:'lodge.transfer',payload:{...payload,quantity:2}}),409);
});
test('officer invitations do not imply treasury authority; explicit quartermaster permission revokes immediately',async t=>{
 const e=await dungeonFixture(t);await e.prepare();await e.start();await e.finish();let s=await e.state(),member=s.pack.roster.find(x=>!x.me);await e.act('alice','pack.member',{revision:s.pack.revision,memberId:member.id,operation:'promote'});let d=await e.read('bob');await reject(e.act('bob','lodge.upgrade',{revision:d.pack.revision,facility:'workshop'}),403);await e.act('alice','lodge.quartermaster',{revision:d.pack.revision,memberId:member.id,enabled:true});d=await e.read('bob');const stale=d.pack.revision;await e.act('alice','lodge.quartermaster',{revision:stale,memberId:member.id,enabled:false});d=await e.read('bob');await reject(e.act('bob','lodge.upgrade',{revision:d.pack.revision,facility:'workshop'}),403);
});
test('common supply allowance is bounded and material reserves stay protected',async t=>{
 const e=await dungeonFixture(t);await e.prepare();const id=(await e.read()).pack.id;await seed(e,'lodge',id,v=>{v.items.rations=10;v.items.ironroot=10;});await transfer(e,'bob','rations',4,'withdraw');await reject(transfer(e,'bob','rations',1,'withdraw'),409);await reject(transfer(e,'bob','ironroot',1,'withdraw'),403);assert.equal((await e.read()).pack.items.rations,6);
});
test('full vault rewards enter protected overflow; expanding and collecting never loses or repeats them',async t=>{
 const e=await dungeonFixture(t);await e.prepare();const id=(await e.read()).pack.id;await seed(e,'lodge',id,v=>v.items.tonic=240);await e.start();let d=await e.finish();assert.equal(d.pack.used,24);assert.equal(d.pack.overflow.ironroot,6);await reject(e.act('alice','lodge.overflow',{revision:d.pack.revision,item:'ironroot'}),409);
 await seed(e,'lodge',id,v=>v.storehouse=1);d=await e.read();await e.act('alice','lodge.overflow',{revision:d.pack.revision,item:'ironroot'});d=await e.read();assert.equal(d.pack.items.ironroot,6);assert.equal(d.pack.overflow.ironroot,0);await reject(e.act('alice','lodge.overflow',{revision:d.pack.revision,item:'ironroot'}),409);
});
test('full vault donation rolls back and does not delete personal items',async t=>{
 const e=await dungeonFixture(t);await e.prepare();await e.start();await e.finish();const d=await e.read();await seed(e,'lodge',d.pack.id,v=>{v.items={ironroot:0,stone:0,rations:0,tonic:240};});await reject(transfer(e,'alice','ironroot',1,'deposit'),409);assert.equal((await e.read()).explorer.items.ironroot,3);
});
test('a kicked participant keeps earned entitlement but cannot issue orders or reuse a frozen membership',async t=>{
 const e=await dungeonFixture(t),id=await e.prepare();await e.start();let s=await e.state();await e.act('alice','pack.member',{revision:s.pack.revision,memberId:s.pack.roster.find(x=>!x.me).id,operation:'remove'});let d=await e.read('bob');assert.equal(d.pack,null);assert.equal(d.run.party.find(x=>x.me).departed,true);await reject(e.act('bob','dungeon.order',{id,revision:d.run.revision,order:'assault'}),403);e.tick(10*60000);await e.act('bob','dungeon.sync',{id});assert.equal((await e.read('bob')).explorer.xp,3);await e.join('bob');d=await e.read('bob');await reject(e.act('bob','dungeon.order',{id,revision:d.run.revision,order:'assault'}),409);
});
test('active runs cannot be cancelled to steal another ready player rewards; pack dissolution is gated',async t=>{
 const e=await dungeonFixture(t),id=await e.prepare();await e.start();let d=await e.read();await reject(e.act('alice','dungeon.cancel',{id,revision:d.run.revision}),409);let s=await e.state();await reject(e.act('alice','pack.dissolve',{revision:s.pack.revision,confirmName:s.pack.name}),409);await e.finish();s=await e.state();await e.act('alice','pack.dissolve',{revision:s.pack.revision,confirmName:s.pack.name});assert.equal((await e.read('bob')).explorer.xp,3);
});
test('lobby expiration spends nothing and releases reservations on next sync',async t=>{const e=await dungeonFixture(t),id=await e.prepare();e.tick(31*60000);await reject(e.start(),409);await e.act('alice','dungeon.sync',{id});assert.equal((await e.read()).run.status,'cancelled');await e.register('alice');assert.equal((await e.read()).explorer.xp,0);});
test('offline catch-up equals one-round-at-a-time simulation and settles after a long absence',async t=>{
 const e=await dungeonFixture(t),id=await e.prepare();await e.start();const original=await e.store.transaction(tx=>tx.get('shared-dungeon',id));let expected=structuredClone(original);while(expected.status==='active')expected=stepDungeon(expected);e.tick(50*86400000);await e.act('bob','dungeon.sync',{id});const actual=await e.store.transaction(tx=>tx.get('shared-dungeon',id));assert.equal(actual.status,expected.status);assert.deepEqual(actual.party,expected.party);assert.deepEqual(actual.log,expected.log);assert.ok(actual.settled);
});
test('new shared run is visible even when a member has an older completed run',async t=>{const e=await dungeonFixture(t);await e.prepare();await e.start();await e.finish();const second=await e.act('alice','dungeon.create',{route:'safe'});assert.equal((await e.read('bob')).run.id,second.runId);});
test('loot earned before a terminal loss is kept once, without awarding complete-run treasury credit',async t=>{
 const e=await dungeonFixture(t),id=await e.prepare();await e.start();await seed(e,'shared-dungeon',id,r=>{r.room=1;r.cleared=1;r.party.forEach(p=>p.hp=1);r.orders=Object.fromEntries(r.party.map(p=>[p.memberId,'assault']));});e.tick(MAX_ROUNDS*ROUND_MS);await e.act('alice','dungeon.sync',{id});const d=await e.read();assert.equal(d.run.status,'lost');assert.equal(d.explorer.items.ironroot,d.run.cleared);assert.equal(d.pack.credits,0);await e.act('alice','dungeon.sync',{id});assert.equal((await e.read()).explorer.xp,d.run.cleared);
});
test('personal equipment is crafted once, uses personal materials, and does not permit mid-run stat switching',async t=>{
 const e=await dungeonFixture(t);await e.prepare();await e.start();await e.finish();await upgrade(e);await craft(e,'alice','charm',false);let d=await e.read();assert.equal(d.explorer.gear.charm,true);assert.equal(d.explorer.attack,20);await reject(craft(e,'alice','charm',false),409);await e.prepare();await reject(e.register('alice','tri'),409);await reject(craft(e,'bob','armour',false),409);
});
test('failed purchases, unknown recipes and unsupported currencies do not alter either wallet',async t=>{const e=await dungeonFixture(t),d=await e.read();await reject(upgrade(e),409);await reject(transfer(e,'alice','bones',10,'deposit'),400);await reject(e.act('alice','lodge.craft',{revision:0,explorerRevision:d.explorer.revision,recipe:'__proto__',shared:false}),400);assert.equal((await e.read()).pack.credits,0);});
test('current server deadline and revisions control tactical orders',async t=>{
 const e=await dungeonFixture(t),id=await e.prepare();await e.start();let d=await e.read();await e.act('alice','dungeon.order',{id,revision:d.run.revision,order:'guard'});await reject(e.act('bob','dungeon.order',{id,revision:d.run.revision,order:'scout'}),409);e.tick(ROUND_MS);d=await e.read();await reject(e.act('bob','dungeon.order',{id,revision:d.run.revision,order:'scout'}),409);await e.act('bob','dungeon.sync',{id});assert.equal((await e.read()).run.round,1);
});
test('state read is non-mutating, guests forbidden, and public projections never leak treasury data',async t=>{
 const e=await dungeonFixture(t),before=await e.read();await reject(e.service.read(null,'lodge'),401);assert.deepEqual(await e.read(),before);const directory=await e.service.read(null,'packs');assert.ok(!JSON.stringify(directory).includes('credits'));assert.ok(!JSON.stringify(directory).includes('items'));
});
test('vault uses ten-item stacks and earned storehouse levels expand capacity',()=>{assert.equal(stackCount({x:11,y:1,z:0}),3);assert.deepEqual(CAPACITY,[24,48,72,120]);});
test('two real completions pay for Storehouse capacity without spending reputation or ranking scores',async t=>{const e=await dungeonFixture(t);for(let i=0;i<2;i++){await e.prepare();await e.start();await e.finish();}await upgrade(e,'storehouse');const d=await e.read();assert.equal(d.pack.capacity,48);assert.equal(d.pack.credits,0);assert.equal(d.pack.earned,20);assert.deepEqual((await e.state()).pack.weeks,[]);});
test('rejoined membership cannot inherit quartermaster permissions',async t=>{const e=await dungeonFixture(t);await e.prepare();await e.start();await e.finish();let s=await e.state(),d=await e.read(),old=s.pack.roster.find(x=>!x.me);await e.act('alice','lodge.quartermaster',{revision:d.pack.revision,memberId:old.id,enabled:true});s=await e.state('bob');await e.act('bob','pack.leave',{revision:s.pack.revision});await e.join('bob');d=await e.read('bob');assert.equal(d.pack.canSpend,false);await reject(transfer(e,'bob','ironroot',1,'withdraw'),403);});
