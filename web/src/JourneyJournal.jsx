import React,{useEffect,useMemo,useRef,useState} from 'react';
import {BookOpen,Compass,PawPrint,Pickaxe,Hammer,Shield,Trophy,Pin,Check,ArrowUpRight,Coins,Zap,Dna,Search} from 'lucide-react';
import {JOURNEY_CHAPTERS,journeyView} from './journey.js';
import {money} from './game.js';
import {PrimeTrialJournalSummary} from './PrimeTrialsBoard.jsx';
import './journey.css';
import './stoneWildJourney.css';

const icons={Compass,PawPrint,Pickaxe,Hammer,Shield};
function Progress({value,label}){
 return <div className="jj-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}><span style={{width:Math.max(0,Math.min(100,value))+'%'}}/></div>;
}
export function JourneyReward({reward}){
 return <span className="jj-rewards">{reward.bones>0&&<span><Coins size={13}/>{money(reward.bones)} Bones</span>}{reward.essence>0&&<span><Zap size={13}/>{reward.essence} Prime</span>}{reward.shards>0&&<span><Dna size={13}/>{reward.shards} Shards</span>}</span>;
}
export default function JourneyJournal({save,now=Date.now(),onClaim,onPin,onNavigate}){
 const [chapter,setChapter]=useState('all'),[status,setStatus]=useState('All'),[search,setSearch]=useState('');
 const [focusedGoal,setFocusedGoal]=useState(null),goalNodes=useRef(new Map());
 const v=useMemo(()=>journeyView(save),[save]);
 const chapters=JOURNEY_CHAPTERS.map(c=>{
  const goals=v.goals.filter(g=>g.chapter===c.id);
  return {...c,total:goals.length,earned:goals.filter(g=>g.earned).length,ready:goals.filter(g=>g.ready).length};
 });
 const currentChapter=chapters.find(c=>c.id===chapter),claimed=v.goals.filter(g=>g.claimed).length;
 const shown=v.goals.filter(g=>(chapter==='all'||g.chapter===chapter)&&
  (status==='All'||status==='Ready'&&g.ready||status==='In progress'&&!g.earned||status==='Claimed'&&g.claimed)&&
  (g.name+' '+g.description).toLowerCase().includes(search.trim().toLowerCase()));
 useEffect(()=>{if(!focusedGoal)return;const node=goalNodes.current.get(focusedGoal);if(node){node.scrollIntoView({block:'center'});node.focus({preventScroll:true});setFocusedGoal(null);}},[focusedGoal]);
 const clearFilters=()=>{setChapter('all');setStatus('All');setSearch('');};
 return <div className="journey-page sw-journey">
  <header className="jj-heading panel">
   <div><span className="op-kicker"><BookOpen size={15}/> RECORDS OF YOUR EXPEDITION</span><h1>Every journey leaves a mark.</h1><p>{v.total} lasting goals. {JOURNEY_CHAPTERS.length} chapters. A story only your outpost can write.</p></div>
   <div className="jj-seal"><Trophy size={27}/><strong>{v.complete}<small> / {v.total}</small></strong><span>MILESTONES EARNED</span><Progress value={v.total?v.complete/v.total*100:0} label="All Journey milestones earned"/></div>
  </header>
  <section className="sw-journey-overview" aria-label="Journey progress summary">
   <dl className="sw-journey-counts"><div><dt>Rewards ready</dt><dd>{v.ready.length}</dd></div><div><dt>In progress</dt><dd>{v.total-v.complete}</dd></div><div><dt>Rewards claimed</dt><dd>{claimed}</dd></div></dl>
   <section className="sw-journey-focus" aria-label="Current Journey goal">{v.focus?<>
    <span className="sw-journey-paper">{v.focus.pinned?<><Pin size={13}/> Pinned goal</>:v.focus.ready?'Reward ready':'Next milestone'}</span>
    <div><strong>{v.focus.name}</strong><small>{v.focus.earned?'Milestone earned':`${money(v.focus.value)} / ${money(v.focus.target)}`}</small></div>
    <Progress value={v.focus.percent} label={v.focus.name+' tracked progress'}/>
    <button type="button" className="jj-button" onClick={()=>{setChapter(v.focus.chapter);setStatus('All');setSearch(v.focus.name);setFocusedGoal(v.focus.id);}}>Show this milestone<ArrowUpRight size={14}/></button>
   </>:<><span className="sw-journey-paper">Your lasting record</span><strong>Every chapter written.</strong><p>All Journey milestones are earned and their rewards claimed.</p></>}</section>
  </section>
  <section className="jj-claim-bar" aria-label="Available journey rewards"><div><span className="sw-journey-paper">Ready to collect</span><strong>{v.ready.length?`${v.ready.length} unclaimed milestone${v.ready.length===1?'':'s'}`:'Your next reward is out there'}</strong>{v.ready.length?<JourneyReward reward={v.reward}/>:<p>Earn a milestone to collect its one-time reward here.</p>}</div><button type="button" className="jj-button jj-primary" disabled={!v.ready.length} onClick={()=>onClaim(v.ready.map(g=>g.id))}>Claim ready journey rewards</button></section>
  <PrimeTrialJournalSummary save={save} now={now} onNavigate={onNavigate}/>
  <div className="jj-layout">
   <aside className="sw-journey-index">
    <h2 className="sw-journey-paper">Chapters of your journey</h2>
    <label className="sw-journey-chapter-picker">Choose a chapter<select aria-label="Journey chapter" value={chapter} onChange={e=>setChapter(e.target.value)}><option value="all">All chapters · {v.complete}/{v.total} earned</option>{chapters.map(c=><option key={c.id} value={c.id}>{c.name} · {c.earned}/{c.total} earned{c.ready?` · ${c.ready} ready`:''}</option>)}</select></label>
    <nav className="jj-chapters" aria-label="Journey chapters">
     <button type="button" aria-pressed={chapter==='all'} onClick={()=>setChapter('all')}><BookOpen size={18}/><span>All chapters<small>{v.complete} / {v.total} earned</small></span></button>
     {chapters.map(c=>{const Icon=icons[c.icon];return <button type="button" key={c.id} aria-pressed={chapter===c.id} onClick={()=>setChapter(c.id)}><Icon size={18}/><span>{c.name}<small>{c.earned} / {c.total} earned{c.ready?` · ${c.ready} ready`:''}</small></span>{c.earned===c.total&&<Check size={15}/>}</button>;})}
    </nav>
    <p className="sw-journey-permanent">Milestones never reset. Existing recorded progress counts. Once earned, a milestone stays earned even after you change equipment.</p>
    <button type="button" className="jj-button jj-weekly-link" onClick={()=>onNavigate('contracts')}>Weekly Field Contracts<ArrowUpRight size={14}/></button>
   </aside>
   <section className="jj-main" aria-label="Journey milestones">
    <header className="sw-journey-chapter-heading"><span className="sw-journey-paper">{currentChapter?'Selected chapter':'The complete journal'}</span><h2>{currentChapter?.name||'All chapters'}</h2><p>{currentChapter?.description||'Browse your permanent milestones, collect earned rewards and pin the goal you want to follow.'}</p></header>
    <div className="jj-filters"><div role="group" aria-label="Milestone status">{['All','Ready','In progress','Claimed'].map(s=><button type="button" key={s} aria-pressed={status===s} onClick={()=>setStatus(s)}>{s}</button>)}</div><label><Search size={15}/><input aria-label="Search journey milestones" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Find a milestone…"/></label></div>
    <div className="sw-journey-result-row"><p className="jj-results" role="status">{shown.length} milestones shown · {status==='All'?'All statuses':status}</p>{(chapter!=='all'||status!=='All'||search)&&<button type="button" className="sw-journey-reset" onClick={clearFilters}>Clear milestone filters</button>}</div>
    <div className="jj-goals">{shown.map(g=>{const c=JOURNEY_CHAPTERS.find(c=>c.id===g.chapter),Icon=icons[c.icon];return <article className={'jj-goal'+(g.ready?' ready':'')+(g.claimed?' claimed':'')+(g.pinned?' pinned':'')} data-goal-id={g.id} key={g.id} tabIndex={-1} ref={node=>{if(node)goalNodes.current.set(g.id,node);else goalNodes.current.delete(g.id);}}>
     <div className="jj-goal-top"><span className="jj-icon">{g.claimed?<Check size={23}/>:<Icon size={23}/>}</span><div><small>{c.name.toUpperCase()}</small><h3>{g.name}</h3></div><button type="button" className="jj-pin" aria-label={(g.pinned?'Unpin ':'Pin ')+g.name} aria-pressed={g.pinned} disabled={g.claimed} onClick={()=>onPin(g.pinned?null:g.id)} title={g.claimed?'Already claimed':g.pinned?'Unpin this goal':'Track on the Outpost'}><Pin size={16}/></button></div>
     <p>{g.description}</p><div className="jj-goal-progress"><span>{g.earned?'Milestone earned':`${money(g.value)} / ${money(g.target)}`}</span><b>{g.claimed?'CLAIMED':g.ready?'REWARD READY':g.pinned?'TRACKING':'IN PROGRESS'}</b></div><Progress value={g.percent} label={g.name+' completion'}/>
     <div className="sw-journey-prize"><small>{g.claimed?'Reward recorded':'Milestone reward'}</small><JourneyReward reward={g.reward}/></div>
     <div className="jj-actions"><button type="button" className="jj-button" onClick={()=>onNavigate(g.activity)}>Go to activity<ArrowUpRight size={13}/></button><button type="button" className="jj-button jj-primary" disabled={!g.ready} onClick={()=>onClaim(g.id)} aria-label={'Claim '+g.name}>{g.claimed?'Claimed':g.ready?'Claim reward':'Keep exploring'}</button></div>
    </article>;})}</div>
    {!shown.length&&<div className="jj-empty"><Search size={26}/><h2>No milestones match these filters.</h2><button type="button" className="jj-button" onClick={clearFilters}>Show all milestones</button></div>}
   </section>
  </div>
  <footer className="jj-footer">Rewards can be claimed once per save. Daily contracts, weekly contracts and expedition caches remain separate. Progress is calculated on this device and can be synced through your cloud account.</footer>
 </div>;
}
