import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ArrowLeft,CalendarClock,CheckCircle2,Clock3,History,LockKeyhole,RefreshCw,ShieldCheck} from 'lucide-react';
import {eventAdminClient} from './eventAdminClient.js';
import {EVENT_ACTIONS,eventChangeReason,eventLifecycle,eventPlayerPreview,eventScheduleLocked,formatSeasonTime,seasonFromAestInput,toAestInput} from './eventAdminView.js';
import './eventAdmin.css';

const actionName=action=>EVENT_ACTIONS[action]?.title||({initialize:'Controls initialized',scheduleLocked:'Season opened · dates locked',seasonClosed:'Season closed'}[action]??action);
const utc=value=>new Date(value).toISOString();

export function EventSeasonWindow({season,empty='No season is scheduled.'}){
 if(!season)return <p className="event-admin-empty">{empty}</p>;
 return <dl className="event-admin-window">
  <div><dt>Opens</dt><dd><time dateTime={utc(season.startsAt)}>{formatSeasonTime(season.startsAt)}</time><small>{utc(season.startsAt)} UTC</small></dd></div>
  <div><dt>Closes</dt><dd><time dateTime={utc(season.endsAt)}>{formatSeasonTime(season.endsAt)}</time><small>{utc(season.endsAt)} UTC</small></dd></div>
 </dl>;
}

export function EventPlayerPreview({season,paused,now,draft=false,clockProtected=false}){
 const view=eventPlayerPreview(season,paused,now,0,clockProtected);
 return <section className="event-player-preview" aria-label="Player calendar preview">
  <span className="event-admin-eyebrow">{draft?'Player calendar if this draft is published':'Player calendar after this change'}</span>
  <h4>Expedition Season Zero</h4><p><strong>{view.title}.</strong> {view.message}</p>
  {view.window&&<p>{view.window}</p>}
  <span className="event-admin-preview-button" aria-disabled="true">Review Season Zero enrollment · {view.enrollmentOpen?'available':'unavailable'}</span>
 </section>;
}

export function EventChangeReview({review,busy,onConfirm,onCancel,panelRef}){
 const {request,preview,now,uncertain}=review;
 const draft=request.action==='saveDraft'?preview.draftAfter?.season:null;
 return <section className="event-change-review" aria-label="Event change review" tabIndex={-1} ref={panelRef}
  onKeyDown={event=>{if(event.key==='Escape'&&!busy&&!uncertain){event.preventDefault();event.stopPropagation();onCancel();}}}>
  <header><span className="event-admin-eyebrow">{uncertain?'Confirmation pending':'Preview only · Nothing saved yet'}</span><h3>{actionName(request.action)}</h3></header>
  <p>{preview.summary}</p>
  <p className="event-admin-review-revision">Reviewed revision <strong>{request.expectedRevision}</strong>{request.action==='rollback'&&<> · Restore snapshot <strong>{request.payload.targetRevision}</strong></>}</p>
  <div className="event-admin-comparison">
   <section aria-label="Published before change"><h4>Published now</h4><EventSeasonWindow season={preview.publishedBefore}/></section>
   <section aria-label="Published after change"><h4>Published after confirmation</h4><EventSeasonWindow season={preview.publishedAfter}/></section>
  </div>
  {draft&&<section className="event-admin-draft-preview"><h4>Private draft after confirmation</h4><EventSeasonWindow season={draft}/><p>This draft stays private until a separate publication is reviewed and confirmed.</p></section>}
  <EventPlayerPreview season={draft||preview.publishedAfter} paused={draft?false:preview.enrollmentPausedAfter} now={now} draft={Boolean(draft)} clockProtected={review.clockProtected}/>
  <div className="event-admin-review-reason"><strong>Recorded reason</strong><p>{request.reason}</p></div>
  {uncertain&&<p role="alert">The server result was not confirmed. Retry the same change to recover its receipt. The reviewed revision, reason and request ID stay unchanged.</p>}
  <div className="event-admin-actions"><button type="button" className="event-admin-primary" disabled={busy} onClick={onConfirm}>{busy?'Confirming change…':uncertain?'Retry same change':EVENT_ACTIONS[request.action].confirm}</button>
   <button type="button" disabled={busy||uncertain} onClick={onCancel}>Cancel review</button></div>
 </section>;
}

export function EventAdminWorkspace({state,start,reason,onStart,onReason,onReview,busy=false,review=null,conflicted=false,onEarlier,loadingEarlier=false,now=state.now}){
 const lifecycle=eventLifecycle(state,now),locked=eventScheduleLocked(state,now);
 const disabled=busy||Boolean(review)||conflicted;
 const editable=state.permissions.canEditSchedule&&!locked;
 let proposed=null;
 try{proposed=seasonFromAestInput(start);}catch{}
 return <>
  <section className="event-admin-published" aria-labelledby="event-published-title">
   <header className="event-admin-section-heading"><div><span className="event-admin-eyebrow">Authoritative server calendar</span><h3 id="event-published-title">Published season</h3></div><span className={'event-admin-badge is-'+lifecycle}>{lifecycle[0].toUpperCase()+lifecycle.slice(1)}</span></header>
   <div className="event-admin-facts"><div><CalendarClock size={19}/><span><small>Season</small><strong>Season Zero</strong></span></div><div><Clock3 size={19}/><span><small>Duration</small><strong>28 days</strong></span></div><div><LockKeyhole size={19}/><span><small>Schedule</small><strong>{locked?'Locked':'Editable before opening'}</strong></span></div><div><ShieldCheck size={19}/><span><small>Revision</small><strong>{state.revision}</strong></span></div></div>
   <EventSeasonWindow season={state.published}/>
   {!state.published&&<p>Save a private draft to begin. Players see an unscheduled season until publication is confirmed.</p>}
   {locked&&<p className="event-admin-lock-note"><LockKeyhole size={17}/> The original dates are locked. Existing enrollment, dispatched expeditions and earned rewards are retained.</p>}
   {state.clockProtected&&<p role="alert" className="event-admin-alert">Clock protection is active. The server clock precedes a retained season boundary. The player calendar stays unavailable until the clock is corrected; existing progress remains intact.</p>}
   <p className="event-admin-enrollment"><strong>New enrollment:</strong> {lifecycle==='closed'?'Closed':state.enrollmentPaused?'Paused':lifecycle==='active'&&!state.clockProtected?'Open':lifecycle==='scheduled'?'Opens at the published start':'Unavailable'}.</p>
   <p className="event-admin-muted">Pausing affects new enrollment only. Enrolled explorers keep their original dates, eligible expeditions and earned claims.</p>
   <div className="event-admin-actions">
    {state.published&&<button type="button" disabled={disabled||!editable} onClick={()=>onReview('cancelSchedule',{})}>Review cancellation</button>}
    {state.permissions.canPauseEnrollment&&<button type="button" disabled={disabled||lifecycle==='closed'} onClick={()=>onReview('pauseEnrollment',{})}>Review enrollment pause</button>}
    {state.permissions.canResumeEnrollment&&<button type="button" disabled={disabled||lifecycle==='closed'} onClick={()=>onReview('resumeEnrollment',{})}>Review enrollment resume</button>}
   </div>
  </section>

  <section className="event-admin-draft" aria-labelledby="event-draft-title">
   <header className="event-admin-section-heading"><div><span className="event-admin-eyebrow">Private · Invisible to players</span><h3 id="event-draft-title">Season schedule draft</h3></div><span className="event-admin-badge">{state.draft?'Draft pending':'No saved draft'}</span></header>
   {state.draft&&<div className="event-admin-saved-draft"><h4>Saved private draft</h4><EventSeasonWindow season={state.draft.season}/><p>Saved by <strong>{state.draft.updatedBy.username}</strong> · {formatSeasonTime(state.draft.updatedAt)}</p><p className="event-admin-muted">{state.draft.reason}</p>
    <div className="event-admin-actions"><button type="button" className="event-admin-primary" disabled={disabled||!editable} onClick={()=>onReview('publishDraft',{})}>Review publication</button><button type="button" disabled={disabled||!editable} onClick={()=>onReview('discardDraft',{})}>Review discarding draft</button></div>
   </div>}
   <form onSubmit={event=>{event.preventDefault();onReview('saveDraft');}}>
    <label htmlFor="event-season-start">Season start (Brisbane/AEST)</label>
    <input id="event-season-start" type="datetime-local" min="2026-01-01T00:00" max="2099-12-31T23:59" step="60" value={start} disabled={disabled||!editable} onChange={event=>onStart(event.target.value)} aria-describedby="event-season-timing"/>
    <p id="event-season-timing" className="event-admin-muted">Brisbane time is AEST (UTC+10), regardless of your device timezone. Choose a start at least five minutes after the server time. The end is fixed at 28 days.</p>
    {proposed?<div className="event-admin-calculated"><h4>Calculated 28-day window</h4><EventSeasonWindow season={proposed}/></div>:<p className="event-admin-muted">Choose a valid start to see its AEST and UTC window.</p>}
    <button type="submit" disabled={disabled||!editable}>Review draft</button>
   </form>
   {!editable&&<p className="event-admin-muted">Schedule editing is unavailable after the season opens or while clock protection is active.</p>}
  </section>

  <section className="event-admin-reason" aria-label="Event change reason"><label htmlFor="event-change-reason">Reason for this change</label><textarea id="event-change-reason" value={reason} minLength={5} maxLength={240} rows={3} disabled={disabled} onChange={event=>onReason(event.target.value)} placeholder="Explain the change for the audit history." aria-describedby="event-reason-help"/><p id="event-reason-help" className="event-admin-muted">Required for every change · 5–240 characters · Recorded with your account and the server time.</p></section>

  <section className="event-admin-history" aria-labelledby="event-history-title"><header className="event-admin-section-heading"><div><span className="event-admin-eyebrow">Account · Time · Reason</span><h3 id="event-history-title"><History size={20}/> Event audit history</h3></div><span className="event-admin-badge">{state.audit.length} shown</span></header>
   <p className="event-admin-muted">Restoration changes an eligible future schedule. It never rolls back player saves. Every restored snapshot is reviewed and recorded as a new change.</p>
   {state.audit.length===0?<p>No changes have been recorded.</p>:<ol className="event-admin-audit-list">{state.audit.map(entry=><li key={entry.revision}><article aria-label={'Event revision '+entry.revision}>
    <header><h4>{actionName(entry.action)}</h4><span>Revision {entry.revision}</span></header><p className="event-admin-audit-meta"><strong>{entry.actor?.username||'Server'}</strong> · <time dateTime={utc(entry.at)}>{formatSeasonTime(entry.at)}</time></p><p>{entry.reason}</p>
    <details><summary>Published snapshot at revision {entry.revision}</summary><EventSeasonWindow season={entry.publishedAfter}/><p>New enrollment {entry.enrollmentPausedAfter?'paused':'enabled within the published window'}.</p></details>
    {entry.canRollback?<button type="button" disabled={disabled||!editable} aria-label={'Review rollback to revision '+entry.revision} onClick={()=>onReview('rollback',{targetRevision:entry.revision})}>Review rollback</button>:entry.rollbackReason&&<small className="event-admin-muted">{entry.rollbackReason}</small>}
   </article></li>)}</ol>}
   {state.nextAuditBeforeRevision!==null&&<button type="button" disabled={disabled||loadingEarlier} onClick={onEarlier}>{loadingEarlier?'Loading earlier changes…':'Load earlier changes'}</button>}
  </section>
 </>;
}

function EventAdminSession({accountId,username,onBack}){
 const [state,setState]=useState(null),[start,setStart]=useState(''),[reason,setReason]=useState(''),[review,setReview]=useState(null);
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[message,setMessage]=useState(''),[denied,setDenied]=useState(false),[conflicted,setConflicted]=useState(false),[loadingEarlier,setLoadingEarlier]=useState(false),[,setPulse]=useState(0);
 const alive=useRef(true),generation=useRef(0),lock=useRef(false),controller=useRef(null),received=useRef(0),heading=useRef(null),reviewPanel=useRef(null),opener=useRef(null),returnFocus=useRef(null);
 const currentNow=state?state.now+Math.max(0,Math.floor(performance.now()-received.current)):0;
 function install(next,{replaceForm=false}={}){
  received.current=performance.now();setState(next);
  if(replaceForm)setStart(toAestInput(next.draft?.season.startsAt??next.published?.startsAt));
 }
 function report(error){
  setError(error.message||'Event controls could not complete that request.');
  if(error.status===401||error.status===403||error.accountChanged){setState(null);setReview(null);setDenied(true);}
  else if(error.status===409||error.status===0||error.status>=500){setConflicted(true);setReview(null);}
 }
 async function refresh({initial=false}={}){
  if(!accountId||lock.current)return;
  const n=++generation.current;lock.current=true;setBusy(true);setError('');
  try{
   const next=await eventAdminClient.state(accountId,controller.current?.signal);
   if(!alive.current||n!==generation.current)return;
   install(next,{replaceForm:initial});setDenied(false);setConflicted(false);
   if(!review?.uncertain)setReview(null);
   setMessage(initial?'Event controls loaded. No schedule changes have been made.':'Current server revision loaded. Review any change again before confirming.');
  }catch(error){if(alive.current&&n===generation.current){setConflicted(true);report(error);}}
  finally{if(alive.current&&n===generation.current){lock.current=false;setBusy(false);}}
 }
 useEffect(()=>{
  alive.current=true;lock.current=false;controller.current=new AbortController();void refresh({initial:true});
  const focus=setTimeout(()=>heading.current?.focus(),0),timer=setInterval(()=>setPulse(n=>n+1),1000);
  return()=>{alive.current=false;generation.current++;lock.current=false;returnFocus.current=null;controller.current.abort();clearTimeout(focus);clearInterval(timer);};
 },[]);
 useLayoutEffect(()=>{
  if(review){reviewPanel.current?.focus();return;}
  const target=returnFocus.current;returnFocus.current=null;
  if(target&&alive.current)(target.isConnected&&!target.disabled?target:heading.current)?.focus();
 },[review]);
 function cancelReview(){if(lock.current||review?.uncertain)return;returnFocus.current=opener.current;setReview(null);setMessage('Review cancelled. No change was saved.');}
 async function prepare(action,payload={}){
  if(lock.current||!state||review||conflicted)return;
  let envelope,checkedReason;
  try{checkedReason=eventChangeReason(reason);}catch(error){setError(error.message);document.getElementById('event-change-reason')?.focus();return;}
  try{envelope={expectedRevision:state.revision,action,reason:checkedReason,payload:action==='saveDraft'?{season:seasonFromAestInput(start)}:payload};}
  catch(error){setError(error.message);document.getElementById('event-season-start')?.focus();return;}
  opener.current=document.activeElement;lock.current=true;setBusy(true);setError('');setMessage('Reading the authoritative preview…');
  const n=generation.current;
  try{
   const result=await eventAdminClient.preview(accountId,envelope,controller.current.signal);
   if(!alive.current||n!==generation.current)return;
   if(result.preview?.expectedRevision!==envelope.expectedRevision||result.preview?.action!==action)throw Error('The event preview did not match the reviewed change. Refresh and try again.');
   setReview({request:{...envelope,requestId:crypto.randomUUID()},preview:result.preview,now:result.now,uncertain:false,
    clockProtected:state.clockProtected||state.lockedAt!==null&&result.now<state.lockedAt||state.closedAt!==null&&result.now<state.closedAt});
   setMessage('Preview ready. Confirm below to record this change.');
  }catch(error){if(alive.current&&n===generation.current)report(error);}
  finally{if(alive.current&&n===generation.current){lock.current=false;setBusy(false);}}
 }
 async function confirm(){
  if(lock.current||!review)return;
  const approved=review,n=generation.current;lock.current=true;setBusy(true);setError('');
  try{
   const result=await eventAdminClient.action(accountId,approved.request,controller.current.signal);
   if(!alive.current||n!==generation.current)return;
   install(result.state,{replaceForm:true});setReview(null);setReason('');setConflicted(false);
   setMessage(`${actionName(approved.request.action)} confirmed at revision ${result.receipt.revision}.${result.receipt.replayed?' The original receipt was recovered; this change was not applied twice.':''}`);
   heading.current?.focus();
  }catch(error){
   if(!alive.current||n!==generation.current)return;
   if(error.uncertain){setReview({...approved,uncertain:true});setError(error.message);}
   else{report(error);if(error.status!==409&&error.status!==401&&error.status!==403)setReview(null);}
  }finally{if(alive.current&&n===generation.current){lock.current=false;setBusy(false);}}
 }
 async function earlier(){
  if(lock.current||!state||state.nextAuditBeforeRevision===null)return;
  lock.current=true;setLoadingEarlier(true);setError('');const n=generation.current;
  try{
   const page=await eventAdminClient.audit(accountId,state.nextAuditBeforeRevision,controller.current.signal);
   if(!alive.current||n!==generation.current)return;
   setState(current=>({...current,audit:[...current.audit,...page.entries.filter(entry=>!current.audit.some(old=>old.revision===entry.revision))],nextAuditBeforeRevision:page.nextBeforeRevision}));
  }catch(error){if(alive.current&&n===generation.current)report(error);}
  finally{if(alive.current&&n===generation.current){lock.current=false;setLoadingEarlier(false);}}
 }
 return <section className="event-admin" aria-labelledby="event-admin-title">
  <header className="event-admin-hero"><div><span className="event-admin-eyebrow">Season Zero · Event operations</span><h2 id="event-admin-title" tabIndex={-1} ref={heading}>Event controls</h2><p>Prepare the 28-day pilot, review the player calendar, and keep every change accountable.</p></div><ShieldCheck className="event-admin-hero-icon" size={48} aria-hidden="true"/></header>
  <div className="event-admin-toolbar"><button type="button" disabled={busy} onClick={onBack}><ArrowLeft size={16}/> Back to Outpost</button>{accountId&&<button type="button" disabled={busy||loadingEarlier} onClick={()=>refresh()}><RefreshCw size={16}/> {busy?'Checking event controls…':'Refresh event controls'}</button>}</div>
  {accountId&&<p className="event-admin-identity">Signed in as <strong>{username}</strong>{state&&<> · Server checked <time dateTime={utc(state.now)}>{formatSeasonTime(state.now)}</time></>}</p>}
  <p className="event-admin-status" role="status">{message&&<><CheckCircle2 size={16}/>{message}</>}</p>
  {error&&<div role="alert" className="event-admin-alert"><p>{error}</p>{conflicted&&<p>Refresh event controls to load the current revision. Your unsaved start and reason are retained; a new review is required.</p>}</div>}
  {!accountId?<p>Sign in to an authorized Primalbound account to use Event controls.</p>:denied?<p>Event administrator access is unavailable for this account. Reopen your account panel after signing in with an authorized account.</p>:state?<>
   {review&&<EventChangeReview review={review} busy={busy} onConfirm={confirm} onCancel={cancelReview} panelRef={reviewPanel}/>}
   <EventAdminWorkspace state={state} now={currentNow} start={start} reason={reason} onStart={setStart} onReason={setReason} onReview={prepare} busy={busy||loadingEarlier} review={review} conflicted={conflicted} onEarlier={earlier} loadingEarlier={loadingEarlier}/>
  </>:busy?<p>Reading the protected event calendar…</p>:<p>Refresh to read the protected event calendar.</p>}
 </section>;
}

/** A new account gets a new session, so old private state is never rendered for it. */
export default function EventAdminPage({cloud,onBack}){
 return <EventAdminSession key={cloud.user?.id||'signed-out'} accountId={cloud.user?.id||null} username={cloud.user?.username||''} onBack={onBack}/>;
}
