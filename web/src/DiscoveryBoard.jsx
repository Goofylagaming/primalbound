import React,{useEffect,useRef,useState} from 'react';
import {biomes} from './game.js';
import {readExploration} from './explorationState.js';
import {discoveryAt,advanceCalendar,DISCOVERY_KINDS,RELIC_HUNTS,SEASON_REWARDS,SEASON_DURATION} from './explorationCatalog.js';
import {seasonCalendarView} from './seasonCalendarView.js';
import {reviewExploration,applyExploration,loadExplorationCalendar} from './explorationActions.js';
import SeasonChallengesPanel,{seasonChallengeRewardText} from './SeasonChallengesPanel.jsx';
import './discoveryBoard.css';
const date=n=>new Date(n).toLocaleString('en-AU',{timeZone:'Australia/Brisbane',dateStyle:'medium',timeStyle:'short'})+' AEST';
const rewards=r=>`${r.bones} Bones · ${r.essence} Prime Essence · ${r.shards} Shards`;
export default function DiscoveryBoard({initialMode='events',fixedSetup=false,save,setup,onApply,onOperations,battleActive}){
 const [mode,setMode]=useState(initialMode),[clock,setClock]=useState(null),[loading,setLoading]=useState(false),[message,setMessage]=useState(''),[hunt,setHunt]=useState(-1),[planned,setPlanned]=useState(null),[busy,setBusy]=useState(false),[pulse,setPulse]=useState(0);
 const locked=useRef(false),alive=useRef(true),generation=useRef(0),reviewPanel=useRef(null);
 const ledger=readExploration(save.operations?.exploration);
 async function refresh(){const n=++generation.current;setLoading(true);setPlanned(null);try{const data=await loadExplorationCalendar();if(alive.current&&n===generation.current){setClock({data,at:performance.now()});setMessage('Server calendar refreshed.');}}catch(error){if(alive.current&&n===generation.current){setClock(null);setMessage(error.message);}}finally{if(alive.current&&n===generation.current)setLoading(false);}}
 useEffect(()=>{alive.current=true;void refresh();const timer=setInterval(()=>setPulse(n=>n+1),1000);return()=>{alive.current=false;clearInterval(timer);};},[]);
 useEffect(()=>{if(planned)reviewPanel.current?.focus();},[planned]);
 const age=clock?Math.max(0,performance.now()-clock.at):Infinity;
 const fresh=age<60000;
 const calendar=clock?advanceCalendar(clock.data,age):null;
 const seasonView=seasonCalendarView(calendar);
 const event=calendar?discoveryAt(calendar.slot,biomes.findIndex(b=>b.id===setup.biomeId)):null;
 function review(choice){if(locked.current)return;const r=reviewExploration(save,choice,calendar);if(r.ok){setPlanned(r);setMessage('Review the exact terms below.');}else{setPlanned(null);setMessage(r.reason);}}
 async function confirm(){
  if(locked.current||!planned)return;locked.current=true;setBusy(true);
  try{const c=['dispatch','enroll'].includes(planned.review.choice.kind)?await loadExplorationCalendar():null;
   if(!alive.current)return;
   const result=onApply(current=>applyExploration(current,planned,c));
   if(alive.current){setMessage(result?.message||result?.reason||'No change was committed.');setPlanned(null);}
  }catch(error){if(alive.current)setMessage(error.message||'Unable to commit this change.');}
  finally{locked.current=false;if(alive.current)setBusy(false);}
 }
 const waiting=busy||battleActive||Boolean(save.operations?.active);
 return <section className="discovery-board" aria-labelledby="discovery-title"><h2 id="discovery-title">Discoveries & Relics</h2>
  <p>Timed expeditions, permanent relic collections and an optional Season Zero. Ordinary expeditions and weekend events remain available separately.</p>
  <nav aria-label="Discovery sections">{[['events','World Events'],['relics','Relic Hunts'],['season','Season Zero']].map(([id,label])=><button type="button" key={id} aria-pressed={mode===id} disabled={busy} onClick={()=>{setMode(id);setPlanned(null);}}>{label}</button>)}</nav>
  <p role="status">{message}</p>
  {save.operations?.active&&<p>An expedition is already held. <button type="button" onClick={onOperations}>Open active operation</button> Finish and extract it before making another exploration change.</p>}
  {mode==='events'&&<><h3>World discovery</h3><p>Selected region: <strong>{biomes.find(b=>b.id===setup.biomeId)?.name}</strong>. Crew: {setup.crew.join(', ')}. Supply kit: {setup.supply}. {!fixedSetup&&<button type="button" onClick={onOperations}>Change region, crew or supplies</button>}</p>
   <button type="button" disabled={loading||busy} onClick={refresh}>{loading?'Reading server calendar…':'Refresh discovery calendar'}</button>
   {!clock&&<p>New discoveries require the game server calendar. Reconnect through the cloud game to begin; held cargo can still be extracted offline.</p>}
   {clock&&!fresh&&<p>Calendar check expired. Refresh before preparing another discovery.</p>}
   {event&&<article><h3>{event.name}</h3><p>Window closes {date(event.endsAt)}. All twenty regions have a discovery; the theme changes every six hours using the server calendar.</p><p>{ledger.last[event.region]>=event.slot?'Completed in this window.':'Three encounters; complete and extract all three for one discovery credit.'}</p>
    <label>Relic chain for this expedition<select aria-label="Discovery relic chain" value={hunt} disabled={busy} onChange={e=>{setHunt(Number(e.target.value));setPlanned(null);}}><option value={-1}>No relic clue</option>{RELIC_HUNTS.map((r,i)=><option key={r.id} value={i} disabled={ledger.steps[i]===3||r.steps[ledger.steps[i]]!==event.kind}>{r.name} · {ledger.steps[i]}/3 clues</option>)}</select></label><p>Without a relic chain, full extraction still earns discovery and eligible season credit.</p>
    <button type="button" disabled={waiting||!fresh||ledger.last[event.region]>=event.slot} onClick={()=>review({kind:'dispatch',slot:event.slot,region:event.region,hunt,...setup})}>Review discovery expedition</button>
    <p>Window expiry prevents new dispatches, but never deletes a dispatched expedition or its earned cargo. Partial extraction pays normal cleared cargo, not discovery, relic or season credit.</p></article>}
  </>}
  {mode==='relics'&&<><h3>Permanent relic hunts</h3><p>Choose a matching chain when reviewing a world discovery. Each full extraction advances one clue in order. Relics are collection records, not equippable gear or combat bonuses.</p><div className="discovery-grid">{RELIC_HUNTS.map((r,i)=><article key={r.id}><h3>{r.name}</h3><ol>{r.steps.map((kind,n)=><li key={n}>{n<ledger.steps[i]?'Complete':n===ledger.steps[i]?'Next':'Later'}: {DISCOVERY_KINDS[kind].name}</li>)}</ol><p>{ledger.steps[i]}/3 clues · {rewards(r.reward)}</p><button type="button" disabled={waiting||ledger.steps[i]!==3||Boolean(ledger.relics&(1<<i))} onClick={()=>review({kind:'relic',index:i})}>{ledger.relics&(1<<i)?'Relic claimed':'Review '+r.name+' claim'}</button></article>)}</div></>}
  {mode==='season'&&<><h3>Expedition Season Zero</h3><p>Opt-in participation. No campaign reset, paid pass or lost core progress. Each fully extracted discovery dispatched after enrollment during the season earns one point, capped at 18. Already dispatched runs may finish after the season closes.</p>
   {ledger.season?<><p>Enrolled {date(ledger.season.enrolled)} · Season closes {date(ledger.season.start+SEASON_DURATION)} · <strong>{ledger.season.points}/18 season points</strong>. Earned rewards remain claimable after closing.</p>{calendar?.control?.enrollmentPaused&&<p>New enrollment is paused. Your existing enrollment, eligible discoveries and earned rewards continue.</p>}</>:<><p><strong>{seasonView.title}.</strong> {seasonView.message}</p>{seasonView.window&&<p>{seasonView.window}</p>}<button type="button" disabled={waiting||!fresh||!seasonView.enrollmentOpen} onClick={()=>review({kind:'enroll'})}>Review Season Zero enrollment</button><button type="button" disabled={busy||loading} onClick={refresh}>Refresh season calendar</button></>}
   <div className="discovery-grid">{SEASON_REWARDS.map((r,i)=><article key={r.id}><h3>{r.title}</h3><p>{r.target} discoveries · {rewards(r.reward)}</p><p>{ledger.season?.claims&(1<<i)?'Cosmetic title earned. Equip it on Expedition Profile. No combat power, border or artwork.':'Cosmetic title only. No combat power, border or artwork.'}</p><button type="button" disabled={waiting||!ledger.season||ledger.season.points<r.target||Boolean(ledger.season.claims&(1<<i))} onClick={()=>review({kind:'season',index:i})}>{ledger.season?.claims&(1<<i)?'Season reward claimed':'Review '+r.title+' reward'}</button></article>)}</div>
   <SeasonChallengesPanel save={save} calendar={calendar} fresh={fresh} loading={loading} disabled={waiting} onRefresh={refresh} onReview={review}/>
  </>}
  {planned&&<section ref={reviewPanel} className="discovery-review" aria-label="Discovery action review" tabIndex={-1}><h3>Confirm {planned.review.choice.kind==='dispatch'?'discovery expedition':planned.review.choice.kind==='enroll'?'Season Zero enrollment':planned.review.choice.kind==='challenge'?'season challenge reward':'one-time reward'}</h3>
   {planned.review.details.operation?<><p><strong>{planned.review.details.event.name}</strong> · {planned.review.details.operation.review.costs.herbs} Herbs / {planned.review.details.operation.review.costs.stones} Stone on dispatch.</p><ol>{planned.review.details.operation.review.nodes.map((n,i)=><li key={i}>{n.encounter.enemy} · Threat {n.encounter.power} · {n.bones} held Bones</li>)}</ol><p>Three wins and extraction earn {planned.review.details.terms.hunt<0?'no relic clue':RELIC_HUNTS[planned.review.details.terms.hunt].name+' clue'} and {planned.review.details.terms.seasonStart===null?'no season point':'one Season Zero point'}. No completion rewards are paid upfront.</p>{planned.review.details.terms.seasonStart!==null&&<p>Full extraction also advances daily and weekly challenges for this dispatch time, even after the 18-point season milestone cap.</p>}</>:planned.review.details.reward?<p>{planned.review.details.title}: {planned.review.choice.kind==='challenge'?seasonChallengeRewardText(planned.review.details.reward):rewards(planned.review.details.reward)}. Claim once, with no spending.</p>:<p>Join the configured 28-day pilot. Enrollment is free and does not reset anything.</p>}
   <button type="button" disabled={waiting} onClick={confirm}>{busy?'Committing…':planned.review.choice.kind==='challenge'?'Confirm season challenge reward':'Confirm discovery action'}</button><button type="button" disabled={busy} onClick={()=>setPlanned(null)}>Cancel discovery review</button>
  </section>}
 </section>;
}
