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

function ChallengeCard({row,current,periodEnded,disabled,onReview}){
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
   onClick={()=>onReview({kind:'challenge',cadence:row.cadence,period:row.period})}>
   {row.claimed?'Reward claimed':`Review ${row.cadence} reward`}
  </button>
 </article>;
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
  {current.length>0&&<div className="season-challenges-grid">{current.map(row=><ChallengeCard key={row.cadence+row.period} row={row} current disabled={disabled} onReview={onReview}/>)}</div>}
  {readyHistory.length>0&&<section className="season-challenges-retained" aria-label={retainedTitle}>
   <h4>{retainedTitle}</h4><p>These rewards are saved. Review and claim each one when you are ready.</p>
   <div className="season-challenges-grid">{readyHistory.map(row=><ChallengeCard key={row.cadence+row.period} row={row} disabled={disabled} onReview={onReview}/>)}</div>
  </section>}
  {otherHistory.length>0&&<details className="season-challenges-history"><summary>Challenge history · {otherHistory.length} {otherHistory.length===1?'period':'periods'}</summary>
   <p>Your recorded progress and completed claims are retained. After a period closes, only eligible discoveries already dispatched during that period can add progress.</p>
   <div className="season-challenges-grid">{otherHistory.map(row=><ChallengeCard key={row.cadence+row.period} row={row} periodEnded={view.clockReady&&row.endsAt<=calendar.now} disabled={disabled} onReview={onReview}/>)}</div>
  </details>}
 </section>;
}
