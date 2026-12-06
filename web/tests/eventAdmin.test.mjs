import test from 'node:test';
import assert from 'node:assert/strict';
import {createEventAdminClient} from '../src/eventAdminClient.js';
import {eventChangeReason,eventLifecycle,eventPlayerPreview,eventScheduleLocked,seasonFromAestInput,toAestInput} from '../src/eventAdminView.js';
import {seasonCalendarView} from '../src/seasonCalendarView.js';
import {SEASON_DURATION} from '../src/explorationClock.js';

const ACCOUNT='4aa33f6e-7565-4e31-813a-7b87def6e985';
const NOW=Date.UTC(2027,0,1),START=NOW+86400000;
const published={version:1,id:'season-zero',startsAt:START,endsAt:START+SEASON_DURATION};
const state=()=>({version:1,accountId:ACCOUNT,now:NOW,revision:3,published:null,draft:null,enrollmentPaused:false,locked:false,clockProtected:false,
 lockedAt:null,closedAt:null,lifecycle:{state:'unscheduled'},permissions:{canEditSchedule:true,canPauseEnrollment:false,canResumeEnrollment:false},audit:[],nextAuditBeforeRevision:null});
const response=(data,status=200)=>({ok:status>=200&&status<300,status,json:async()=>data});
const envelope=()=>({expectedRevision:3,action:'publishDraft',reason:'Pilot dates approved',payload:{},requestId:'a7e241fc-5a7e-4610-9d88-45a46e4a0504'});

test('Brisbane input creates canonical UTC dates and a fixed 28-day window in every device timezone',()=>{
 const before=process.env.TZ;
 try{
  for(const timezone of ['Etc/UTC','America/Los_Angeles','Australia/Sydney']){
   process.env.TZ=timezone;
   const season=seasonFromAestInput('2028-02-29T00:15');
   assert.equal(season.startsAt,'2028-02-28T14:15:00.000Z');
   assert.equal(season.endsAt,'2028-03-27T14:15:00.000Z');
   assert.equal(Date.parse(season.endsAt)-Date.parse(season.startsAt),SEASON_DURATION);
   assert.equal(toAestInput(season.startsAt),'2028-02-29T00:15');
  }
 }finally{if(before===undefined)delete process.env.TZ;else process.env.TZ=before;}
});
test('blank and impossible Brisbane dates fail without inventing a schedule',()=>{
 for(const value of ['',null,'2027-02-29T09:00','2028-04-31T09:00','2028-01-01T24:00','2028-13-01T09:00','2028-01-01T09:60','2028-01-01T09:00Z','2025-12-31T23:59'])assert.throws(()=>seasonFromAestInput(value));
 assert.equal(toAestInput(null),'');assert.equal(toAestInput('unavailable'),'');
});
test('audit reasons are trimmed, bounded and reject line breaks and control characters',()=>{
 assert.equal(eventChangeReason('  Approved pilot dates  '),'Approved pilot dates');
 for(const value of ['', 'tiny','x'.repeat(241),'Dates\nchanged','Dates\tchanged','Reason\u007fchanged'])assert.throws(()=>eventChangeReason(value));
});
test('admin player preview and player calendar use identical lifecycle wording',()=>{
 for(const now of [NOW,START,START+SEASON_DURATION])for(const paused of [false,true]){
  const calendar={version:2,now,season:{id:'season-zero',startsAt:START,endsAt:START+SEASON_DURATION},control:{revision:3,enrollmentPaused:paused,enrollmentOpen:!paused&&now>=START&&now<START+SEASON_DURATION}};
  assert.deepEqual(eventPlayerPreview(published,paused,now,3),seasonCalendarView(calendar));
 }
 assert.equal(eventPlayerPreview(null,false,NOW).state,'unscheduled');
 assert.equal(eventPlayerPreview(published,true,START,3,true).state,'unavailable');
});
test('opening locks dates immediately and clock protection retains the authoritative lifecycle',()=>{
 const s={...state(),published};
 assert.equal(eventScheduleLocked(s,START-1),false);assert.equal(eventScheduleLocked(s,START),true);
 assert.equal(eventLifecycle(s,NOW),'scheduled');assert.equal(eventLifecycle(s,START),'active');
 assert.equal(eventLifecycle(s,START+SEASON_DURATION),'closed');
 s.clockProtected=true;s.lifecycle.state='closed';
 assert.equal(eventScheduleLocked(s,NOW),true);assert.equal(eventLifecycle(s,NOW),'closed');
});
test('private reads use the mount-aware API, account pin, no cache and same-origin session',async()=>{
 const calls=[];
 const client=createEventAdminClient({pathname:'/web/',fetcher:async(path,options)=>{calls.push({path,options});return response(state());}});
 await client.state(ACCOUNT);
 assert.equal(calls[0].path,'/web/api/event-admin/state');
 assert.equal(calls[0].options.headers['X-Primalbound-Account'],ACCOUNT);
 assert.equal(calls[0].options.cache,'no-store');assert.equal(calls[0].options.credentials,'same-origin');
 assert.equal(calls[0].options.method,'GET');assert.equal(calls[0].options.body,undefined);
});
test('capability discovery contains no actor supplied by the browser',async()=>{
 let sent;
 const client=createEventAdminClient({pathname:'/',fetcher:async(path,options)=>{sent={path,options};return response({enabled:true,authorized:false,accountId:ACCOUNT});}});
 assert.equal((await client.status()).authorized,false);
 assert.equal(sent.path,'/api/event-admin/status');assert.deepEqual(sent.options.headers,{});
});
test('mismatched identity and malformed successful state fail closed',async()=>{
 for(const payload of [{...state(),accountId:'another-account'},{...state(),now:'2027-01-01'},{...state(),published:{}},{...state(),permissions:{}}]){
  const client=createEventAdminClient({fetcher:async()=>response(payload)});
  await assert.rejects(client.state(ACCOUNT),/account changed|could not be verified/);
 }
});
test('server account-change errors remain distinguishable from ordinary revision conflicts',async()=>{
 const client=createEventAdminClient({fetcher:async()=>response({error:'The signed-in account changed. Refresh before reviewing event controls.'},409)});
 await assert.rejects(client.state(ACCOUNT),error=>error.status===409&&error.accountChanged===true);
});
test('preview is a separate read-only envelope with exact reviewed revision and explicit intent',async()=>{
 let sent;
 const approved=envelope();delete approved.requestId;
 const preview={action:approved.action,expectedRevision:3,summary:'Publish the reviewed schedule.',publishedBefore:null,publishedAfter:published,draftAfter:null,enrollmentPausedAfter:false,locked:false};
 const client=createEventAdminClient({pathname:'/primalbound/',fetcher:async(path,options)=>{sent={path,options};return response({accountId:ACCOUNT,now:NOW,preview});}});
 assert.deepEqual((await client.preview(ACCOUNT,approved)).preview,preview);
 assert.equal(sent.path,'/primalbound/api/event-admin/preview');
 assert.deepEqual(JSON.parse(sent.options.body),approved);
 assert.equal(sent.options.headers['X-Primalbound-Event-Admin'],'1');
 assert.equal(sent.options.headers['X-Primalbound-Account'],ACCOUNT);
 assert.equal(sent.options.headers['Content-Type'],'application/json');
});
test('uncertain action retry uses the same reviewed request and accepts its original receipt',async()=>{
 const sent=[],approved=envelope();let attempt=0;
 const client=createEventAdminClient({fetcher:async(path,options)=>{
  sent.push({path,body:JSON.parse(options.body)});
  if(attempt++===0)throw Error('transport lost after commit');
  return response({state:{...state(),revision:8,published,lifecycle:{state:'scheduled'}},receipt:{revision:4,action:approved.action,requestId:approved.requestId,replayed:true}});
 }});
 await assert.rejects(client.action(ACCOUNT,approved),error=>error.uncertain&&error.status===0);
 const recovered=await client.action(ACCOUNT,approved);
 assert.deepEqual(sent[0],sent[1]);assert.equal(sent[1].body.expectedRevision,3);
 assert.equal(recovered.receipt.revision,4);assert.equal(recovered.state.revision,8);
 assert.equal(recovered.receipt.replayed,true);
});
test('unverified action receipt is uncertain and never reported as confirmed',async()=>{
 const approved=envelope();
 const client=createEventAdminClient({fetcher:async()=>response({state:state(),receipt:{action:approved.action,requestId:'wrong-request',revision:4}})});
 await assert.rejects(client.action(ACCOUNT,approved),error=>error.uncertain===true);
});
test('stale mutation reports a conflict without silently rebasing or retrying',async()=>{
 let calls=0;
 const client=createEventAdminClient({fetcher:async()=>{calls++;return response({error:'Event controls changed. Refresh and review the current revision before confirming.'},409);}});
 await assert.rejects(client.action(ACCOUNT,envelope()),error=>error.status===409&&!error.uncertain);
 assert.equal(calls,1);
});
test('audit pagination remains private and uses the exclusive cursor',async()=>{
 let sent;
 const client=createEventAdminClient({pathname:'/web/',fetcher:async(path,options)=>{sent={path,options};return response({accountId:ACCOUNT,entries:[],nextBeforeRevision:null});}});
 await client.audit(ACCOUNT,12);
 assert.equal(sent.path,'/web/api/event-admin/audit?beforeRevision=12');assert.equal(sent.options.headers['X-Primalbound-Account'],ACCOUNT);
});
