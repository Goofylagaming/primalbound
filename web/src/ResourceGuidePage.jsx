import React,{useState} from 'react';
import {ArrowRight,Backpack,BookOpen,Coins,Dna,Flame,Leaf,Map,Mountain,Pickaxe,Shield,Zap} from 'lucide-react';
import {money} from './game.js';
import {RESOURCE_GUIDE,loginSummary} from './resourceGuide.js';
import './resourceGuide.css';
import {settleStamina} from './progressionState.js';

const ICONS={bones:Coins,essence:Zap,shards:Dna,herbs:Leaf,stones:Mountain,stamina:Flame};

function ResourceCard({resource,balance,onNavigate}){
 const Icon=ICONS[resource.id];
 return <article className="resource-guide-card" aria-label={`${resource.label} sources and uses`}>
  <header className="resource-guide-card-head"><span className={'resource-guide-icon resource-'+resource.id}><Icon size={20}/></span><div><span className="op-kicker">YOUR BALANCE</span><h2>{resource.label}</h2></div><strong className="resource-guide-balance">{money(balance)}</strong></header>
  <p className="resource-guide-summary">{resource.summary}</p>
  <div className="resource-guide-columns">
   <section><h3><Pickaxe size={15}/>Where to get it</h3>{resource.sources.map(source=><div className="resource-guide-source" key={source.title}><strong>{source.title}</strong><p>{source.text}</p><div className="resource-guide-actions">{source.actions.map(([tab,label])=><button type="button" key={tab} className="op-text-button" onClick={()=>onNavigate(tab)}>{label}<ArrowRight size={13}/></button>)}</div></div>)}</section>
   <section><h3><Backpack size={15}/>What it is for</h3>{resource.uses.map((use,index)=><button type="button" className="resource-guide-use" key={index} onClick={()=>onNavigate(use.tab)}><span>{use.text}</span><ArrowRight size={14}/></button>)}</section>
  </div>
 </article>;
}

export default function ResourceGuidePage({save,onNavigate,selectedId,onSelect,now=Date.now()}){
 const [localId,setLocalId]=useState('bones');
 const resource=RESOURCE_GUIDE.find(entry=>entry.id===(selectedId??localId))||RESOURCE_GUIDE[0];
 const balance=entry=>entry.id==='stamina'?settleStamina(save.stamina,now).value:entry.balance(save);
 const choose=onSelect||setLocalId;
 return <div className="resource-guide-page">
  <div className="op-page-heading"><div><span className="op-kicker">FIELD REFERENCE</span><h1>Resource Guide</h1><p>See how to earn each supply, what uses it, and where to go next.</p></div><BookOpen size={27} aria-hidden="true"/></div>
  <section className="resource-guide-bones-tip" aria-label="How to get Bones"><div><strong><Coins size={19}/>Need Bones?</strong><p>Set the Fossil Quarry in the Homestead for steady supplies, then claim expedition and contract rewards. Its starter rate is 10 Bones per minute, with stronger fossil sites unlocking as your Fossil Excavation skill rises.</p></div><button type="button" className="op-button op-button-primary" onClick={()=>onNavigate('camp')}>OPEN HOMESTEAD<ArrowRight size={15}/></button></section>
  <div className="resource-guide-workspace">
   <nav className="resource-guide-rail" aria-label="Resource reference categories"><span className="op-kicker">YOUR SUPPLIES</span>{RESOURCE_GUIDE.map(entry=>{const Icon=ICONS[entry.id];return <button key={entry.id} type="button" aria-label={`View ${entry.label}`} aria-pressed={resource.id===entry.id} onClick={()=>choose(entry.id)}><span className={'resource-guide-icon resource-'+entry.id}><Icon size={21}/></span><span><strong>{entry.label}</strong><small>{money(balance(entry))}{entry.id==='stamina'?' / 100':''}</small></span><ArrowRight size={14}/></button>;})}<p>Choose a supply to see its sources and uses. Viewing never spends or collects anything.</p></nav>
   <div className="resource-guide-selected"><p className="resource-guide-selection" role="status">Viewing {resource.label} · sources &amp; uses</p><ResourceCard resource={resource} balance={balance(resource)} onNavigate={onNavigate}/></div>
  </div>
  <section className="resource-guide-login"><div><Shield size={17}/><strong>Login rewards</strong></div><p>{loginSummary}</p><button type="button" className="op-text-button" onClick={()=>onNavigate('overview')}>View today’s reward<ArrowRight size={13}/></button></section>
  <section className="resource-guide-note"><Map size={16}/><span>Reward amounts can depend on your current expedition, unlocked contracts, and first-clear status. Check the reward preview on each activity before starting.</span></section>
 </div>;
}
