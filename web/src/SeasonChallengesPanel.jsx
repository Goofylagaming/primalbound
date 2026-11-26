import React,{useId} from 'react';
import {seasonChallengeView} from './seasonChallengeView.js';
import './seasonChallenges.css';

const format=new Intl.DateTimeFormat('en-AU',{
 timeZone:'Australia/Brisbane',dateStyle:'medium',timeStyle:'short',hourCycle:'h23',
});
const labels={bones:'Bones',herbs:'Herbs',essence:'Prime Essence',shards:'Shards'};
export const seasonChallengeRewardText=reward=>Object.entries(labels)
 .filter(([key])=>reward?.[key]>0).map(([key,label])=>`${reward[key].toLocaleString('en-AU')} ${label}`).join(' · ');
const date=value=>format.format(value)+' AEST';
const Time=({value})=><time dateTime={new Date(value).toISOString()}>{date(value)}</time>;

function reviewChoice(row,observedAt){
 return {kind:'challenge',cadence:row.cadence,period:row.period,...(Number.isSafeInteger(observedAt)?{observedAt}:{})};
}
function ChallengeCard({row,current,periodEnded,disabled,observedAt,onReview}){
 const id=useId();
 return <article className="season-challenge-card" aria-labelledby={id}>
  <header><h4 id={id}>{row.name}</h4><span className={'season-challenge-state'+(row.ready?' is-ready':'')}>
   {row.claimed?'Claimed':row.ready?'Reward ready':current?'In progress':periodEnded?'Period ended':'Saved progress'}
  </span></header>
  <p className="season-challenge-window">Dispatch window<br/><Time value={row.startsAt}/>{' – '}<Time value={row.endsAt}/></p>
  <p className="season-challenge-count"><strong>{row.value} / {row.target}</strong> discoveries fully extracted</p>
  <progress value={row.value} max={row.target} aria-label={`${row.name}: ${row.value} of ${row.target} discoveries`}/>
  <p className="season-challenge-reward">{seasonChallengeRewardText(row.reward)}</p>
  <button type="button" disabled={disabled||!row.ready}
   aria-label={`Review ${row.cadence} reward for ${date(row.period)}`}
   onClick={()=>onReview(reviewChoice(row,observedAt))}>
   {row.claimed?'Reward claimed':`Review ${row.cadence} reward`}
  </button>
 </article>;
}
function shortfallText(count){
 return count===1?'1 more extra discovery needed':`${count.toLocaleString('en-AU')} more extra discoveries needed`;
}
function CatchUpCard({plan,enrolledAt,endsAt,disabled,observedAt,onReview}){
 const id=useId();
 const offers=[...plan.daily.offers,...plan.weekly.offers];
 return <section className="season-catch-up" aria-labelledby={id}>
  <h4 id={id}>Season catch-up</h4>
  <p>Missed days and weeks since you enrolled are listed here. Three extra discoveries recover the oldest missed day. Twelve extra discoveries recover the oldest missed week. A discovery counts once for its day and once for its week, and it cannot both fill a period and count as extra.</p>
  <p>Daily rewards remaining: <strong>{plan.daily.remaining.toLocaleString('en-AU')} of {plan.daily.limit.toLocaleString('en-AU')}</strong>. Weekly rewards remaining: <strong>{plan.weekly.remaining.toLocaleString('en-AU')} of {plan.weekly.limit.toLocaleString('en-AU')}</strong>.</p>
  <p>Extra discoveries above a period's own goal: <strong>{plan.daily.surplus.toLocaleString('en-AU')} daily</strong> and <strong>{plan.weekly.surplus.toLocaleString('en-AU')} weekly</strong>.</p>
  <p className="season-challenge-window">Enrolled <Time value={enrolledAt}/>. Season ends <Time value={endsAt}/>.</p>
  <p>Nothing is paid until you review and confirm it. There is no login streak. Discoveries already dispatched can still be extracted after the season closes, and their extra progress can still recover a missed period. A new dispatch after closing earns nothing.</p>
  {offers.length===0?<p>No missed daily or weekly periods since you enrolled.</p>:<ul>
   {offers.map(row=>{
    const state=row.claimed?'Recovered':row.ready?'Catch-up ready':shortfallText(row.shortfall);
    const label=row.ready?`Review catch-up ${row.cadence} reward for ${date(row.period)}`:row.claimed?`Catch-up ${row.cadence} reward claimed for ${date(row.period)}`:`Catch-up for ${date(row.period)} needs ${shortfallText(row.shortfall)}`;
    return <li key={row.cadence+row.period}>
     <header><h5>{row.name}</h5><span className={'season-challenge-state'+(row.ready?' is-ready':'')}>{state}</span></header>
     <p className="season-challenge-window">Missed window<br/><Time value={row.startsAt}/>{' – '}<Time value={row.endsAt}/></p>
     <p className="season-challenge-count"><strong>{row.value.toLocaleString('en-AU')} / {row.target.toLocaleString('en-AU')}</strong> discoveries in this period</p>
     <p className="season-challenge-reward">{seasonChallengeRewardText(row.reward)}</p>
     <button type="button" disabled={disabled||!row.ready} aria-label={label} onClick={()=>onReview(reviewChoice(row,observedAt))}>
      {row.claimed?'Reward claimed':row.ready?'Review catch-up reward':'Waiting for extra discoveries'}
     </button>
    </li>;
   })}
  </ul>}
 </section>;
}

/** The parent owns calendar fetching and the shared review/confirm transaction. */
export default function SeasonChallengesPanel({save,calendar,fresh,loading=false,disabled=false,onRefresh,onReview}){
 const titleId=useId();
 let view;
 try{view=seasonChallengeView(save,fresh?calendar:null);}catch{
  return <section className="season-challenges" aria-labelledby={titleId}>
   <h3 id={titleId}>Season challenges</h3><p role="alert">This season challenge record could not be read. No progress or rewards have changed.</p>
  </section>;
 }
 const observedAt=view.clockReady&&!view.calendarMismatch?calendar.now:null;
 const current=Object.values(view.current).filter(Boolean);
 const readyHistory=view.history.filter(row=>row.ready);
 const otherHistory=view.history.filter(row=>!row.ready);
 const retainedTitle=view.active?'Earned rewards from previous periods':'Saved rewards ready to claim';
 const status={
  unavailable:view.calendarMismatch?'Your saved enrollment does not match the current server season. Earned rewards remain available.':calendar&&!fresh?'Calendar check expired. Refresh to see the current challenge periods.':'The server calendar is unavailable. Reconnect and refresh to see the current challenge periods.',
  unscheduled:'Season Zero has not been scheduled on this server.',
  scheduled:'Season Zero has not opened yet. Challenges become available after enrollment.',
  'not-enrolled':calendar?.control?.enrollmentPaused?'New Season Zero enrollment is paused. Existing explorers keep their progress and earned rewards.':'Join Season Zero above to start earning challenge progress.',
  active:'Complete three discoveries in a day or twelve in a week to earn extra supplies.',
  closed:'Season Zero is closed. Eligible discoveries already dispatched can still be fully extracted for their original challenge period.',
 }[view.status];
 return <section className="season-challenges" aria-labelledby={titleId}>
  <header className="season-challenges-heading"><div><h3 id={titleId}>Season challenges</h3>
   <p>Daily resets: 00:00 AEST. Weekly resets: Monday 00:00 AEST.</p></div>
   <button type="button" disabled={loading} onClick={onRefresh}>{loading?'Reading server calendar…':'Refresh challenge calendar'}</button>
  </header>
  <p>{status}</p>
  {view.status==='scheduled'&&view.startsAt!==null&&<p>Season opens <Time value={view.startsAt}/>.</p>}
  {view.enrolled&&<p className="season-challenges-record">Your record: <strong>{view.totalDiscoveries} eligible {view.totalDiscoveries===1?'discovery':'discoveries'}</strong> · {view.ready} {view.ready===1?'reward':'rewards'} ready · {view.claimed} claimed.</p>}
  <p>Clear and extract all three encounters in a world discovery. Its dispatch time chooses the day and week, even if extraction happens later. Only discoveries dispatched after enrollment while Season Zero is open count. Previously completed discoveries are not backfilled.</p>
  <p>Earned rewards stay available after a reset or season close. No login streak is required.</p>
  {current.length>0&&<div className="season-challenges-grid">{current.map(row=><ChallengeCard key={row.cadence+row.period} row={row} current disabled={disabled} observedAt={observedAt} onReview={onReview}/>)}</div>}
  {view.enrolled&&view.catchUp&&view.endsAt!==null&&<CatchUpCard plan={view.catchUp} enrolledAt={view.enrolledAt} endsAt={view.endsAt} disabled={disabled} observedAt={observedAt} onReview={onReview}/>}
  {readyHistory.length>0&&<section className="season-challenges-retained" aria-label={retainedTitle}>
   <h4>{retainedTitle}</h4><p>These rewards are saved. Review and claim each one when you are ready.</p>
   <div className="season-challenges-grid">{readyHistory.map(row=><ChallengeCard key={row.cadence+row.period} row={row} disabled={disabled} observedAt={observedAt} onReview={onReview}/>)}</div>
  </section>}
  {otherHistory.length>0&&<details className="season-challenges-history"><summary>Challenge history · {otherHistory.length} {otherHistory.length===1?'period':'periods'}</summary>
   <p>Your recorded progress and completed claims are retained. A discovery keeps the day and week of its dispatch. Extra discoveries above that period's own goal can recover an older missed period on the catch-up card.</p>
   <div className="season-challenges-grid">{otherHistory.map(row=><ChallengeCard key={row.cadence+row.period} row={row} periodEnded={view.clockReady&&row.endsAt<=calendar.now} disabled={disabled} observedAt={observedAt} onReview={onReview}/>)}</div>
  </details>}
 </section>;
}
