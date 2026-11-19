// Runs only against the explicitly named disposable CI PostgreSQL database.
// Every case owns a new schema, real accounts/sessions, and production index.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {randomUUID} from 'node:crypto';
import {eventAdminFixture,eventFixtureRequest,isolatedEventDatabase,DAY} from './fixtures/event-admin-fixture.mjs';
import {EventAdminStore} from '../event-admin-store.mjs';
import {EventAdminService} from '../event-admin-service.mjs';
import {SEASON_DURATION,validateCalendar} from '../../web/src/explorationCatalog.js';
import {reviewExploration,applyExploration} from '../../web/src/explorationActions.js';
import {reviewSeasonChallenge,applySeasonChallenge} from '../../web/src/seasonChallengeActions.js';
import {seasonChallengeView} from '../../web/src/seasonChallengeView.js';
import {expeditionSave,enroll,completed,dispatch,clearNodes,extract} from '../../web/tests/helpers/season-challenge-fixtures.mjs';

const anchor=()=>Math.floor(Date.now()/60000)*60000;
const season=start=>({version:1,id:'season-zero',startsAt:new Date(start).toISOString(),endsAt:new Date(start+SEASON_DURATION).toISOString()});
const numeric=start=>({version:1,id:'season-zero',startsAt:start,endsAt:start+SEASON_DURATION});
const envelope=(revision,action,payload={},reason='Isolated W83 acceptance change')=>({expectedRevision:revision,action,reason,payload});
const request=(fixture,path,options={})=>eventFixtureRequest(fixture.origin,'/web/api/'+path,options);
async function state(fixture,actor=fixture.roles.admin){
 const response=await request(fixture,'event-admin/state',{actor});assert.equal(response.status,200,JSON.stringify(response.data));return response.data;
}
async function mutation(fixture,body,actor=fixture.roles.admin){
 const response=await request(fixture,'event-admin/action',{method:'POST',actor,body:{requestId:randomUUID(),...body}});
 assert.equal(response.status,200,JSON.stringify(response.data));return response.data;
}
async function calendar(fixture){
 const response=await request(fixture,'exploration/calendar');assert.equal(response.status,200,JSON.stringify(response.data));
 assert.equal(response.headers['cache-control'],'no-store');assert.equal(validateCalendar(response.data),true);return response.data;
}
async function stored(fixture){
 return {control:(await fixture.pool.query('SELECT data FROM pb_event_control ORDER BY id')).rows,
  audit:(await fixture.pool.query('SELECT revision,request_id,data FROM pb_event_audit ORDER BY revision')).rows,
  saves:await fixture.saveRows()};
}
async function withFixture(options,run){
 const fixture=await eventAdminFixture(options);
 try{return await run(fixture);}catch(error){console.error(fixture.log());throw error;}finally{await fixture.close();}
}
async function publish(fixture,start){
 const current=await state(fixture);
 const draft=await mutation(fixture,envelope(current.revision,'saveDraft',{season:season(start)}));
 return mutation(fixture,envelope(draft.state.revision,'publishDraft'));
}

test('W83 test database refuses production hosts, names, roles and connection overrides',()=>{
 assert.equal(isolatedEventDatabase('postgresql://pb_test:isolated@postgres/primalbound_season_admin_test').hostname,'postgres');
 for(const url of [
  'postgresql://pb_test:isolated@production.example/primalbound_season_admin_test',
  'postgresql://pb_test:isolated@localhost/primalbound',
  'postgresql://owner:isolated@localhost/primalbound_season_admin_test',
  'postgresql://pb_test:isolated@localhost/primalbound_season_admin_test?host=production.example',
 ])assert.throws(()=>isolatedEventDatabase(url));
});

test('W83 real mounted sessions, explicit administrators and request protections',{timeout:90000},()=>withFixture({},async fixture=>{
 const before=await stored(fixture),admin=fixture.roles.admin;
 for(const [role,authorized] of [['admin',true],['secondAdmin',true],['player',false],['moderator',false]]){
  const actor=fixture.roles[role],status=await request(fixture,'event-admin/status',{actor});
  assert.equal(status.status,200);assert.deepEqual(status.data,{enabled:true,authorized,accountId:actor.user.id});
 }
 const guest=await request(fixture,'event-admin/status');assert.deepEqual(guest.data,{enabled:true,authorized:false,accountId:null});
 const revision=(await state(fixture)).revision;
 const valid=envelope(revision,'saveDraft',{season:season(anchor()+2*DAY)});
 for(const [actor,expected] of [[undefined,401],[fixture.roles.player,403],[fixture.roles.moderator,403]]){
  for(const route of ['state','audit']){
   const denied=await request(fixture,'event-admin/'+route,{actor});assert.equal(denied.status,expected);assert.deepEqual(Object.keys(denied.data),['error']);
  }
  for(const route of ['preview','action']){
   const denied=await request(fixture,'event-admin/'+route,{method:'POST',actor,body:route==='action'?{requestId:randomUUID(),...valid}:valid});
   assert.equal(denied.status,expected);assert.deepEqual(Object.keys(denied.data),['error']);
  }
 }
 for(const [headers,expected] of [
  [{Origin:'https://foreign.invalid'},403],
  [{'X-Primalbound-Event-Admin':''},403],
  [{'Content-Type':'text/plain'},415],
  [{'X-Primalbound-Account':fixture.roles.secondAdmin.user.id},409],
  [{'X-Primalbound-Account':''},409],
 ]){
  const denied=await request(fixture,'event-admin/action',{method:'POST',actor:admin,body:{requestId:randomUUID(),...valid},headers});
  assert.equal(denied.status,expected,JSON.stringify(denied));
 }
 const badRead=await request(fixture,'event-admin/state',{actor:admin,headers:{'X-Primalbound-Account':''}});assert.equal(badRead.status,409);
 const oversized=await request(fixture,'event-admin/action',{method:'POST',actor:admin,body:'{"value":"'+'x'.repeat(12000)+'"}'});assert.equal(oversized.status,413);
 assert.deepEqual(await stored(fixture),before,'Denied requests must not alter event or player storage');
}));

test('W83 drafts and previews remain private; publication, retries and conflicts are atomic',{timeout:90000},()=>withFixture({},async fixture=>{
 const initial=await state(fixture),start=anchor()+2*DAY,body=envelope(initial.revision,'saveDraft',{season:season(start)});
 assert.equal(initial.revision,1);assert.equal(initial.published,null);assert.equal(initial.lifecycle.state,'unscheduled');
 const before=await stored(fixture);
 const preview=await request(fixture,'event-admin/preview',{method:'POST',actor:fixture.roles.admin,body});
 assert.equal(preview.status,200);assert.deepEqual(preview.data.preview.draftAfter.season,numeric(start));
 assert.equal(preview.data.preview.publishedAfter,null);assert.deepEqual(await stored(fixture),before);
 const invalidBodies=[
  {...body,actor:fixture.roles.admin.user},
  {...body,reason:'no'},
  {...body,reason:'Bad\ncontrol characters'},
  {...body,payload:{season:{...season(start),startsAt:new Date(start).toISOString().replace('.000Z','Z')}}},
  {...body,payload:{season:{...season(start),endsAt:new Date(start+DAY).toISOString()}}},
  {...body,payload:{season:{...season(start),id:'replacement-season'}}},
  {...body,payload:{season:season(anchor())}},
 ];
 for(const invalid of invalidBodies){
  const response=await request(fixture,'event-admin/action',{method:'POST',actor:fixture.roles.admin,body:{requestId:randomUUID(),...invalid}});
  assert.ok([400,409].includes(response.status),JSON.stringify(response));
 }
 assert.deepEqual(await stored(fixture),before,'Validation failure must roll back the entire transaction');
 const draftEnvelope={requestId:randomUUID(),...body};
 const draft=await mutation(fixture,draftEnvelope);assert.equal(draft.state.revision,2);
 assert.equal(draft.state.published,null);assert.deepEqual(draft.state.draft.season,numeric(start));
 assert.equal((await calendar(fixture)).season,null);
 const draftStored=await stored(fixture),retry=await mutation(fixture,draftEnvelope);
 assert.equal(retry.receipt.replayed,true);assert.equal(retry.receipt.revision,2);assert.deepEqual(await stored(fixture),draftStored);
 const reuse=await request(fixture,'event-admin/action',{method:'POST',actor:fixture.roles.admin,body:{...draftEnvelope,reason:'Different terms with the same UUID'}});
 assert.equal(reuse.status,409);
 const otherRetry=await request(fixture,'event-admin/action',{method:'POST',actor:fixture.roles.secondAdmin,body:draftEnvelope});assert.equal(otherRetry.status,409);
 const publishPreview=await request(fixture,'event-admin/preview',{method:'POST',actor:fixture.roles.admin,body:envelope(2,'publishDraft')});
 assert.equal(publishPreview.status,200);assert.deepEqual(publishPreview.data.preview.publishedAfter,numeric(start));assert.deepEqual(await stored(fixture),draftStored);
 const published=await mutation(fixture,envelope(2,'publishDraft'));assert.equal(published.state.revision,3);
 const publicCalendar=await calendar(fixture);assert.equal(publicCalendar.version,2);assert.equal(publicCalendar.season.startsAt,start);assert.equal(publicCalendar.control.enrollmentOpen,false);
 const lifecycle=await request(fixture,'exploration/season');assert.equal(lifecycle.data.state,'scheduled');assert.equal(lifecycle.data.season.startsAt,start);
 const writes=await Promise.all([
  request(fixture,'event-admin/action',{method:'POST',actor:fixture.roles.admin,body:{requestId:randomUUID(),...envelope(3,'saveDraft',{season:season(start+DAY)},'First administrator proposed this date')}}),
  request(fixture,'event-admin/action',{method:'POST',actor:fixture.roles.secondAdmin,body:{requestId:randomUUID(),...envelope(3,'saveDraft',{season:season(start+2*DAY)},'Second administrator proposed this date')}}),
 ]);
 assert.deepEqual(writes.map(value=>value.status).sort(),[200,409]);
 const current=await state(fixture);assert.equal(current.revision,4);assert.equal(current.audit.length,4);
 assert.deepEqual(current.published,numeric(start));
 const replayAfterChange=await mutation(fixture,draftEnvelope);assert.equal(replayAfterChange.receipt.revision,2);assert.equal(replayAfterChange.state.revision,4);
 assert.deepEqual(await fixture.saveRows(),before.saves,'Administration must never rewrite player saves');
}));

test('W83 pre-start cancellation, audited rollback and disabled/restarted persistence',{timeout:120000},()=>withFixture({},async fixture=>{
 const saves=await fixture.saveRows(),start=anchor()+3*DAY;
 const published=await publish(fixture,start),target=published.state.revision;
 const canceled=await mutation(fixture,envelope(target,'cancelSchedule',{},'Cancel future event for comparison acceptance'));
 assert.equal(canceled.state.published,null);assert.equal((await calendar(fixture)).season,null);
 assert.equal(canceled.state.audit.find(entry=>entry.revision===target).canRollback,true);
 const restored=await mutation(fixture,envelope(canceled.state.revision,'rollback',{targetRevision:target},'Restore reviewed future schedule'));
 assert.deepEqual(restored.state.published,numeric(start));assert.equal(restored.state.revision,canceled.state.revision+1);assert.equal(restored.state.audit[0].action,'rollback');
 assert.equal(restored.state.audit.length,restored.state.revision,'Rollback appends history instead of rewinding it');
 const durable=await stored(fixture);
 await fixture.restart({configuration:''});
 assert.deepEqual(await stored(fixture),durable);assert.deepEqual((await state(fixture)).published,numeric(start));
 await fixture.restart({enabled:false,configuration:''});
 const disabled=await request(fixture,'event-admin/status',{actor:fixture.roles.admin});assert.deepEqual(disabled.data,{enabled:false,authorized:false,accountId:null});
 assert.equal((await request(fixture,'event-admin/state',{actor:fixture.roles.admin})).status,503);
 const retained=await calendar(fixture);assert.equal(retained.version,2);assert.equal(retained.season.startsAt,start);
 await fixture.restart({configuration:''});assert.deepEqual(await stored(fixture),durable);assert.deepEqual(await fixture.saveRows(),saves);
}));

test('W83 transactional audit failure and storage outage fail closed without environment fallback',{timeout:90000},()=>withFixture({},async fixture=>{
 const before=await stored(fixture),current=await state(fixture);
 await fixture.pool.query(`CREATE FUNCTION reject_w83_audit() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION 'isolated audit failure'; END; $$;
CREATE TRIGGER reject_w83_audit BEFORE INSERT ON pb_event_audit FOR EACH ROW EXECUTE FUNCTION reject_w83_audit();`);
 try{
  const failed=await request(fixture,'event-admin/action',{method:'POST',actor:fixture.roles.admin,body:{requestId:randomUUID(),...envelope(current.revision,'saveDraft',{season:season(anchor()+DAY)})}});
  assert.equal(failed.status,503);assert.deepEqual(await stored(fixture),before,'Control row and audit must commit together');
 }finally{await fixture.pool.query('DROP TRIGGER reject_w83_audit ON pb_event_audit; DROP FUNCTION reject_w83_audit();');}
 await fixture.pool.query('ALTER TABLE pb_event_control RENAME TO unavailable_event_control');
 try{
  const response=await request(fixture,'exploration/calendar');assert.equal(response.status,503);assert.equal(response.data.season,undefined);
  assert.equal((await request(fixture,'exploration/season')).status,503);
 }finally{await fixture.pool.query('ALTER TABLE unavailable_event_control RENAME TO pb_event_control');}
 assert.equal((await calendar(fixture)).season,null);assert.deepEqual(await stored(fixture),before);
 // A retained audit proves this database was already managed. A missing control
 // row must stop startup even when operators disable the admin interface; it
 // must never be silently seeded into an unmanaged v1 calendar.
 await publish(fixture,anchor()+DAY);
 const managed=await stored(fixture);
 await fixture.pool.query('DELETE FROM pb_event_control WHERE id=1');
 await assert.rejects(()=>fixture.restart({enabled:false,configuration:''}),/Actual mounted production server failed to start/);
 assert.equal((await request(fixture,'exploration/calendar')).status,503);
 assert.deepEqual((await fixture.pool.query('SELECT data FROM pb_event_control ORDER BY id')).rows,[],'Restart must not seed an unmanaged replacement');
 assert.deepEqual((await fixture.pool.query('SELECT revision,request_id,data FROM pb_event_audit ORDER BY revision')).rows,managed.audit);
 assert.deepEqual(await fixture.saveRows(),managed.saves);
}));

test('W83 active dates freeze and enrollment pause preserves existing dispatches, extraction and earned claims',{timeout:90000},async()=>{
 const now=anchor(),start=now-DAY,held=clearNodes(dispatch(completed(3,now,start),now,3,start));held.idle.last=Date.now();
 return withFixture({seasonStart:start,saves:{player:held}},async fixture=>{
  const saves=await fixture.saveRows(),initial=await state(fixture);assert.equal(initial.locked,true);assert.equal(initial.lockedAt,start);assert.equal(initial.permissions.canEditSchedule,false);
  for(const [action,payload] of [['saveDraft',{season:season(now+DAY)}],['cancelSchedule',{}],['rollback',{targetRevision:1}]]){
   const response=await request(fixture,'event-admin/action',{method:'POST',actor:fixture.roles.admin,body:{requestId:randomUUID(),...envelope(initial.revision,action,payload)}});
   assert.equal(response.status,409);
  }
  const beforeCalendar=await calendar(fixture),unjoined=expeditionSave(now),enrollment=reviewExploration(unjoined,{kind:'enroll'},beforeCalendar);assert.equal(enrollment.ok,true);
  const paused=await mutation(fixture,envelope(initial.revision,'pauseEnrollment'));assert.equal(paused.state.enrollmentPaused,true);
  const pausedCalendar=await calendar(fixture);assert.equal(pausedCalendar.control.enrollmentOpen,false);assert.equal(pausedCalendar.control.enrollmentPaused,true);assert.equal(pausedCalendar.season.startsAt,start);
  const blocked=applyExploration(unjoined,enrollment,pausedCalendar);assert.equal(blocked.ok,false);assert.match(blocked.reason,/paused/i);
  const enrolled=enroll(expeditionSave(now),now,start),choice={kind:'dispatch',slot:pausedCalendar.slot,region:0,crew:enrolled.active,supply:'none'};
  const review=reviewExploration(enrolled,choice,pausedCalendar);assert.equal(review.ok,true,review.reason);assert.equal(review.review.details.terms.seasonStart,start);
  const dispatched=applyExploration(enrolled,review,pausedCalendar);assert.equal(dispatched.ok,true,dispatched.reason);assert.equal(dispatched.save.operations.active.discovery.seasonStart,start);
  const extracted=extract(held);assert.equal(extracted.operations.exploration.total,4);assert.equal(extracted.operations.exploration.season.start,start);
  const row=seasonChallengeView(extracted,null).rows.find(value=>value.cadence==='daily'&&value.ready);assert.ok(row);
  const claim=reviewSeasonChallenge(extracted,{cadence:row.cadence,period:row.period}),claimed=applySeasonChallenge(extracted,claim);assert.equal(claimed.ok,true,claimed.reason);
  assert.equal(claimed.save.bones,extracted.bones+300);assert.equal(claimed.save.idle.herbs,extracted.idle.herbs+3);assert.equal(applySeasonChallenge(claimed.save,claim).ok,false);
  await fixture.restart({configuration:''});assert.equal((await state(fixture)).enrollmentPaused,true);assert.equal((await state(fixture)).lockedAt,start);
  assert.deepEqual(await fixture.saveRows(),saves,'Pausing must leave stored player progress byte-for-byte equivalent');
 });
});

test('W83 durable opening and closing boundaries survive restart and backward server clocks',{timeout:120000},()=>withFixture({},async fixture=>{
 const start=anchor()+DAY,published=await publish(fixture,start),saves=await fixture.saveRows();
 let clock=start;
 const service=new EventAdminService(new EventAdminStore(fixture.pool),{administrators:[fixture.roles.admin.user.id],clock:()=>clock});
 const opened=await service.runtime();assert.equal(opened.lifecycle.state,'active');
 let protectedState=await state(fixture);assert.equal(protectedState.lockedAt,start);assert.equal(protectedState.clockProtected,true);assert.equal(protectedState.lifecycle.state,'active');
 assert.equal(protectedState.revision,published.state.revision+1);assert.equal((await request(fixture,'exploration/calendar')).status,503);
 await fixture.restart({configuration:''});protectedState=await state(fixture);assert.equal(protectedState.lockedAt,start);assert.equal(protectedState.permissions.canEditSchedule,false);assert.equal((await request(fixture,'exploration/season')).status,503);
 clock=start+SEASON_DURATION;
 const closed=await service.runtime();assert.equal(closed.lifecycle.state,'closed');assert.equal(closed.calendar.control.enrollmentOpen,false);
 await fixture.restart({configuration:''});protectedState=await state(fixture);assert.equal(protectedState.closedAt,start+SEASON_DURATION);assert.equal(protectedState.clockProtected,true);assert.equal(protectedState.lifecycle.state,'closed');
 assert.equal(protectedState.permissions.canResumeEnrollment,false);assert.equal((await request(fixture,'exploration/calendar')).status,503);
 for(const action of ['cancelSchedule','resumeEnrollment']){
  const response=await request(fixture,'event-admin/action',{method:'POST',actor:fixture.roles.admin,body:{requestId:randomUUID(),...envelope(protectedState.revision,action)}});assert.ok([409,503].includes(response.status));
 }
 assert.deepEqual(await fixture.saveRows(),saves);
}));

test('W83 unmanaged legacy calendars remain version 1; closed imports retain earned claim evidence',{timeout:90000},async()=>{
 const now=anchor(),start=now-SEASON_DURATION-DAY,earned=completed(3,start+DAY,start);earned.idle.last=Date.now();
 return withFixture({seasonStart:start,adminEnabled:false,saves:{player:earned}},async fixture=>{
  const saves=await fixture.saveRows(),legacy=await calendar(fixture);assert.equal(legacy.version,1);assert.equal(Object.hasOwn(legacy,'control'),false);
  await fixture.restart({enabled:true});const imported=await state(fixture);assert.equal(imported.lifecycle.state,'closed');assert.equal(imported.closedAt,start+SEASON_DURATION);assert.equal(imported.locked,true);
  assert.equal((await calendar(fixture)).version,2);assert.deepEqual(await fixture.saveRows(),saves);
  const row=seasonChallengeView(earned,null).rows.find(value=>value.cadence==='daily'&&value.ready);assert.ok(row);
  const claimed=applySeasonChallenge(earned,reviewSeasonChallenge(earned,{cadence:'daily',period:row.period}));assert.equal(claimed.ok,true);assert.equal(claimed.save.bones,earned.bones+300);
 });
});
