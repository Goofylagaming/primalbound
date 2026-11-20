import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {mkdtemp,rm} from 'node:fs/promises';
import path from 'node:path';
import {tmpdir} from 'node:os';
import {Readable} from 'node:stream';
import {openSqlitePool} from '../sqlite-pg-compat.mjs';
import {initializeEventAdministration,EventAdminStore,EVENT_ADMIN_SQL} from '../event-admin-store.mjs';
import {EventAdminService} from '../event-admin-service.mjs';
import {eventAdminRoutes} from '../event-admin-routes.mjs';
import {resolveEventAdministrators} from '../event-admin-permissions.mjs';
import {EVENT_ADMIN_LEAD_MS} from '../event-admin-rules.mjs';
import {SEASON_DURATION,explorationCalendar} from '../../web/src/explorationCatalog.js';

const BASE=Date.parse('2027-01-01T00:00:00.000Z');
const ADMIN={id:'11111111-1111-4111-8111-111111111111',username:'EventOwner'};
const OTHER={id:'22222222-2222-4222-8222-222222222222',username:'SecondOwner'};
const PLAYER={id:'33333333-3333-4333-8333-333333333333',username:'NormalPlayer'};
const numeric=start=>({version:1,id:'season-zero',startsAt:start,endsAt:start+SEASON_DURATION});
const config=start=>({...numeric(start),startsAt:new Date(start).toISOString(),endsAt:new Date(start+SEASON_DURATION).toISOString()});
const envelope=(revision,action,payload={},extra={})=>({requestId:randomUUID(),expectedRevision:revision,action,reason:'Reviewed event-control fixture action',payload,...extra});
const preview=body=>{const {requestId,...rest}=body;return rest;};
const rejected=(fn,status,pattern)=>assert.rejects(fn,error=>error.status===status&&(!pattern||pattern.test(error.message)));

async function fixture(t,{enabled=true,legacySeason=null,now=BASE}={}){
 const directory=await mkdtemp(path.join(tmpdir(),'pb-event-controls-'));
 const filename=path.join(directory,'event-test.sqlite'),pool=openSqlitePool(filename);
 await initializeEventAdministration(pool,now);
 let time=now;
 const service=new EventAdminService(new EventAdminStore(pool),{administrators:[ADMIN.id,OTHER.id],clock:()=>time,legacySeason});
 await service.initialize({enabled});
 t.after(async()=>{await pool.end();await rm(directory,{recursive:true,force:true});});
 for(const actor of [ADMIN,OTHER,PLAYER])await pool.query('INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username',[actor.id,actor.username,actor.username.toLowerCase(),'fixture-only']);
 return {pool,service,filename,setTime:value=>time=value,now:()=>time,
  state:()=>service.read(ADMIN),
  snapshot:()=>({control:pool.raw.prepare('SELECT data FROM pb_event_control WHERE id=1').get().data,audit:pool.raw.prepare('SELECT revision,request_id,data FROM pb_event_audit ORDER BY revision').all().map(x=>({...x}))})};
}
async function act(f,action,payload={},extra={}){
 const state=await f.state();return f.service.mutate(ADMIN,envelope(state.revision,action,payload,extra));
}
async function publish(f,start=BASE+3600000){
 await act(f,'saveDraft',{season:config(start)});
 return act(f,'publishDraft');
}

test('fresh unmanaged deployments retain exact environment calendar and no implicit administration',async t=>{
 const f=await fixture(t,{enabled:false,legacySeason:numeric(BASE+3600000)});
 assert.deepEqual((await f.service.runtime()).calendar,explorationCalendar(BASE,BASE+3600000));
 assert.equal(f.snapshot().audit.length,0);
 await rejected(()=>f.state(),503);
});
test('managed bootstrap without configured dates stays unscheduled and creates one initialization receipt',async t=>{
 const f=await fixture(t),state=await f.state(),runtime=await f.service.runtime();
 assert.equal(state.revision,1);assert.equal(state.published,null);assert.equal(state.draft,null);
 assert.equal(runtime.calendar.version,2);assert.equal(runtime.calendar.season,null);assert.equal(runtime.calendar.control.enrollmentOpen,false);
 assert.equal(state.audit.length,1);assert.equal(state.audit[0].actor,null);assert.equal(state.audit[0].action,'initialize');
});
test('unmanaged calendars retain v1 during backup protection but detect management activated by another instance',async t=>{
 const f=await fixture(t,{enabled:false,legacySeason:numeric(BASE+3600000)});
 assert.equal((await f.service.runtime({storageHealthy:()=>false})).calendar.version,1);
 const activating=new EventAdminService(new EventAdminStore(f.pool),{clock:f.now,legacySeason:numeric(BASE+3600000)});
 await activating.initialize({enabled:true});
 await rejected(()=>f.service.runtime({storageHealthy:()=>false}),503,/durable storage/);
 assert.equal((await f.service.runtime()).calendar.version,2);
 f.pool.raw.exec('ALTER TABLE pb_event_control RENAME TO inaccessible_event_control');
 await assert.rejects(()=>f.service.runtime(),/pb_event_control/);
});
test('preview is read-only and saving a draft never changes the public calendar',async t=>{
 const f=await fixture(t),state=await f.state(),body=envelope(state.revision,'saveDraft',{season:config(BASE+3600000)});
 const before=f.snapshot(),review=await f.service.preview(ADMIN,preview(body));
 assert.deepEqual(f.snapshot(),before);assert.equal(review.accountId,ADMIN.id);assert.equal(review.preview.expectedRevision,state.revision);
 assert.equal(review.preview.publishedAfter,null);assert.deepEqual(review.preview.draftAfter.season,numeric(BASE+3600000));
 const result=await f.service.mutate(ADMIN,body);
 assert.equal(result.state.draft.updatedBy.id,ADMIN.id);assert.equal((await f.service.runtime()).calendar.season,null);
});
test('exact concurrent retry commits one action; changed terms or actor under that request ID conflict',async t=>{
 const f=await fixture(t),state=await f.state(),body=envelope(state.revision,'saveDraft',{season:config(BASE+3600000)});
 const results=await Promise.all([f.service.mutate(ADMIN,body),f.service.mutate(ADMIN,body)]);
 assert.deepEqual(results.map(x=>x.receipt.replayed),[false,true]);assert.equal(f.snapshot().audit.length,2);
 await rejected(()=>f.service.mutate(ADMIN,{...body,reason:'Different reviewed terms'}),409,/request ID/);
 await rejected(()=>f.service.mutate(OTHER,body),409,/request ID/);
 assert.equal(f.snapshot().audit.length,2);
});
test('replay returns original applied revision and current state after later actions',async t=>{
 const f=await fixture(t),state=await f.state(),body=envelope(state.revision,'saveDraft',{season:config(BASE+3600000)});
 const first=await f.service.mutate(ADMIN,body);await act(f,'publishDraft');
 const replayed=await f.service.mutate(ADMIN,body);
 assert.equal(replayed.receipt.revision,first.receipt.revision);assert.equal(replayed.receipt.replayed,true);
 assert.ok(replayed.state.revision>replayed.receipt.revision);assert.equal(replayed.state.published.startsAt,BASE+3600000);
 assert.equal(f.snapshot().audit.length,3);
});
test('a replay across opening or closing records the boundary without reapplying its original action',async t=>{
 const f=await fixture(t),start=BASE+3600000;
 await act(f,'saveDraft',{season:config(start)});
 const body=envelope((await f.state()).revision,'publishDraft'),published=await f.service.mutate(ADMIN,body);
 f.setTime(start);
 const opened=await f.service.mutate(ADMIN,body);
 assert.equal(opened.receipt.revision,published.receipt.revision);assert.equal(opened.receipt.replayed,true);
 assert.equal(opened.state.lockedAt,start);assert.equal(opened.state.audit[0].action,'scheduleLocked');
 assert.equal(JSON.parse(f.snapshot().control).lockedAt,start);
 f.setTime(start+SEASON_DURATION);
 const closed=await f.service.mutate(ADMIN,body);
 assert.equal(closed.receipt.revision,published.receipt.revision);assert.equal(closed.state.closedAt,start+SEASON_DURATION);
 assert.equal(closed.state.audit[0].action,'seasonClosed');
 assert.equal(closed.state.audit.filter(entry=>entry.action==='publishDraft').length,1);
 f.setTime(start-1);
 const protectedReplay=await f.service.mutate(ADMIN,body);
 assert.equal(protectedReplay.state.clockProtected,true);assert.equal(protectedReplay.state.lifecycle.state,'closed');
 assert.equal(protectedReplay.state.permissions.canEditSchedule,false);
 await rejected(()=>f.service.runtime(),503,/clock/);
});
test('two administrators cannot silently overwrite the same revision',async t=>{
 const f=await fixture(t),state=await f.state();
 const results=await Promise.allSettled([
  f.service.mutate(ADMIN,envelope(state.revision,'saveDraft',{season:config(BASE+3600000)})),
  f.service.mutate(OTHER,envelope(state.revision,'saveDraft',{season:config(BASE+7200000)}))
 ]);
 assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
 assert.equal(results.find(x=>x.status==='rejected').reason.status,409);
 assert.equal((await f.state()).draft.season.startsAt,BASE+3600000);
});
test('publish uses the saved draft and cancellation/rollback restore only future published snapshots',async t=>{
 const f=await fixture(t),published=await publish(f),publishedRevision=published.receipt.revision;
 assert.equal((await f.service.runtime()).calendar.season.startsAt,BASE+3600000);
 await act(f,'cancelSchedule');assert.equal((await f.state()).published,null);
 const page=await f.service.audit(ADMIN),entry=page.entries.find(x=>x.revision===publishedRevision);
 assert.equal(entry.canRollback,true);
 const restored=await act(f,'rollback',{targetRevision:publishedRevision});
 assert.deepEqual(restored.state.published,numeric(BASE+3600000));assert.equal(restored.state.draft,null);
 const initialization=page.entries.find(x=>x.action==='initialize');
 await act(f,'rollback',{targetRevision:initialization.revision});
 assert.equal((await f.service.runtime()).calendar.season,null);
});
test('first observed opening persists immutable dates; clock rollback and restart cannot unlock them',async t=>{
 const f=await fixture(t),published=await publish(f),start=published.state.published.startsAt;
 f.setTime(start-1);assert.equal((await f.service.runtime()).lifecycle.state,'scheduled');
 f.setTime(start);const runtime=await f.service.runtime(),locked=await f.state();
 assert.equal(runtime.lifecycle.state,'active');assert.equal(runtime.calendar.control.enrollmentOpen,true);
 assert.equal(locked.lockedAt,start);assert.equal(locked.permissions.canEditSchedule,false);
 assert.equal(locked.audit[0].action,'scheduleLocked');
 const before=f.snapshot();
 for(const [action,payload] of [['cancelSchedule',{}],['saveDraft',{season:config(start+3600000)}],['rollback',{targetRevision:1}],['discardDraft',{}]])
  await rejected(()=>f.service.mutate(ADMIN,envelope(locked.revision,action,payload)),409,/locked/);
 assert.deepEqual(f.snapshot(),before);
 f.setTime(start-1);await rejected(()=>f.service.runtime(),503,/clock/);
 const restarted=new EventAdminService(new EventAdminStore(f.pool),{administrators:[ADMIN.id],clock:f.now});
 await restarted.initialize({enabled:true});const state=await restarted.read(ADMIN);
 assert.equal(state.locked,true);assert.equal(state.clockProtected,true);assert.equal(state.permissions.canEditSchedule,false);
 await rejected(()=>restarted.runtime(),503,/clock/);
});
test('a mutation queued behind the database lock uses time after lock acquisition',async t=>{
 const f=await fixture(t),published=await publish(f),start=published.state.published.startsAt;
 f.setTime(start-1);
 const client=await f.pool.connect();await client.query('BEGIN');await client.query(EVENT_ADMIN_SQL.lock);
 const attempt=f.service.mutate(ADMIN,envelope(published.state.revision,'cancelSchedule'));
 const rejection=rejected(()=>attempt,409,/locked/);
 f.setTime(start);await client.query('COMMIT');client.release();await rejection;
 assert.equal((await f.state()).published.startsAt,start);
});
test('observed close persists across restart and never reopens with a backward clock',async t=>{
 const f=await fixture(t),published=await publish(f),end=published.state.published.endsAt;
 f.setTime(end);const runtime=await f.service.runtime(),state=await f.state();
 assert.equal(runtime.lifecycle.state,'closed');assert.equal(runtime.calendar.control.enrollmentOpen,false);assert.equal(state.closedAt,end);
 assert.equal(state.permissions.canPauseEnrollment,false);assert.equal(state.permissions.canResumeEnrollment,false);
 f.setTime(end-1000);
 const restarted=new EventAdminService(new EventAdminStore(f.pool),{administrators:[ADMIN.id],clock:f.now});
 await restarted.initialize({enabled:false});
 await rejected(()=>restarted.runtime(),503,/clock/);assert.equal((await restarted.read(ADMIN)).lifecycle.state,'closed');
});
test('pause/resume changes only new enrollment and preserves dates, draft and player saves',async t=>{
 const start=BASE-3600000,f=await fixture(t,{legacySeason:numeric(start)});
 const saved=JSON.stringify({version:34,bones:987654,ownedCompanion:'retained-individual',heldCargo:['earned'],seasonClaims:[1,2]});
 await f.pool.query('INSERT INTO pb_saves(user_id,save_data,revision) VALUES($1,$2,1) RETURNING revision,updated_at',[ADMIN.id,saved]);
 const before=f.pool.raw.prepare('SELECT save_data FROM pb_saves WHERE user_id=?').get(ADMIN.id).save_data;
 const paused=await act(f,'pauseEnrollment'),calendar=(await f.service.runtime()).calendar;
 assert.deepEqual(paused.state.published,numeric(start));assert.equal(calendar.control.enrollmentPaused,true);assert.equal(calendar.control.enrollmentOpen,false);
 assert.equal(paused.state.lifecycle.state,'active');assert.equal(paused.state.lifecycle.closeOut.allowStartedExpeditionsToFinish,true);
 await act(f,'resumeEnrollment');assert.equal((await f.service.runtime()).calendar.control.enrollmentOpen,true);
 assert.equal(f.pool.raw.prepare('SELECT save_data FROM pb_saves WHERE user_id=?').get(ADMIN.id).save_data,before);
});
test('managed schedule survives disabled administration and conflicting legacy settings fail startup',async t=>{
 const f=await fixture(t);await publish(f);
 const restarted=new EventAdminService(new EventAdminStore(f.pool),{clock:f.now});
 await restarted.initialize({enabled:false});assert.equal((await restarted.runtime()).calendar.season.startsAt,BASE+3600000);
 const conflicting=new EventAdminService(new EventAdminStore(f.pool),{clock:f.now,legacySeason:numeric(BASE+7200000)});
 await assert.rejects(()=>conflicting.initialize({enabled:false}),/conflicts with managed/);
 assert.equal((await restarted.runtime()).calendar.season.startsAt,BASE+3600000);
});
test('restart cannot seed unmanaged mode over a missing control row with retained managed audit',async t=>{
 const f=await fixture(t);await publish(f);
 const retained=f.snapshot().audit;
 f.pool.raw.prepare('DELETE FROM pb_event_control WHERE id=1').run();
 await initializeEventAdministration(f.pool,BASE);
 assert.equal(f.pool.raw.prepare('SELECT COUNT(*) AS n FROM pb_event_control').get().n,0);
 for(const enabled of [false,true]){
  const restarted=new EventAdminService(new EventAdminStore(f.pool),{clock:f.now});
  await assert.rejects(()=>restarted.initialize({enabled}),/durable event-control record is unavailable/);
  await assert.rejects(()=>restarted.runtime(),/durable event-control record is unavailable/);
 }
 assert.deepEqual(f.pool.raw.prepare('SELECT revision,request_id,data FROM pb_event_audit ORDER BY revision').all().map(row=>({...row})),retained);
});
for(const corruption of ['lost audit table','missing latest audit','missing matching receipt','stale control snapshot'])test('managed restart fails closed with '+corruption,async t=>{
 const f=await fixture(t);await publish(f);
 const revision=(await f.state()).revision;
 if(corruption==='lost audit table')f.pool.raw.exec('DROP TABLE pb_event_audit');
 else if(corruption==='missing latest audit')f.pool.raw.prepare('DELETE FROM pb_event_audit WHERE revision=?').run(revision);
 else if(corruption==='missing matching receipt')f.pool.raw.prepare('UPDATE pb_event_audit SET request_id=? WHERE revision=?').run('unmatched-receipt',revision);
 else{
  const previous=JSON.parse(f.pool.raw.prepare('SELECT data FROM pb_event_audit WHERE revision=?').get(revision-1).data).after;
  f.pool.raw.prepare('UPDATE pb_event_control SET data=? WHERE id=1').run(JSON.stringify(previous));
 }
 await initializeEventAdministration(f.pool,BASE);
 const before=f.snapshot();
 for(const enabled of [false,true]){
  const restarted=new EventAdminService(new EventAdminStore(f.pool),{clock:f.now});
  await rejected(()=>restarted.initialize({enabled}),503,/durable event history/);
 }
 assert.deepEqual(f.snapshot(),before,'Startup must not repair partial control/history by inventing a replacement');
});
for(const offset of [-1,0,EVENT_ADMIN_LEAD_MS-1])test('draft lead time fails safely at offset '+offset,async t=>{
 const f=await fixture(t),state=await f.state(),before=f.snapshot();
 await rejected(()=>f.service.mutate(ADMIN,envelope(state.revision,'saveDraft',{season:config(BASE+offset)})),offset%1000?400:409);
 assert.deepEqual(f.snapshot(),before);
});
test('the exact five-minute lead is accepted and stale drafts cannot be published',async t=>{
 const f=await fixture(t);await act(f,'saveDraft',{season:config(BASE+EVENT_ADMIN_LEAD_MS)});
 f.setTime(BASE+1);const state=await f.state(),before=f.snapshot();
 await rejected(()=>f.service.mutate(ADMIN,envelope(state.revision,'publishDraft')),409,/five minutes/);assert.deepEqual(f.snapshot(),before);
});
test('invalid duration, identity, additional fields and envelopes leave state unchanged',async t=>{
 const f=await fixture(t),state=await f.state(),original=envelope(state.revision,'saveDraft',{season:config(BASE+3600000)}),before=f.snapshot();
 for(const body of [
  {...original,payload:{season:{...original.payload.season,id:'season-one'}}},
  {...original,payload:{season:{...original.payload.season,endsAt:config(BASE+7200000).endsAt}}},
  {...original,actor:ADMIN.id},{...original,expectedRevision:-1},{...original,requestId:'not-a-uuid'},
  {...original,reason:'tiny'},{...original,reason:'bad\nreason'},
  {...original,payload:{season:{...original.payload.season,resetProgress:true}}}
 ])await rejected(()=>f.service.mutate(ADMIN,body),400);
 assert.deepEqual(f.snapshot(),before);
});
test('failed audit insert rolls the entire configuration change back',async t=>{
 const f=await fixture(t),state=await f.state(),body=envelope(state.revision,'saveDraft',{season:config(BASE+3600000)}),before=f.snapshot();
 f.pool.raw.exec("CREATE TRIGGER reject_event_audit BEFORE INSERT ON pb_event_audit BEGIN SELECT RAISE(ABORT,'fixture rejected audit'); END;");
 await assert.rejects(()=>f.service.mutate(ADMIN,body),/fixture rejected audit/);
 assert.deepEqual(f.snapshot(),before);
 f.pool.raw.exec('DROP TRIGGER reject_event_audit');
 assert.equal((await f.service.mutate(ADMIN,body)).receipt.replayed,false);
});
test('history pagination is bounded and cannot skip or duplicate revisions',async t=>{
 const f=await fixture(t);
 for(let i=0;i<22;i++)await act(f,'saveDraft',{season:config(BASE+3600000+i*60000)});
 const first=await f.service.audit(ADMIN),second=await f.service.audit(ADMIN,first.nextBeforeRevision);
 assert.equal(first.entries.length,20);assert.equal(second.entries.length,3);assert.equal(second.nextBeforeRevision,null);
 assert.equal(new Set([...first.entries,...second.entries].map(x=>x.revision)).size,23);
 await rejected(()=>f.service.audit(ADMIN,0),400);
});
test('corrupt durable control fails closed without a legacy fallback',async t=>{
 const f=await fixture(t);await publish(f);f.pool.raw.prepare('UPDATE pb_event_control SET data=? WHERE id=1').run('{"version":99}');
 await rejected(()=>f.service.runtime(),503,/configuration/);
});
test('explicit event administrators resolve existing accounts independently of community roles',async t=>{
 const f=await fixture(t);
 assert.deepEqual(await resolveEventAdministrators(f.pool,{usernames:' EventOwner, eventowner ',ids:OTHER.id}),[OTHER.id,ADMIN.id]);
 for(const input of [{},{ids:'not-uuid'},{ids:'99999999-9999-4999-8999-999999999999'},{usernames:'UnknownAccount'},{usernames:'!bad'}])
  await assert.rejects(()=>resolveEventAdministrators(f.pool,input));
 await rejected(()=>f.service.read(PLAYER),403);await rejected(()=>f.service.read(null),401);
});

function request(handler,route,{method='GET',actor=ADMIN,payload,headers={}}={}){
 const req=Readable.from(payload===undefined?[]:[Buffer.from(typeof payload==='string'?payload:JSON.stringify(payload))]);
 req.method=method;req.url='/web'+route;req.socket={remoteAddress:'127.0.0.1'};
 req.headers={host:'primalbound.test',...(actor?{cookie:'session='+actor.id,'x-primalbound-account':actor.id}:{}),
  ...(method==='POST'?{'content-type':'application/json',origin:'https://primalbound.test','x-primalbound-event-admin':'1'}:{}),...headers};
 let status,replyHeaders,data;
 const res={writeHead(code,h){status=code;replyHeaders=h;},end(text){data=JSON.parse(text);}};
 return handler(req,res,route.split('?')[0]).then(handled=>({handled,status,headers:replyHeaders,data}));
}
const routes=(f,options={})=>eventAdminRoutes({service:f.service,authenticate:async req=>[ADMIN,OTHER,PLAYER].find(x=>req.headers.cookie==='session='+x.id)||null,enabled:true,healthy:()=>true,...options});
test('status exposes only caller capability, and private reads are pinned to the authenticated account',async t=>{
 const f=await fixture(t),handler=routes(f);
 assert.deepEqual((await request(handler,'/api/event-admin/status',{actor:null})).data,{enabled:true,authorized:false,accountId:null});
 assert.deepEqual((await request(handler,'/api/event-admin/status',{actor:PLAYER})).data,{enabled:true,authorized:false,accountId:PLAYER.id});
 assert.equal((await request(handler,'/api/event-admin/state',{actor:PLAYER})).status,403);
 assert.equal((await request(handler,'/api/event-admin/state',{actor:null})).status,401);
 assert.equal((await request(handler,'/api/event-admin/state',{headers:{'x-primalbound-account':OTHER.id}})).status,409);
 const read=await request(handler,'/api/event-admin/state');assert.equal(read.status,200);assert.equal(read.data.accountId,ADMIN.id);assert.equal(read.headers['Cache-Control'],'no-store');
});
for(const [label,headers,status] of [
 ['foreign origin',{origin:'https://other.example'},403],['missing origin',{origin:''},403],
 ['missing intent',{'x-primalbound-event-admin':''},403],['changed account',{'x-primalbound-account':OTHER.id},409],
 ['non JSON',{'content-type':'text/plain'},415],['revoked session',{cookie:'session=revoked'},401]
])test('HTTP confirmation rejects '+label+' before mutation',async t=>{
 const f=await fixture(t),state=await f.state(),before=f.snapshot();
 const result=await request(routes(f),'/api/event-admin/action',{method:'POST',headers,payload:envelope(state.revision,'saveDraft',{season:config(BASE+3600000)})});
 assert.equal(result.status,status);assert.deepEqual(f.snapshot(),before);
});
test('HTTP refuses malformed and oversized bodies, unsupported methods/routes and unknown audit parameters',async t=>{
 const f=await fixture(t),handler=routes(f),before=f.snapshot();
 assert.equal((await request(handler,'/api/event-admin/action',{method:'POST',payload:'{bad'})).status,400);
 assert.equal((await request(handler,'/api/event-admin/action',{method:'POST',payload:'x'.repeat(12001)})).status,413);
 assert.equal((await request(handler,'/api/event-admin/state',{method:'DELETE'})).status,405);
 assert.equal((await request(handler,'/api/event-admin/unknown')).status,404);
 assert.equal((await request(handler,'/api/event-admin/audit?beforeRevision=0')).status,400);
 assert.equal((await request(handler,'/api/event-admin/audit?role=owner')).status,400);
 assert.deepEqual(f.snapshot(),before);
});
test('rate limits protect mutations and scope signed-in capability reads to each account',async t=>{
 const f=await fixture(t),handler=routes(f),before=f.snapshot();
 for(let i=0;i<240;i++)assert.equal((await request(handler,'/api/event-admin/status',{actor:PLAYER})).status,200);
 assert.equal((await request(handler,'/api/event-admin/status',{actor:PLAYER})).status,429);
 assert.equal((await request(handler,'/api/event-admin/status',{actor:ADMIN})).status,200);
 for(let i=0;i<60;i++)assert.equal((await request(handler,'/api/event-admin/action',{method:'POST',payload:'{invalid'})).status,400);
 assert.equal((await request(handler,'/api/event-admin/action',{method:'POST',payload:envelope(1,'saveDraft',{season:config(BASE+3600000)})})).status,429);
 assert.deepEqual(f.snapshot(),before);
});
test('disabled/unhealthy status fails closed and internal storage failures are sanitized',async t=>{
 const f=await fixture(t);
 for(const handler of [routes(f,{enabled:false}),routes(f,{healthy:()=>false})]){
  assert.deepEqual((await request(handler,'/api/event-admin/status')).data,{enabled:false,authorized:false,accountId:null});
  assert.equal((await request(handler,'/api/event-admin/state')).status,503);
 }
 const original=f.service.store.transaction;f.service.store.transaction=async()=>{throw Error('private database diagnostic password=secret');};
 const result=await request(routes(f),'/api/event-admin/state');
 assert.equal(result.status,503);assert.ok(!JSON.stringify(result).includes('password'));f.service.store.transaction=original;
});
