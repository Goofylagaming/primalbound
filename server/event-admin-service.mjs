import {createHash} from 'node:crypto';
import {explorationCalendar} from '../web/src/explorationCatalog.js';
import {seasonLifecycle} from './season-lifecycle.mjs';
import {EVENT_ADMIN_LEAD_MS,checkedControl,checkedEnvelope,checkedNow,checkedSeason,eventProblem,eventStateFlags,auditView,rollbackEligibility} from './event-admin-rules.mjs';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const clone=value=>structuredClone(value);
const PAGE_SIZE=20;
const MAX_REVISION=1000000000;
const summaries=Object.freeze({
 saveDraft:'Save this draft without changing the player calendar.',
 discardDraft:'Discard only the pending draft. The published schedule stays in place.',
 publishDraft:'Publish the reviewed 28-day Season Zero schedule. Dates lock when it opens.',
 cancelSchedule:'Cancel this future schedule and clear its pending draft. Existing player records are not changed.',
 rollback:'Restore the selected published snapshot and clear the pending draft. No player progress is rolled back.',
 pauseEnrollment:'Pause new enrollment only. Existing participants, eligible expeditions and earned claims continue.',
 resumeEnrollment:'Resume new enrollment within the original published dates. No previous progress is reset.'
});

/** One durable schedule authority shared by admin actions and public calendars. */
export class EventAdminService{
 constructor(store,{administrators=[],clock=Date.now,legacySeason=null}={}){
  this.store=store;this.administrators=new Set(administrators);this.clock=clock;
  this.legacySeason=checkedSeason(legacySeason,{stored:true});
 }
 isAdministrator(actor){return Boolean(actor?.id&&this.administrators.has(actor.id));}
 actor(actor){
  if(!actor?.id)eventProblem(401,'Sign in to your Primalbound account first.');
  if(!this.isAdministrator(actor))eventProblem(403,'This account is not an event administrator.');
  return {id:actor.id,username:actor.username};
 }
 async initialize({enabled=false}={}){
  return this.store.transaction(async tx=>{
   const now=checkedNow(this.clock());
   let state=checkedControl(tx.state);
   // Verify one coherent authority before considering environment import or
   // lifecycle observation. Partial restores must fail with administration off
   // as well as on; neither a lost history nor a stale control is a fresh install.
   const latest=(await tx.page(MAX_REVISION+1,1))[0];
   if(state.managed){
    if(!latest||latest.revision!==state.revision||!same(latest.after,state)||typeof latest.requestId!=='string'||!same(await tx.request(latest.requestId),latest))
     eventProblem(503,'The durable event history does not match its control record. Restore a coherent event database before starting the service.');
   }else if(latest)eventProblem(503,'The durable event history conflicts with unmanaged configuration. The previous managed schedule must be recovered before starting the service.');
   if(state.managed){
    // Clearing an imported environment setting is allowed. A changed nonempty
    // setting cannot silently replace either its imported or published value.
    if(this.legacySeason!==null&&!same(this.legacySeason,state.bootstrapSeason))throw Error('Legacy season configuration conflicts with managed event controls. Use the reviewed event controls or clear the legacy setting.');
    return this.observe(tx,state,now);
   }
   if(!enabled)return state;
   const next={...state,managed:true,revision:state.revision+1,bootstrapSeason:clone(this.legacySeason),published:clone(this.legacySeason)};
   if(next.published&&now>=next.published.startsAt)next.lockedAt=next.published.startsAt;
   if(next.published&&now>=next.published.endsAt)next.closedAt=next.published.endsAt;
   await this.commit(tx,state,next,{requestId:'system:initialize',fingerprint:'system:initialize',action:'initialize',actor:null,reason:'Event controls initialized from the existing launch configuration; no new season was scheduled.',at:now});
   return next;
  });
 }
 async commit(tx,before,after,entry){
  checkedControl(after);
  if(after.revision>MAX_REVISION)eventProblem(503,'Event history capacity needs operator review. Nothing changed.');
  await tx.put(after);
  await tx.append({...entry,revision:after.revision,before:clone(before),after:clone(after)});
 }
 async observe(tx,state,now){
  if(!state.managed||!state.published)return state;
  const next=clone(state);
  if(now>=state.published.startsAt&&next.lockedAt===null)next.lockedAt=state.published.startsAt;
  if(now>=state.published.endsAt&&next.closedAt===null)next.closedAt=state.published.endsAt;
  if(same(next,state))return state;
  next.revision++;
  const closed=next.closedAt!==state.closedAt;
  await this.commit(tx,state,next,{requestId:'system:'+(closed?'closed:':'locked:')+state.published.startsAt,
   fingerprint:'system',action:closed?'seasonClosed':'scheduleLocked',actor:null,
   reason:closed?'The published season closed. Earned claims and previously eligible expeditions are retained.':'The published season opened. Its original dates are permanently locked.',at:now});
  return next;
 }
 requireManaged(state){if(!state.managed)eventProblem(503,'Event controls have not been activated by the server operator.');}
 requireClock(state,now){if(eventStateFlags(state,now).clockProtected)eventProblem(503,'The server clock precedes a retained season boundary. The event calendar is protected; earned progress is unchanged.');}
 async runtime({storageHealthy=()=>true}={}){
  return this.store.transaction(async tx=>{
   const now=checkedNow(this.clock());
   let state=checkedControl(tx.state);
   if(!state.managed)return {calendar:explorationCalendar(now,this.legacySeason?.startsAt??null),lifecycle:seasonLifecycle(now,this.legacySeason)};
   if(!storageHealthy())eventProblem(503,'The event calendar is protected while durable storage is unavailable. Earned progress is unchanged.');
   state=await this.observe(tx,state,now);this.requireClock(state,now);
   const flags=eventStateFlags(state,now);
   const control={revision:state.revision,enrollmentOpen:flags.lifecycle.enrollmentOpen,enrollmentPaused:state.enrollmentPaused};
   return {calendar:{...explorationCalendar(now,state.published?.startsAt??null),version:2,control},lifecycle:{...flags.lifecycle,version:2,control}};
  });
 }
 async page(tx,state,now,before=MAX_REVISION+1){
  const rows=await tx.page(before,PAGE_SIZE+1),entries=rows.slice(0,PAGE_SIZE).map(row=>auditView(row,state,now));
  return {entries,nextBeforeRevision:rows.length>PAGE_SIZE?entries.at(-1).revision:null};
 }
 async view(tx,state,actor,now){
  const flags=eventStateFlags(state,now),page=await this.page(tx,state,now);
  const control={revision:state.revision,enrollmentOpen:flags.lifecycle.enrollmentOpen,enrollmentPaused:state.enrollmentPaused};
  return {version:1,accountId:actor.id,now,revision:state.revision,published:clone(state.published),draft:clone(state.draft),
   enrollmentPaused:state.enrollmentPaused,lockedAt:state.lockedAt,closedAt:state.closedAt,locked:flags.locked,clockProtected:flags.clockProtected,
   lifecycle:{...flags.lifecycle,version:2,control},
   permissions:{canEditSchedule:!flags.locked&&!flags.clockProtected,
    canPauseEnrollment:Boolean(state.published&&!flags.closed&&!state.enrollmentPaused),
    canResumeEnrollment:Boolean(state.published&&!flags.closed&&state.enrollmentPaused&&!flags.clockProtected)},
   audit:page.entries,nextAuditBeforeRevision:page.nextBeforeRevision};
 }
 async read(actor){
  actor=this.actor(actor);
  return this.store.transaction(async tx=>{
   const now=checkedNow(this.clock());
   let state=checkedControl(tx.state);this.requireManaged(state);
   state=await this.observe(tx,state,now);return this.view(tx,state,actor,now);
  });
 }
 async audit(actor,before=MAX_REVISION+1){
  actor=this.actor(actor);
  if(!Number.isSafeInteger(before)||before<1||before>MAX_REVISION+1)eventProblem(400,'Choose a valid audit-history page.');
  return this.store.transaction(async tx=>{
   const now=checkedNow(this.clock());
   let state=checkedControl(tx.state);this.requireManaged(state);state=await this.observe(tx,state,now);
   return {accountId:actor.id,...await this.page(tx,state,now,before)};
  });
 }
 async planned(tx,state,actor,envelope,now){
  this.requireManaged(state);
  if(envelope.expectedRevision!==state.revision)eventProblem(409,'Event controls changed. Refresh and review the current revision before confirming.');
  const flags=eventStateFlags(state,now),{action,payload,reason}=envelope,next=clone(state);
  const scheduleAction=['saveDraft','discardDraft','publishDraft','cancelSchedule','rollback'].includes(action);
  if(scheduleAction&&flags.locked)eventProblem(409,'The published dates are permanently locked. Pause new enrollment instead; existing progress and claims are retained.');
  if(flags.clockProtected&&action!=='pauseEnrollment')this.requireClock(state,now);
  const future=season=>{if(!season||season.startsAt<now+EVENT_ADMIN_LEAD_MS)eventProblem(409,'Choose a start at least five minutes after the current server time, then review again.');};
  if(action==='saveDraft'){
   const season=checkedSeason(payload.season);future(season);
   next.draft={season,reason,updatedAt:now,updatedBy:actor};
  }else if(action==='discardDraft'){
   if(!state.draft)eventProblem(409,'There is no pending draft to discard.');next.draft=null;
  }else if(action==='publishDraft'){
   if(!state.draft)eventProblem(409,'Save and review a draft before publishing.');future(state.draft.season);
   if(same(state.draft.season,state.published))eventProblem(409,'That draft already matches the published schedule. Discard it or review different dates.');
   next.published=clone(state.draft.season);next.draft=null;next.enrollmentPaused=false;
  }else if(action==='cancelSchedule'){
   if(!state.published)eventProblem(409,'There is no published future schedule to cancel.');
   next.published=null;next.draft=null;next.enrollmentPaused=false;
  }else if(action==='rollback'){
   if(payload.targetRevision>=state.revision)eventProblem(409,'Choose an earlier published snapshot.');
   const entry=await tx.revision(payload.targetRevision),eligibility=rollbackEligibility(state,entry,now);
   if(!eligibility.canRollback)eventProblem(409,eligibility.rollbackReason);
   next.published=clone(entry.after.published);next.draft=null;
   // Recovery changes the future schedule only, never historical ownership or
   // eligibility. A restored schedule starts with its recorded pause setting.
   next.enrollmentPaused=Boolean(next.published&&entry.after.enrollmentPaused);
  }else if(action==='pauseEnrollment'||action==='resumeEnrollment'){
   if(!state.published||flags.closed)eventProblem(409,'There is no open or upcoming published season to change enrollment for.');
   const paused=action==='pauseEnrollment';
   if(state.enrollmentPaused===paused)eventProblem(409,paused?'New enrollment is already paused.':'New enrollment is already enabled within the published dates.');
   next.enrollmentPaused=paused;
  }
  if(next.published&&now>=next.published.startsAt)next.lockedAt=next.published.startsAt;
  if(next.published&&now>=next.published.endsAt)next.closedAt=next.published.endsAt;
  return next;
 }
 async preview(actor,body){
  actor=this.actor(actor);const envelope=checkedEnvelope(body);
  return this.store.transaction(async tx=>{
   const now=checkedNow(this.clock());
   const state=checkedControl(tx.state),next=await this.planned(tx,state,actor,envelope,now);
   return {accountId:actor.id,now,preview:{action:envelope.action,expectedRevision:state.revision,summary:summaries[envelope.action],
    publishedBefore:clone(state.published),publishedAfter:clone(next.published),draftAfter:clone(next.draft),
    enrollmentPausedAfter:next.enrollmentPaused,locked:eventStateFlags(next,now).locked}};
  });
 }
 async mutate(actor,body){
  actor=this.actor(actor);const envelope=checkedEnvelope(body,{mutation:true});
  const fingerprint=createHash('sha256').update(JSON.stringify({actor:actor.id,...envelope})).digest('hex');
  return this.store.transaction(async tx=>{
   const now=checkedNow(this.clock());
   const state=checkedControl(tx.state);this.requireManaged(state);
   const previous=await tx.request(envelope.requestId);
   if(previous){
    if(previous.actor?.id!==actor.id||previous.fingerprint!==fingerprint)eventProblem(409,'That request ID was already used for different event terms. Review again with a new request.');
    // A retry must preserve its original receipt while exposing current durable
    // boundaries. Recording this observation never reapplies the user's action.
    const current=await this.observe(tx,state,now);
    return {state:await this.view(tx,current,actor,now),receipt:{revision:previous.revision,action:previous.action,requestId:envelope.requestId,replayed:true}};
   }
   const next=await this.planned(tx,state,actor,envelope,now);next.revision++;
   await this.commit(tx,state,next,{requestId:envelope.requestId,fingerprint,action:envelope.action,actor,reason:envelope.reason,at:now});
   return {state:await this.view(tx,next,actor,now),receipt:{revision:next.revision,action:envelope.action,requestId:envelope.requestId,replayed:false}};
  });
 }
}
