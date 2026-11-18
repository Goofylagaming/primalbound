import DnaSourceGuide from './DnaSourceGuide.jsx';
import React,{useEffect,useRef,useState} from 'react';
import './researchWorkspace.css';
import {Dna,Crown,Coins,Lock,CheckCircle2,Shield,Zap,Maximize2,X} from 'lucide-react';
import {HYBRID_SPECIES,hybridCost,normalizeGenetics,eligibleDNAStages} from './genetics.js';
import {MUTANT_BOSSES} from './mutantBosses.js';
import {money,encounters,species} from './game.js';
import SpeciesArtwork from './SpeciesArtwork.jsx';
import './geneticLab.css';
import './stoneWildResearch.css';

function HybridArtworkDialog({hybrid,onClose,returnFocus}){
 const dialog=useRef(null),closeButton=useRef(null);
 useEffect(()=>{
  const node=dialog.current,previous=returnFocus||document.activeElement,overflow=document.body.style.overflow;
  node.showModal();document.body.style.overflow='hidden';
  return()=>{node.close();document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus();};
 },[]);
 return <dialog ref={dialog} className="sw-artwork-dialog" aria-labelledby="hybrid-artwork-heading" onCancel={event=>{event.preventDefault();onClose();}} onKeyDown={event=>{if(event.key==='Tab'){event.preventDefault();closeButton.current?.focus();}}} onClick={event=>{if(event.target===event.currentTarget)onClose();}}>
  <div className="sw-artwork-content"><header><div><span className="sw-paper-kicker">Hybrid archive</span><h2 id="hybrid-artwork-heading">{hybrid.name}</h2></div><button ref={closeButton} type="button" onClick={onClose} aria-label="Close artwork"><X size={20}/></button></header>
   <div className="sw-artwork-stage"><SpeciesArtwork id={hybrid.id} name={hybrid.name+' · '+hybrid.species} loading="eager" decoding="async"/></div>
   <p>{hybrid.species} · {hybrid.rarity} · {hybrid.role}</p>
  </div>
 </dialog>;
}

export default function GeneticLab({save,onRecover,onForge,initialHybridId=null,modalBlocked=false}){
 const dna=normalizeGenetics(save.genetics).dna,pending=eligibleDNAStages(save,encounters);
 const [selectedId,setSelectedId]=useState(initialHybridId||HYBRID_SPECIES[0].id),[query,setQuery]=useState(''),[artworkId,setArtworkId]=useState(null);
 const artworkTrigger=useRef(null);
 useEffect(()=>{if(modalBlocked)setArtworkId(null);},[modalBlocked]);
 const matches=HYBRID_SPECIES.filter(h=>[h.name,h.species,MUTANT_BOSSES.find(b=>b.id===h.bossId)?.name].some(value=>value?.toLowerCase().includes(query.trim().toLowerCase()))),selected=matches.find(h=>h.id===selectedId)||matches[0];
 const artwork=HYBRID_SPECIES.find(h=>h.id===artworkId);
 return <div className="gene-lab sw-research">
  <div className="page-title sw-research-heading"><div><span>RECOVERED DNA · EXTRAORDINARY CREATURES</span><h1>THE GENETIC LABORATORY</h1><p>Discover the creatures beyond the ordinary. Recover mutant guardian DNA and review the materials needed to evolve each hybrid.</p></div><span className="sw-archive-mark"><Dna size={17}/> {HYBRID_SPECIES.length} hybrid blueprints</span></div>
  <section className="panel gene-recovery"><div><strong><Dna size={19}/> RECOVER COMBAT DNA</strong><p>{pending} previously cleared mutant guardian{pending===1?'':'s'} with unclaimed DNA. Replays cannot duplicate these rewards.</p></div><button type="button" disabled={!pending} onClick={onRecover}>{pending?'RECOVER '+pending+' DNA CACHES':'NO UNCLAIMED DNA'}</button></section>
  <div className="rw-lab-layout sw-research-grid">
   <section className="panel rw-browser sw-research-picker"><h2 className="sw-paper-tab">Hybrid blueprints</h2><label>Search blueprints<input aria-label="Search hybrid blueprints" value={query} onChange={e=>setQuery(e.target.value)}/></label>
    <div className="rw-list sw-blueprint-list" aria-label="Hybrid blueprint browser">{matches.map(h=>{
     const cost=hybridCost(h),owned=save.dinos.some(d=>d.id===h.id&&d.owned);
     return <button type="button" key={h.id} aria-pressed={selected?.id===h.id} onClick={()=>setSelectedId(h.id)}>
      <span className="sw-blueprint-thumb" aria-hidden="true"><SpeciesArtwork id={h.id} name={h.name} alt={false} decoding="async"/></span>
      <strong>{h.name}</strong><small>{h.species} · {(dna[h.bossId]||0)+'/'+cost.dna} DNA · {owned?'EVOLVED':save.stage<h.unlock?'STAGE '+h.unlock:'BLUEPRINT'}</small>
     </button>;
    })}</div>
    {!matches.length&&<p>No blueprints match this search.</p>}{selected&&<a href="#hybrid-selected">View selected blueprint →</a>}
   </section>
   <section id="hybrid-selected" aria-label="Selected hybrid blueprint"><div className="gene-hybrids">{(selected?[selected]:[]).map(h=>{
    const monster=MUTANT_BOSSES.find(x=>x.id===h.bossId);
    const cost=hybridCost(h),count=dna[h.bossId]||0,owned=save.dinos.find(x=>x.id===h.id)?.owned;
    const enabled=!owned&&save.stage>=h.unlock&&count>=cost.dna&&save.shards>=cost.shards&&save.bones>=cost.bones;
    return <article className="gene-hybrid sw-blueprint-dossier" data-hybrid-id={h.id} key={h.id}>
     <section className="sw-dossier-main"><h2 className="sw-paper-tab">Creature dossier</h2>
      <div className="sw-hybrid-stage"><span className="sw-stage-record">HYBRID ARCHIVE · {h.role.toUpperCase()}</span><div className="gene-portrait"><SpeciesArtwork id={h.id} name={h.name+' · '+h.species} decoding="async"/></div>
       <div className="gene-hybrid-title"><span><h3>{h.name}</h3><small>GENETIC BLUEPRINT · {h.species}</small></span>{owned?<span className="sw-record-status"><CheckCircle2 size={16}/> Evolved</span>:<span className="sw-record-status"><Dna size={16}/> Blueprint</span>}</div>
      </div>
      <div className="sw-dossier-copy"><div className="sw-record-tags"><span>{h.rarity}</span><span>{h.diet}</span><span>{h.role}</span></div><p>{monster.description}</p>
       <dl className="sw-base-stats"><div><dt>Base health</dt><dd>{money(h.hp)}</dd></div><div><dt>Base attack</dt><dd>{money(h.atk)}</dd></div></dl>
       <div className="sw-signature"><span className="sw-paper-kicker">Signature ability</span><h4><Zap size={18}/>{h.ability}</h4></div>
       <button type="button" className="sw-view-art" disabled={modalBlocked} onClick={event=>{artworkTrigger.current=event.currentTarget;setArtworkId(h.id);}}><Maximize2 size={16}/>View artwork</button>
      </div>
     </section>
     <aside className="sw-research-inspector" aria-label={h.name+' evolution requirements'}><h2 className="sw-paper-tab">DNA origins</h2>
      <span className="sw-paper-kicker">Hybrid lineage</span><div className="sw-lineage">{monster.parts.map((id,index)=>{
       const parent=species.find(s=>s.id===id);return <div className="sw-parent" key={id+'-'+index}><Dna size={16}/><span>{parent?.species||id}</span></div>;
      })}</div>
      <div className="sw-unlock-status"><span>{save.stage>=h.unlock?<CheckCircle2 size={15}/>:<Lock size={15}/>} Campaign requirement</span><strong>Stage {money(h.unlock)}</strong><small>Your frontier: {money(save.stage)}</small></div>
      <div className="sw-dna-progress"><div><span>Matching guardian DNA</span><strong>{count}/{cost.dna}</strong></div><progress value={Math.min(count,cost.dna)} max={cost.dna} aria-label={h.name+' DNA: '+count+' of '+cost.dna}/></div>
      <div className="gene-costs sw-evolution-costs" aria-label="Evolution costs"><span className={count>=cost.dna?'is-funded':''}><Dna size={15}/><span>{count}/{cost.dna} DNA</span></span><span className={save.bones>=cost.bones?'is-funded':''}><Coins size={15}/><span>{money(cost.bones)} Bones<small>{money(save.bones)} available</small></span></span><span className={save.shards>=cost.shards?'is-funded':''}><Shield size={15}/><span>{cost.shards} Shards<small>{money(save.shards||0)} available</small></span></span></div>
      <button disabled={!enabled} onClick={()=>onForge(h.id)}>{owned?'✓ EVOLVED':save.stage<h.unlock?'REACH STAGE '+money(h.unlock):enabled?'EVOLVE HYBRID':'COLLECT GENETIC MATERIALS'}</button>
      <p className="sw-spend-note">{owned?'This hybrid is already part of your collection.':`Evolution spends ${cost.dna} matching DNA, ${money(cost.bones)} Bones and ${cost.shards} Shards.`}</p>
      <DnaSourceGuide save={save} hybrid={h}/>
     </aside>
    </article>;
   })}</div>{!selected&&<p className="sw-empty-record">Choose a matching blueprint to inspect its record.</p>}</section>
  </div>
  <p className="muted-note"><Crown size={13}/> Hybrids can grow, wear gear and join your battle pack. Older completed mutant stages can claim DNA retroactively.</p>
  {artwork&&!modalBlocked&&<HybridArtworkDialog key={artwork.id} hybrid={artwork} returnFocus={artworkTrigger.current} onClose={()=>setArtworkId(null)}/>}
 </div>;
}
