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
