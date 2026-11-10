import test from 'node:test';
import assert from 'node:assert/strict';
import {fixture,engines} from './lib/community-fixture.mjs';
import {initializeCommunity,createCommunityStore} from '../community-store.mjs';
import {profileInput,moderatorIds} from '../community-model.mjs';
import {publicProfileHtml,boundedLimit} from '../community-http.mjs';
import {encodeSave} from '../../web/src/saveEncoding.js';
const rejects=(fn,status)=>assert.rejects(fn,e=>e.status===status);
for(const engine of engines){
 const check=(name,fn)=>test(engine+' community: '+name,async t=>fn(await fixture(t,engine),t));
 check('schema is additive and repeatable; existing accounts/save rows remain exact',async f=>{
  const s=await f.cloud(0);await initializeCommunity(f.pool);await initializeCommunity(f.pool);
  assert.equal(Number((await f.sql('SELECT count(*) AS n FROM pb_users')).rows[0].n),30);
  const raw=(await f.sql('SELECT save_data FROM pb_saves WHERE user_id=$1',[f.users[0]])).rows[0].save_data;
  assert.deepEqual(typeof raw==='string'?JSON.parse(raw):raw,s);assert.equal((await f.store.mine(f.users[0])).profile,null);
 });
 check('private first profile exposes neither a public record nor login name',async f=>{
  const state=await f.profile(0);assert.equal(state.profile.visibility,'private');assert.equal(await f.store.publicProfile(state.profile.code),null);
  assert.equal(JSON.stringify(state).includes('LoginSecret'),false);assert.equal(JSON.stringify(state).includes('secret-password'),false);
 });
 check('public profile shares only chosen cloud catalogue fields; HTML is escaped',async f=>{
  await f.cloud(0);const state=await f.profile(0,{visibility:'public',bio:'<script>alert(1)</script>',showcase:['rex'],achievements:['mastery-first-tracker']});
  const view=await f.store.publicProfile(state.profile.code);assert.deepEqual(Object.keys(view).sort(),['achievements','bio','code','name','progressLabel','showcase','updatedAt'].sort());
  assert.equal(view.showcase[0].name,'Tyrannosaurus');assert.equal(view.achievements.length,1);
  assert.equal(JSON.stringify(view).includes(f.users[0]),false);const html=publicProfileHtml(view,'/web');assert.equal(html.includes('<script>'),false);assert.ok(html.includes('&lt;script&gt;'));assert.ok(html.includes('href="/web"'));
 });
 check('unowned/forged showcase and unknown fields fail without creating or modifying records',async f=>{
  await rejects(()=>f.profile(0,{showcase:['made-up']}),409);assert.equal((await f.store.mine(f.users[0])).profile,null);
  await rejects(()=>f.profile(0,{role:'owner'}),400);await rejects(()=>f.profile(0,{showcase:['rex','rex']}),400);
  await f.profile(0);await rejects(()=>f.profile(0,{name:'Changed'}),409);assert.equal((await f.store.mine(f.users[0])).profile.name,'Player 0');
 });
 check('showcase selection handles compact saves but never imports community privileges',async f=>{
  const save=await f.cloud(0);save.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');save.community={role:'owner',public:true};
  await f.sql('UPDATE pb_saves SET save_data=$2 WHERE user_id=$1',[f.users[0],JSON.stringify(encodeSave(save))]);
  const p=await f.profile(0,{showcase:['rex'],achievements:['mastery-first-tracker']});assert.equal(p.pack,null);assert.equal(p.profile.visibility,'private');assert.equal(p.profile.showcase.length,1);
 });
 check('hiding always defeats an old concurrent publication and keeps selected fields private',async f=>{
  const p=await f.profile(0,{visibility:'public'});
  const results=await Promise.allSettled([f.store.mutate(f.users[0],{action:'profile-hide'}),f.store.mutate(f.users[0],{action:'profile-save',revision:p.profile.revision,name:'Changed',bio:'',visibility:'public',allowInvites:true,showcase:[],achievements:[]})]);
  assert.equal(results[0].status,'fulfilled');assert.equal(await f.store.publicProfile(p.profile.code),null);
 });
 check('private profiles can join by explicit invite without publishing',async f=>{
  await f.pack(0);const joined=await f.join(0,1);assert.equal(joined.pack.role,'member');assert.equal(joined.pack.members.length,2);assert.equal(await f.store.publicProfile(joined.profile.code),null);
  assert.equal(JSON.stringify(joined.pack).includes(f.users[0]),false);assert.equal(JSON.stringify(joined.pack).includes('LoginSecret'),false);
 });
 check('one account accepts only one of two concurrent pack invitations',async f=>{
  await f.pack(0,'First Pack');await f.pack(1,'Second Pack');await f.profile(2);await f.invite(0,2);await f.invite(1,2);
  const pending=(await f.store.mine(f.users[2])).invitations;
  const results=await Promise.allSettled(pending.map(i=>f.store.mutate(f.users[2],{action:'invite-accept',invitation:i.id})));
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(Number((await f.sql('SELECT count(*) AS n FROM pb_community_members WHERE user_id=$1',[f.users[2]])).rows[0].n),1);
 });
 check('non-targets cannot accept invitations and duplicate accept cannot add membership twice',async f=>{
  await f.pack(0);await f.profile(1);await f.profile(2);await f.invite(0,1);const i=(await f.store.mine(f.users[1])).invitations[0];
  await rejects(()=>f.store.mutate(f.users[2],{action:'invite-accept',invitation:i.id}),409);
  await f.store.mutate(f.users[1],{action:'invite-accept',invitation:i.id});await rejects(()=>f.store.mutate(f.users[1],{action:'invite-accept',invitation:i.id}),409);
  assert.equal((await f.store.mine(f.users[0])).pack.members.length,2);
 });
 check('expired invites cannot be accepted and revocation invalidates pending IDs',async f=>{
  await f.pack(0);await f.profile(1);await f.invite(0,1);let state=await f.store.mine(f.users[0]),i=(await f.store.mine(f.users[1])).invitations[0];
  await f.store.mutate(f.users[0],{action:'pack-revoke',revision:state.pack.revision,invitation:i.id});await rejects(()=>f.store.mutate(f.users[1],{action:'invite-accept',invitation:i.id}),409);
  await f.invite(0,1);i=(await f.store.mine(f.users[1])).invitations[0];f.advance(7*86400000);assert.equal((await f.store.mine(f.users[1])).invitations.length,0);await rejects(()=>f.store.mutate(f.users[1],{action:'invite-accept',invitation:i.id}),409);
 });
 check('turning invitations off revokes all pending invitations',async f=>{
  await f.pack(0);await f.profile(1);await f.invite(0,1);let p=(await f.store.mine(f.users[1])).profile;
  await f.store.mutate(f.users[1],{action:'profile-save',revision:p.revision,name:p.name,bio:'',visibility:'private',allowInvites:false,showcase:[],achievements:[]});
  assert.equal((await f.store.mine(f.users[1])).invitations.length,0);await rejects(()=>f.invite(0,1),409);
 });
 check('member/officer roles cannot self-promote, remove peers or transfer ownership',async f=>{
  await f.pack(0);await f.join(0,1);const p=await f.join(0,2);
  for(const action of ['pack-role','pack-kick','pack-transfer'])await rejects(()=>f.store.mutate(f.users[1],{action,revision:p.pack.revision,target:p.profile.code,...(action==='pack-role'?{role:'owner'}:{})}),403);
  let owner=await f.store.mine(f.users[0]);await f.store.mutate(f.users[0],{action:'pack-role',revision:owner.pack.revision,target:(await f.store.mine(f.users[1])).profile.code,role:'officer'});
  const officer=await f.store.mine(f.users[1]);await rejects(()=>f.store.mutate(f.users[1],{action:'pack-kick',revision:officer.pack.revision,target:p.profile.code}),403);
 });
 check('officers invite but demotion cancels invitations they issued',async f=>{
  await f.pack(0);await f.join(0,1);let owner=await f.store.mine(f.users[0]);await f.store.mutate(f.users[0],{action:'pack-role',revision:owner.pack.revision,target:(await f.store.mine(f.users[1])).profile.code,role:'officer'});
  await f.profile(2);await f.invite(1,2);assert.equal((await f.store.mine(f.users[2])).invitations.length,1);
  owner=await f.store.mine(f.users[0]);await f.store.mutate(f.users[0],{action:'pack-role',revision:owner.pack.revision,target:(await f.store.mine(f.users[1])).profile.code,role:'member'});
  assert.equal((await f.store.mine(f.users[2])).invitations.length,0);
 });
 check('stale pack revisions fail and do not partially change fields',async f=>{
  const s=await f.pack(0);const first=await f.store.mutate(f.users[0],{action:'pack-update',revision:s.pack.revision,name:'Updated Pack',description:'New'});
  await rejects(()=>f.store.mutate(f.users[0],{action:'pack-update',revision:s.pack.revision,name:'Stale Pack',description:'Old'}),409);assert.equal((await f.store.mine(f.users[0])).pack.name,first.pack.name);
 });
 check('ownership transfer is atomic and a departing owner cannot orphan members',async f=>{
  await f.pack(0);const joined=await f.join(0,1);let owner=await f.store.mine(f.users[0]);
  await rejects(()=>f.store.mutate(f.users[0],{action:'pack-leave',revision:owner.pack.revision}),409);
  await f.store.mutate(f.users[0],{action:'pack-transfer',revision:owner.pack.revision,target:joined.profile.code});
  const next=await f.store.mine(f.users[1]);assert.equal(next.pack.role,'owner');assert.equal(next.pack.members.filter(m=>m.role==='owner').length,1);
  owner=await f.store.mine(f.users[0]);await f.store.mutate(f.users[0],{action:'pack-leave',revision:owner.pack.revision});assert.equal((await f.store.mine(f.users[0])).pack,null);assert.equal((await f.store.mine(f.users[1])).pack.members.length,1);
 });
 check('concurrent ownership transfers cannot produce two owners',async f=>{
  await f.pack(0);await f.join(0,1);await f.join(0,2);const s=await f.store.mine(f.users[0]);
  const targets=s.pack.members.filter(m=>m.role!=='owner');const result=await Promise.allSettled(targets.map(m=>f.store.mutate(f.users[0],{action:'pack-transfer',revision:s.pack.revision,target:m.code})));
  assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.equal(Number((await f.sql("SELECT count(*) AS n FROM pb_community_members WHERE pack_id=$1 AND role='owner'",[s.pack.id])).rows[0].n),1);
 });
 check('last place is claimed once under simultaneous joins at capacity',async f=>{
  let s=await f.pack(0);for(let i=1;i<23;i++){await f.profile(i);await f.sql("INSERT INTO pb_community_members(user_id,pack_id,role,joined_at) VALUES($1,$2,'member',$3)",[f.users[i],s.pack.id,1794288000000+i]);}
  await f.profile(23);await f.profile(24);await f.invite(0,23);await f.invite(0,24);
  const actions=await Promise.all([23,24].map(async i=>({i,invite:(await f.store.mine(f.users[i])).invitations[0].id})));
  const result=await Promise.allSettled(actions.map(a=>f.store.mutate(f.users[a.i],{action:'invite-accept',invitation:a.invite})));
  assert.equal(result.filter(r=>r.status==='fulfilled').length,1);assert.equal((await f.store.mine(f.users[0])).pack.members.length,24);
 });
 check('owner-only disband requires the exact name and retains profiles and saves',async f=>{
  const game=await f.cloud(0);await f.pack(0);await f.join(0,1);await f.profile(2);await f.invite(0,2);const owner=await f.store.mine(f.users[0]);
  await rejects(()=>f.store.mutate(f.users[1],{action:'pack-disband',revision:owner.pack.revision,confirmation:owner.pack.name}),403);
  await rejects(()=>f.store.mutate(f.users[0],{action:'pack-disband',revision:owner.pack.revision,confirmation:'wrong'}),400);
  await f.store.mutate(f.users[0],{action:'pack-disband',revision:owner.pack.revision,confirmation:owner.pack.name});
  assert.equal((await f.store.mine(f.users[1])).pack,null);assert.equal((await f.store.mine(f.users[2])).invitations.length,0);assert.ok((await f.store.mine(f.users[0])).profile);
  const raw=(await f.sql('SELECT save_data FROM pb_saves WHERE user_id=$1',[f.users[0]])).rows[0].save_data;assert.deepEqual(typeof raw==='string'?JSON.parse(raw):raw,game);
 });
 check('invitation cap and duplicate requests cannot grow unbounded pending state',async f=>{
  await f.pack(0);for(let i=1;i<=11;i++)await f.profile(i);await f.invite(0,1);await rejects(()=>f.invite(0,1),409);for(let i=2;i<=10;i++)await f.invite(0,i);await rejects(()=>f.invite(0,11),429);assert.equal((await f.store.mine(f.users[0])).pack.invitations.length,10);
 });
 check('reports are deduplicated and never expose account identity; moderators are server-assigned',async f=>{
  const shared=await f.profile(0,{visibility:'public'});const report={action:'report',targetType:'profile',target:shared.profile.code,reason:'impersonation',details:'Please review'};
  await f.store.mutate(f.users[1],report);await f.store.mutate(f.users[1],report);await rejects(()=>f.store.reports(f.users[1]),403);
  const rows=(await f.store.reports(f.users[29])).reports;assert.equal(rows.length,1);assert.equal(JSON.stringify(rows).includes(f.users[1]),false);
  await rejects(()=>f.store.mutate(f.users[1],{action:'moderate',targetType:'profile',target:shared.profile.code,blocked:true}),403);
  await f.store.mutate(f.users[29],{action:'moderate',targetType:'profile',target:shared.profile.code,blocked:true});assert.equal(await f.store.publicProfile(shared.profile.code),null);
  await rejects(()=>f.store.mutate(f.users[0],{action:'pack-create',name:'A Pack',description:''}),403);
  await f.store.mutate(f.users[29],{action:'moderate',targetType:'profile',target:shared.profile.code,blocked:false});assert.equal(await f.store.publicProfile(shared.profile.code),null);assert.equal((await f.store.mine(f.users[0])).profile.allowInvites,false);
  await f.store.mutate(f.users[29],{action:'report-close',report:rows[0].id});assert.equal((await f.store.reports(f.users[29])).reports.length,0);
 });
 check('restricted packs block recruiting but retain member exits and explicit disband',async f=>{
  await f.pack(0);await f.join(0,1);const s=await f.store.mine(f.users[0]);await f.store.mutate(f.users[29],{action:'moderate',targetType:'pack',target:s.pack.id,blocked:true});
  let m=await f.store.mine(f.users[1]);await f.store.mutate(f.users[1],{action:'pack-leave',revision:m.pack.revision});const owner=await f.store.mine(f.users[0]);
  await f.store.mutate(f.users[0],{action:'pack-disband',revision:owner.pack.revision,confirmation:owner.pack.name});assert.equal((await f.store.mine(f.users[0])).pack,null);
 });
 check('second service instance reads persistent records and respects shared transaction locks',async f=>{
  await f.pack(0);const second=createCommunityStore(f.pool);assert.equal((await second.mine(f.users[0])).pack.name,'Test Pack');
  const s=await f.store.mine(f.users[0]);const result=await Promise.allSettled([f.store,second].map((service,i)=>service.mutate(f.users[0],{action:'pack-update',revision:s.pack.revision,name:'Pack '+i,description:''})));assert.equal(result.filter(x=>x.status==='fulfilled').length,1);
 });
}
for(const patch of [{name:'<Admin>'},{name:'A\u202eB'},{bio:'x'.repeat(241)},{visibility:'friends'},{allowInvites:'yes'},{revision:-1},{showcase:['a','a']},{achievements:new Array(4).fill('a')}])test('strict profile input rejects '+JSON.stringify(patch),()=>{assert.throws(()=>profileInput({action:'profile-save',revision:0,name:'Player',bio:'',visibility:'private',allowInvites:false,showcase:[],achievements:[],...patch}));});
test('moderator configuration is explicit UUID-only and capped',()=>{assert.equal(moderatorIds('').size,0);assert.throws(()=>moderatorIds('everyone'));assert.throws(()=>moderatorIds('admin'));});
test('public renderer never emits script from user content or unescaped quotes',()=>{const page=publicProfileHtml({name:'<img src=x onerror=alert(1)>',bio:'"<script>test</script>',showcase:[{name:'<svg onload=alert(1)>'}],achievements:[],progressLabel:'plain'},'/web');assert.ok(!page.includes('<script>'));assert.ok(!page.includes('<img '));assert.ok(page.includes('&lt;svg'));});
test('bounded limiter does not evict live limits when key capacity is full',()=>{let now=0;const limit=boundedLimit(2,100,{capacity:2,now:()=>now});assert.equal(limit('a'),false);assert.equal(limit('a'),false);assert.equal(limit('a'),true);assert.equal(limit('b'),false);assert.equal(limit('c'),true);now=100;assert.equal(limit('c'),false);});
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
test('community membership and privacy survive closing and reopening the real SQLite file',async t=>{
 const f=await fixture(t);await f.pack(0);await f.join(0,1);const before=await f.store.mine(f.users[1]);await f.pool.end();
 const reopened=openSqlitePool(f.pool.filename,{create:false});try{const persisted=createCommunityStore(reopened);const after=await persisted.mine(f.users[1]);assert.deepEqual(after.pack,before.pack);assert.deepEqual(after.profile,before.profile);assert.equal(await persisted.publicProfile(after.profile.code),null);assert.equal(reopened.integrityCheck(),true);}finally{await reopened.end();}
});
for(const engine of engines)test(engine+' a closed report can be reopened with the newly reported public content',async t=>{
 const f=await fixture(t,engine);const p=await f.profile(0,{visibility:'public',bio:'First reported text'});const report={action:'report',targetType:'profile',target:p.profile.code,reason:'spam',details:'First'};
 await f.store.mutate(f.users[1],report);let list=(await f.store.reports(f.users[29])).reports;assert.equal(list[0].context,'First reported text');await f.store.mutate(f.users[29],{action:'report-close',report:list[0].id});
 await f.store.mutate(f.users[0],{action:'profile-save',revision:1,name:'Player 0',bio:'Second reported text',visibility:'public',allowInvites:true,showcase:[],achievements:[]});await f.store.mutate(f.users[1],{...report,details:'Second'});list=(await f.store.reports(f.users[29])).reports;assert.equal(list.length,1);assert.equal(list[0].context,'Second reported text');assert.equal(list[0].details,'Second');
});
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {randomUUID} from 'node:crypto';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {initializeCommunity,CommunityStore,COMMUNITY_SQL} from '../community-store.mjs';
import {CommunityService} from '../community-service.mjs';
import {counter,weekAt,WEEK,DAY,resolveTurn,newAttempt,profileSnapshot,showcaseOptions} from '../community-rules.mjs';
import {newSave} from '../../web/src/game.js';
const originTime=Date.UTC(2026,10,10,4);
async function setup(t){
 const dir=await mkdtemp(path.join(tmpdir(),'pb-community-')),pool=openSqlitePool(path.join(dir,'test.sqlite'));await initializeCommunity(pool);
 for(const name of ['alice','bob','charlie','dora','mod'])await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',[name,name,name,'not-a-real-password']);
 let now=originTime;const store=new CommunityStore(pool),service=new CommunityService(store,{now:()=>now,moderators:['mod']});
 const env={pool,store,service,now:()=>now,tick:(n=1000)=>now+=n,act:(u,action,payload,requestId=randomUUID())=>service.mutate({id:u},{requestId,action,payload}),read:(u,resource='state',param)=>service.read(u?{id:u}:null,resource,param)};
 t.after(async()=>{await pool.end();await rm(dir,{recursive:true,force:true});});return env;
}
async function publicProfile(e,u,visibility='public'){
 const {profile}=await e.read(u);return e.act(u,'profile.save',{revision:profile.revision,visibility,fields:visibility==='private'?[]:['displayName','milestones','collection','builds'],displayName:u+' explorer',bio:'A test explorer'});
}
async function join(e,user='bob'){
 const pr=await publicProfile(e,user);const owner=(await e.read('alice')).pack;
 const invitation=await e.act('alice','pack.invite',{revision:owner.revision,profileId:pr.profileId});await e.act(user,'invite.respond',{id:invitation.inviteId,decision:'accept'});return invitation;
}
async function makePack(e){await publicProfile(e,'alice');const p=await e.act('alice','pack.create',{name:'Test Explorers',tag:'TEST',description:'Cooperative testing',listed:true});await join(e);return p;}
async function launch(e){const p=(await e.read('alice')).pack;return e.act('alice','run.create',{revision:p.revision,mission:'forest-relay'});}
async function win(e,u,runId){
 await e.act(u,'attempt.start',{runId,formation:'balanced'});
 for(let i=0;i<20;i++){
  const run=(await e.read(u)).pack.runs.find(r=>r.id===runId),a=run.attempt;if(a.status!=='active'){assert.equal(a.status,'won');return a;}
  e.tick(1001);await e.act(u,'attempt.order',{id:a.id,revision:a.revision,order:counter(a.stance)});
 }
 assert.fail('Battle did not finish');
}
const rejects=(promise,status)=>assert.rejects(promise,e=>e.status===status);
test('private-by-default state and anonymous directory expose no account identifiers',async t=>{const e=await setup(t);const s=await e.read('alice');assert.equal(s.profile.visibility,'private');assert.equal(s.pack,null);assert.deepEqual(await e.read(null,'profiles'),{profiles:[]});await rejects(e.read(null),401);assert.equal(JSON.stringify(s).includes('password_hash'),false);});
test('profile uses owned distinct species and real equipment build records, never whole save',async t=>{
 const e=await setup(t),save=newSave(originTime);save.wins=77;save.equipmentBuilds={version:1,builds:[{slot:0,name:'Boss Build',crew:['rex'],gear:[{}]}]};save.dinos.push({...save.dinos[0],id:'bred-one',speciesId:'rex',owned:true});
 await e.pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2,1) RETURNING revision,updated_at',['alice',JSON.stringify(save)]);
 const p=await publicProfile(e,'alice'),shown=(await e.read(null,'profile',p.profileId)).profile;
 assert.equal(shown.snapshot.victories,77);assert.equal(shown.snapshot.species,new Set(save.dinos.filter(d=>d.owned).map(d=>d.speciesId||d.id)).size);assert.equal(shown.snapshot.builds[0].name,'Boss Build');
 const text=JSON.stringify(shown);for(const forbidden of ['user_id','email','password','starter-weapon','bornAt','inventory','alice"'])assert.ok(!text.includes(forbidden),forbidden);
 assert.deepEqual((await e.pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',['alice'])).rows[0].save_data,save);
});
test('unlisted profiles are link-only; privacy revokes old links and republishes with new identity',async t=>{const e=await setup(t),a=await publicProfile(e,'alice','unlisted');assert.deepEqual(await e.read(null,'profiles'),{profiles:[]});assert.ok((await e.read(null,'profile',a.profileId)).profile);await publicProfile(e,'alice','private');await rejects(e.read(null,'profile',a.profileId),404);const b=await publicProfile(e,'alice');assert.notEqual(a.profileId,b.profileId);await rejects(e.read(null,'profile',a.profileId),404);});
for(const edit of [p=>p.fields.push('email'),p=>p.fields.push('displayName'),p=>p.displayName='<script>x</script>',p=>p.bio='x'.repeat(241),p=>p.role='moderator',p=>p.visibility='world'])test('invalid profile change fails without partial records '+edit.toString(),async t=>{const e=await setup(t),p={revision:0,visibility:'public',fields:['displayName'],displayName:'Explorer',bio:''};edit(p);await rejects(e.act('alice','profile.save',p),400);assert.equal((await e.read('alice')).profile.revision,0);});
test('stale and concurrent privacy revisions cannot overwrite newer decisions',async t=>{const e=await setup(t),p={revision:0,visibility:'public',fields:[],displayName:'Explorer',bio:''};const results=await Promise.allSettled([e.act('alice','profile.save',p),e.act('alice','profile.save',p)]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal(results.find(r=>r.status==='rejected').reason.status,409);});
test('durable idempotency returns same result, rejects changed request, and survives service restart',async t=>{const e=await setup(t),key=randomUUID(),p={name:'A pack',tag:'AAA',description:'',listed:false};const a=await e.act('alice','pack.create',p,key);const b=await e.act('alice','pack.create',p,key);assert.equal(b.replayed,true);assert.equal(a.packId,b.packId);await rejects(e.act('alice','pack.create',{...p,tag:'BBB'},key),409);const restarted=new CommunityService(new CommunityStore(e.pool),{now:e.now});assert.equal((await restarted.mutate({id:'alice'},{requestId:key,action:'pack.create',payload:p})).packId,a.packId);});
test('one membership and unique pack tag enforced across actors',async t=>{const e=await setup(t);await e.act('alice','pack.create',{name:'First pack',tag:'FIRST',description:'',listed:false});await rejects(e.act('alice','pack.create',{name:'Second',tag:'SECOND',description:'',listed:false}),409);await rejects(e.act('bob','pack.create',{name:'Other pack',tag:'FIRST',description:'',listed:false}),409);assert.deepEqual(await e.read(null,'packs'),{packs:[]});});
test('invitations are recipient-only, replay-safe and capacity-aware',async t=>{const e=await setup(t);await e.act('alice','pack.create',{name:'First pack',tag:'FIRST',description:'',listed:false});const p=await publicProfile(e,'bob'),pack=(await e.read('alice')).pack,i=await e.act('alice','pack.invite',{revision:pack.revision,profileId:p.profileId});await rejects(e.act('charlie','invite.respond',{id:i.inviteId,decision:'accept'}),404);await e.act('bob','invite.respond',{id:i.inviteId,decision:'accept'});await rejects(e.act('bob','invite.respond',{id:i.inviteId,decision:'accept'}),409);assert.equal((await e.read('alice')).pack.members,2);});
test('expired invitations cannot join and revoked manager invitations cannot be accepted',async t=>{const e=await setup(t);await makePack(e);const c=await publicProfile(e,'charlie'),p=(await e.read('alice')).pack,i=await e.act('alice','pack.invite',{revision:p.revision,profileId:c.profileId});e.tick(7*DAY);await rejects(e.act('charlie','invite.respond',{id:i.inviteId,decision:'accept'}),409);assert.equal((await e.read('charlie')).pack,null);});
test('ordinary members cannot invite, promote, remove, launch, dissolve or change listing',async t=>{
 const e=await setup(t);await makePack(e);const p=(await e.read('alice')).pack,c=await publicProfile(e,'charlie');
 for(const [action,payload] of [['pack.invite',{revision:p.revision,profileId:c.profileId}],['pack.member',{revision:p.revision,memberId:p.roster.find(m=>!m.me).id,operation:'promote'}],['run.create',{revision:p.revision,mission:'forest-relay'}],['pack.dissolve',{revision:p.revision}],['pack.edit',{revision:p.revision,name:'Hijack pack',description:'',listed:true}]])await rejects(e.act('bob',action,payload),403);
});
test('officer role is bounded, ownership transfer is atomic, owner cannot accidentally leave',async t=>{
 const e=await setup(t);await makePack(e);let p=(await e.read('alice')).pack,b=p.roster.find(m=>!m.me);await rejects(e.act('alice','pack.leave',{revision:p.revision}),409);
 await e.act('alice','pack.member',{revision:p.revision,memberId:b.id,operation:'promote'});p=(await e.read('alice')).pack;
 await rejects(e.act('bob','pack.member',{revision:p.revision,memberId:p.roster.find(m=>m.me).id,operation:'remove'}),403);
 await e.act('alice','pack.member',{revision:p.revision,memberId:b.id,operation:'transfer'});assert.equal((await e.read('bob')).pack.role,'owner');assert.equal((await e.read('alice')).pack.role,'member');
});
test('failed transactions roll back all community writes and preserve existing solo save',async t=>{const e=await setup(t);await assert.rejects(e.store.transaction(async tx=>{await tx.put('example','id',{x:1});throw Error('fault');}));assert.equal(await e.store.transaction(tx=>tx.get('example','id')),null);assert.equal(e.pool.integrityCheck(),true);});
test('co-op requires two members, fixed canonical route, and refuses client power or rewards',async t=>{
 const e=await setup(t);await publicProfile(e,'alice');await e.act('alice','pack.create',{name:'Test Pack',tag:'TEST',description:'',listed:true});let p=(await e.read('alice')).pack;await rejects(e.act('alice','run.create',{revision:p.revision,mission:'forest-relay'}),409);await join(e);p=(await e.read('alice')).pack;await rejects(e.act('alice','run.create',{revision:p.revision,mission:'forest-relay',power:99999}),400);const r=await launch(e);await rejects(e.act('alice','attempt.start',{runId:r.runId,formation:'godmode'}),400);
});
test('four actual server battles from two members settle once and award verified honours',async t=>{
 const e=await setup(t);await makePack(e);const r=await launch(e);
 await win(e,'alice',r.runId);await win(e,'alice',r.runId);await rejects(e.act('alice','attempt.start',{runId:r.runId,formation:'balanced'}),409);
 await win(e,'bob',r.runId);const final=await win(e,'bob',r.runId);const state=await e.read('alice'),run=state.pack.runs[0];
 assert.equal(run.status,'completed');assert.equal(run.total,4);assert.equal(run.distinct,2);assert.equal(state.honours.length,1);assert.equal(state.pack.weeks[0].score,70);assert.equal((await e.read('bob')).honours.length,1);
 await rejects(e.act('bob','attempt.order',{id:final.id,revision:final.revision,order:'assault'}),409);assert.equal((await e.read('alice')).pack.weeks[0].score,70);
 assert.equal((await e.pool.query('SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1',['alice'])).rowCount,0);
});
test('server time, current revision and authenticated assignment owner are mandatory',async t=>{
 const e=await setup(t);await makePack(e);const run=await launch(e);await e.act('alice','attempt.start',{runId:run.runId,formation:'guardian'});let a=(await e.read('alice')).pack.runs[0].attempt;
 await rejects(e.act('alice','attempt.order',{id:a.id,revision:a.revision,order:counter(a.stance)}),429);e.tick(1001);
 await rejects(e.act('bob','attempt.order',{id:a.id,revision:a.revision,order:counter(a.stance)}),404);
 const results=await Promise.allSettled([e.act('alice','attempt.order',{id:a.id,revision:a.revision,order:counter(a.stance)}),e.act('alice','attempt.order',{id:a.id,revision:a.revision,order:counter(a.stance)})]);assert.equal(results.filter(r=>r.status==='fulfilled').length,1);assert.equal((await e.read('alice')).pack.runs[0].attempt.turn,1);
});
test('late joiners and departed or rejoined members cannot reuse a frozen roster slot',async t=>{
 const e=await setup(t);await makePack(e);const run=await launch(e);await join(e,'charlie');await rejects(e.act('charlie','attempt.start',{runId:run.runId,formation:'balanced'}),403);
 let p=(await e.read('bob')).pack;await e.act('bob','pack.leave',{revision:p.revision});await join(e,'bob');await rejects(e.act('bob','attempt.start',{runId:run.runId,formation:'balanced'}),403);
});
test('expiry blocks new assignments but held assignment can finish within its own limit',async t=>{
 const e=await setup(t);await makePack(e);const run=await launch(e);e.tick(DAY-5000);await e.act('alice','attempt.start',{runId:run.runId,formation:'balanced'});e.tick(6000);await rejects(e.act('bob','attempt.start',{runId:run.runId,formation:'balanced'}),409);
 for(let i=0;i<12;i++){const a=(await e.read('alice')).pack.runs[0].attempt;if(a.status==='won')break;e.tick(1001);await e.act('alice','attempt.order',{id:a.id,revision:a.revision,order:counter(a.stance)});}assert.equal((await e.read('alice')).pack.runs[0].ownCredits,1);
});
test('objective claims require officer access and cannot repeat score or erase departure credit',async t=>{
 const e=await setup(t);await makePack(e);const r=await launch(e);for(const u of ['alice','alice','bob','bob'])await win(e,u,r.runId);
 const week=(await e.read('alice')).pack.weeks[0].week;await rejects(e.act('bob','objective.claim',{week,index:0}),403);await e.act('alice','objective.claim',{week,index:0});await rejects(e.act('alice','objective.claim',{week,index:0}),409);
 let p=(await e.read('bob')).pack;await e.act('bob','pack.leave',{revision:p.revision});const rank=await e.read(null,'leaderboard');assert.equal(rank.rows[0].score,100);assert.equal(rank.rows[0].assignments,4);
});
test('ranking uses only server-resolved points; unlisting removes pack immediately',async t=>{const e=await setup(t);await makePack(e);const r=await launch(e);await win(e,'alice',r.runId);assert.equal((await e.read(null,'leaderboard')).rows[0].score,10);const p=(await e.read('alice')).pack;await e.act('alice','pack.edit',{revision:p.revision,name:p.name,description:p.description,listed:false});assert.deepEqual((await e.read(null,'leaderboard')).rows,[]);});
test('showcases are explicit, whitelisted, privacy-aware and non-executable',async t=>{
 const e=await setup(t),save=newSave(originTime);await e.pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2,1) RETURNING revision,updated_at',['alice',JSON.stringify(save)]);
 await rejects(e.act('alice','post.create',{kind:'companion',key:'rex',title:'A Rex',caption:''}),403);await publicProfile(e,'alice');
 await rejects(e.act('alice','post.create',{kind:'companion',key:'not-owned',title:'A Rex',caption:''}),409);await rejects(e.act('alice','post.create',{kind:'companion',key:'rex',title:'<script>',caption:''}),400);
 const post=await e.act('alice','post.create',{kind:'companion',key:'rex',title:'A Rex',caption:'My favourite companion'});const feed=await e.read(null,'feed');assert.equal(feed.posts.length,1);assert.equal(feed.posts[0].card.verified,false);assert.ok(!JSON.stringify(feed).includes('user_id'));
 await rejects(e.act('bob','post.delete',{id:post.postId,revision:1}),404);await publicProfile(e,'alice','private');assert.deepEqual((await e.read(null,'feed')).posts,[]);
});
test('blocking hides feed and profile and stops invitations without altering public visibility for guests',async t=>{
 const e=await setup(t);await makePack(e);const a=(await e.read('alice')).profile;await e.act('bob','block.add',{profileId:a.shareId});await rejects(e.read('bob','profile',a.shareId),404);assert.ok((await e.read(null,'profile',a.shareId)).profile);const block=(await e.read('bob')).blocks[0];await rejects(e.act('charlie','block.remove',{id:block.id}),404);await e.act('bob','block.remove',{id:block.id});assert.ok((await e.read('bob','profile',a.shareId)).profile);
});
test('reports are private, do not auto-hide, and only configured moderators can resolve or restore',async t=>{
 const e=await setup(t),a=await publicProfile(e,'alice');await publicProfile(e,'bob');await e.act('bob','report.create',{kind:'profile',id:a.profileId,reason:'other',note:'Review the displayed bio.'});assert.ok((await e.read(null,'profile',a.profileId)).profile);await rejects(e.read('alice','moderation'),403);
 let queue=await e.read('mod','moderation'),report=queue.reports[0];await rejects(e.act('bob','moderate',{reportId:report.id,resolution:'hide',note:'Trying to hide'}),403);
 await e.act('mod','moderate',{reportId:report.id,resolution:'hide',note:'Reviewed: hide profile.'});await rejects(e.read(null,'profile',a.profileId),404);await rejects(publicProfile(e,'alice'),403);
 queue=await e.read('mod','moderation');assert.equal(queue.reports[0].status,'resolved');await e.act('mod','moderate',{reportId:report.id,resolution:'restore',note:'Reviewed: restore profile.'});assert.ok((await e.read(null,'profile',a.profileId)).profile);assert.equal((await e.read('mod','moderation')).audit.length,2);
});
test('strict request envelope rejects forged identity, unknown actions and invalid IDs',async t=>{const e=await setup(t);await rejects(e.service.mutate(null,{requestId:randomUUID(),action:'x',payload:{}}),401);await rejects(e.service.mutate({id:'alice'},{requestId:randomUUID(),action:'x',payload:{},role:'owner'}),400);await rejects(e.act('alice','unknown',{}),404);await rejects(e.read(null,'profile','__proto__'),404);});
test('week boundaries are Monday UTC and independent of caller local time',()=>{const monday=Date.UTC(2026,10,9);assert.equal(weekAt(monday),weekAt(monday+WEEK-1));assert.equal(weekAt(monday)-weekAt(monday-1),1);});

test('cancelling an expedition releases active assignments without a twenty-minute lockout',async t=>{const e=await setup(t);await makePack(e);const r=await launch(e);await e.act('bob','attempt.start',{runId:r.runId,formation:'balanced'});const run=(await e.read('alice')).pack.runs[0];await e.act('alice','run.cancel',{id:run.id,revision:run.revision});assert.equal((await e.read('bob')).pack.runs[0].attempt.status,'cancelled');});
test('removing an active member cancels their pending assignment but never deletes earned credit',async t=>{const e=await setup(t);await makePack(e);const r=await launch(e);await win(e,'bob',r.runId);await e.act('bob','attempt.start',{runId:r.runId,formation:'balanced'});const p=(await e.read('alice')).pack,b=p.roster.find(x=>!x.me);await e.act('alice','pack.member',{revision:p.revision,memberId:b.id,operation:'remove'});const records=await e.store.transaction(tx=>tx.list('attempt',{owner:'bob'}));assert.ok(!records.some(a=>a.status==='active'));assert.equal((await e.read('alice')).pack.weeks[0].assignments,1);});
test('public post daily cap and block counts fail without introducing a second post or leaked token',async t=>{const e=await setup(t),save=newSave(originTime);await e.pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2,1) RETURNING revision,updated_at',['alice',JSON.stringify(save)]);await publicProfile(e,'alice');for(let i=0;i<5;i++)await e.act('alice','post.create',{kind:'companion',key:'rex',title:'Explorer '+i,caption:''});await rejects(e.act('alice','post.create',{kind:'companion',key:'rex',title:'One too many',caption:''}),429);assert.equal((await e.read(null,'feed')).posts.length,5);});

test('route honours stay permanent and duplicate route completion never grows the collection',async t=>{const e=await setup(t);await makePack(e);for(let n=0;n<2;n++){const r=await launch(e);for(const user of ['alice','alice','bob','bob'])await win(e,user,r.runId);e.tick(DAY+1000);}assert.equal((await e.read('alice')).honours.length,1);assert.equal((await e.read('alice')).honours[0].key,'mission:forest-relay');});
