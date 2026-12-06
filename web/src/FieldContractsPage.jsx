import React,{useState} from 'react';
import {CalendarDays,Compass,Swords,Pickaxe,Hammer,Egg,Dna,Check,ArrowUpRight,Gift,Clock3,MapPin,Lock} from 'lucide-react';
import {biomes,money} from './game.js';
import {weeklyView} from './weeklyContracts.js';
import './fieldwork.css';
const ICONS={wins:Swords,gather:Pickaxe,craft:Hammer,hatches:Egg,survey:Compass,mutants:Dna};
const LABELS={bones:'Bones',essence:'Prime',shards:'Shards',herbs:'Herbs',stones:'Stone'};
const remaining=ms=>{const h=Math.ceil(Math.max(0,ms)/3600000);return h>=24?`${Math.floor(h/24)}d ${h%24}h`:`${h}h`;};
function Rewards({reward}){return <div className="fw-rewards">{Object.entries(reward).map(([key,n])=><span key={key}><b>{money(n)}</b> {LABELS[key]}</span>)}</div>;}
export default function FieldContractsPage({save,now,onClaim,onClaimAll,onNavigate,onSurvey}){
 const [filter,setFilter]=useState('All'),[selectedId,setSelectedId]=useState(null);
 const view=weeklyView(save,now),biome=biomes[view.state.biome];
 const shown=view.contracts.filter(c=>filter==='All'||filter==='Ready'&&c.ready||filter==='Claimed'&&c.claimed);
 const selected=shown.find(c=>c.id===selectedId)||shown.find(c=>c.ready)||shown[0];
 const resetLabel=new Date(view.resetAt).toLocaleString(undefined,{weekday:'short',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});
 const weekLabel=new Date(view.state.week).toISOString().slice(0,10);
 const surveyStage=view.state.biome*50+1;
 return <div className="fieldwork-page">
  <header className="fw-heading"><div><span className="op-kicker">THE EXPEDITION JOURNAL · WEEK OF {weekLabel}</span><h1>Make this week count.</h1><p>Explore, gather, craft and raise your next companion.</p></div><span className="fw-reset"><Clock3 size={17}/>{remaining(view.remainingMs)} remaining</span></header>
  {view.blocked&&<p className="fw-warning" role="alert">Your device clock is behind the saved contract period. Correct the clock to resume progress and claims; existing rewards remain protected.</p>}
  <div className="fw-layout"><section className="fw-board" aria-label="Weekly field contracts">
   <div className="fw-board-head"><div className="fw-tabs" role="group" aria-label="Contract filter">{['All','Ready','Claimed'].map(f=><button key={f} aria-pressed={f===filter} onClick={()=>setFilter(f)}>{f}{f==='Ready'&&view.ready>0?` (${view.ready})`:''}</button>)}</div><button className="fw-button fw-primary" disabled={!view.ready||view.blocked} onClick={()=>onClaimAll(view.state.week)}><Gift size={15}/>Claim ready rewards</button></div>
   <div className="fw-contract-workspace"><nav className="fw-contract-rail" aria-label="Weekly contract selection">{shown.map(c=>{const Icon=ICONS[c.key];return <button type="button" key={c.id} aria-label={`Review ${c.name}`} aria-pressed={selected?.id===c.id} onClick={()=>setSelectedId(c.id)}><Icon size={19}/><span><strong>{c.name}</strong><small>{c.claimed?'Claimed':c.locked?'Tier 2 required':c.ready?'Reward ready':`${c.value} / ${c.target}`}</small></span>{c.claimed&&<Check size={14}/>}</button>;})}</nav><div className="fw-contract-grid">{(selected?[selected]:[]).map(c=>{const Icon=ICONS[c.key];return <article key={c.id} aria-label={`${c.name} contract details`} className={'fw-contract'+(c.claimed?' is-claimed':'')+(c.ready?' is-ready':'')}>
    <div className="fw-card-top"><span className="fw-card-icon"><Icon size={23}/></span><span className="fw-status">{c.claimed?<><Check size={13}/>CLAIMED</>:c.locked?<><Lock size={13}/>TIER 2 REQUIRED</>:c.ready?'REWARD READY':'IN PROGRESS'}</span></div>
    <h2>{c.name}</h2><p>{c.description}{c.key==='survey'?` Featured biome: ${biome.name}.`:''}</p>
    <div className="fw-progress-label"><span>{c.claimed?'Contract complete':'Progress'}</span><b>{c.value}/{c.target}</b></div>
    <div className="fw-progress" role="progressbar" aria-label={`${c.name} progress`} aria-valuemin={0} aria-valuemax={c.target} aria-valuenow={c.value}><span style={{width:c.value/c.target*100+'%'}}/></div>
    <Rewards reward={c.reward}/><div className="fw-card-actions"><button className="fw-button" disabled={!c.ready} aria-label={`Claim ${c.name}`} onClick={()=>onClaim(c.id,view.state.week)}>{c.claimed?'Reward claimed':c.ready?'Claim reward':'Not ready yet'}</button>
    {!c.claimed&&<button className="fw-link" disabled={c.locked||view.blocked} onClick={()=>c.key==='survey'?onSurvey(surveyStage):onNavigate(c.activity)}>{c.key==='survey'?'Explore biome':'Go to activity'}<ArrowUpRight size={14}/></button>}</div>
   </article>})}</div></div>{!shown.length&&<div className="fw-empty"><CalendarDays size={32}/><h2>{filter==='Ready'?'No rewards ready yet':'No contracts claimed yet'}</h2><p>Continue an activity to make progress. You do not need to accept contracts first.</p></div>}
  </section><aside className="fw-sidebar">
   <section className="fw-panel fw-featured"><span className="op-kicker">THIS WEEK’S FIELD SURVEY</span><span className="fw-map-icon"><Compass size={48}/></span><h2>{biome.name}</h2><p>{biome.subtitle}. Complete encounters here to advance the Weekly Survey.</p><div className="fw-location"><MapPin size={15}/>Expedition biome {view.state.biome+1}</div><button className="fw-button fw-primary" disabled={surveyStage>save.stage||view.blocked} onClick={()=>onSurvey(surveyStage)}>Visit featured biome<ArrowUpRight size={15}/></button><small>Selected from biomes unlocked at the start of your contract week. Advancing stages will not reroll it.</small></section>
   <section className="fw-panel"><h2><Check size={17}/>Your week so far</h2><strong className="fw-total">{view.completed}<small> / 6 claimed</small></strong><p>{view.ready?`${view.ready} completed contract${view.ready===1?' has':'s have'} rewards waiting.`:'Keep making progress across your outpost.'}</p><span className="fw-next-reset">Next reset: {resetLabel} (your device time)</span><small>Contracts reset every Monday at 00:00 AEST. Unclaimed weekly rewards expire at the reset.</small></section>
   <section className="fw-panel"><h2>What counts?</h2><p>Campaign victories and sweeps count as encounters. Gathering and crafting count only completed work from this contract period. Hatching counts when you collect a hatchling.</p><small>No past currency balances or lifetime totals are converted into progress. Rewards and weekly timing are calculated locally and included in your normal save.</small></section>
  </aside></div>
 </div>;
}
