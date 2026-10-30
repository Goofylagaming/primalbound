import DnaSourceGuide from './DnaSourceGuide.jsx';
import React,{useState} from "react";
import "./researchWorkspace.css";
import {Dna,Crown,Coins,Lock,CheckCircle2,Shield,Zap} from "lucide-react";
import {HYBRID_SPECIES,hybridCost,normalizeGenetics,eligibleDNAStages} from "./genetics.js";
import {MUTANT_BOSSES} from "./mutantBosses.js";
import {money,encounters} from "./game.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import "./geneticLab.css";
export default function GeneticLab({save,onRecover,onForge,initialHybridId=null}){
 const dna=normalizeGenetics(save.genetics).dna,pending=eligibleDNAStages(save,encounters);
 const [selectedId,setSelectedId]=useState(initialHybridId||HYBRID_SPECIES[0].id),[query,setQuery]=useState('');
 const matches=HYBRID_SPECIES.filter(h=>[h.name,h.species,MUTANT_BOSSES.find(b=>b.id===h.bossId)?.name].some(value=>value?.toLowerCase().includes(query.trim().toLowerCase()))),selected=matches.find(h=>h.id===selectedId)||matches[0];
 return <div className="gene-lab"><div className="page-title"><span>GENETIC EVOLUTION · RESEARCH</span><h1>THE GENETIC LABORATORY</h1><p>Defeat mutant guardians from Expedition Tier 2 onwards. Recover unique DNA once per guardian; combine with Bones and Mutation Shards to evolve original Primalbound hybrids.</p></div>
  <section className="panel gene-recovery"><div><strong><Dna size={19}/> RECOVER COMBAT DNA</strong><p>{pending} previously cleared mutant guardian{pending===1?"":"s"} with unclaimed DNA. Replays cannot duplicate these rewards.</p></div><button disabled={!pending} onClick={onRecover}>{pending?"RECOVER "+pending+" DNA CACHES":"NO UNCLAIMED DNA"}</button></section>
  <div className="rw-lab-layout"><section className="panel rw-browser"><h2>Hybrid blueprints</h2><label>Search blueprints<input aria-label="Search hybrid blueprints" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="rw-list" aria-label="Hybrid blueprint browser">{matches.map(h=>{const cost=hybridCost(h),owned=save.dinos.some(d=>d.id===h.id&&d.owned);return <button type="button" key={h.id} aria-pressed={selected?.id===h.id} onClick={()=>setSelectedId(h.id)}><strong>{h.name}</strong><small>{h.species} · {(dna[h.bossId]||0)+'/'+cost.dna} DNA · {owned?'EVOLVED':save.stage<h.unlock?'STAGE '+h.unlock:'BLUEPRINT'}</small></button>})}</div>{!matches.length&&<p>No blueprints match this search.</p>}<a href="#hybrid-selected">View selected blueprint →</a></section>
  <section id="hybrid-selected" aria-label="Selected hybrid blueprint"><div className="gene-hybrids">{(selected?[selected]:[]).map(h=>{
   const monster=MUTANT_BOSSES.find(x=>x.id===h.bossId);
   const cost=hybridCost(h),count=dna[h.bossId]||0,owned=save.dinos.find(x=>x.id===h.id)?.owned;
   const enabled=!owned&&save.stage>=h.unlock&&count>=cost.dna&&save.shards>=cost.shards&&save.bones>=cost.bones;
   return <article className="panel gene-hybrid" data-hybrid-id={h.id} key={h.id}>
    <div className="gene-hybrid-title"><Dna size={20}/><span><small>GENETIC BLUEPRINT · {h.species}</small><h3>{h.name}</h3></span>{owned?<CheckCircle2 size={20}/>:<Lock size={18}/>}</div>
    <div className="gene-portrait"><SpeciesArtwork id={h.id} name={h.name+" · "+h.species}/></div>
    <p>{monster.description}</p><div className="gene-ability"><Zap size={15}/> {h.ability} · {h.role}</div>
    <div className="gene-costs"><span><Dna size={14}/> {count}/{cost.dna} DNA</span><span><Coins size={14}/> {money(cost.bones)} Bones</span><span><Shield size={14}/> {cost.shards} Shards</span></div>
    <DnaSourceGuide save={save} hybrid={h}/>
    <button disabled={!enabled} onClick={()=>onForge(h.id)}>{owned?"✓ EVOLVED":save.stage<h.unlock?"REACH STAGE "+money(h.unlock):enabled?"EVOLVE HYBRID":"COLLECT GENETIC MATERIALS"}</button>
   </article>;
  })}</div></section></div><p className="muted-note"><Crown size={13}/> Hybrids can grow, wear gear and join your battle pack. Older completed mutant stages can claim DNA retroactively.</p>
 </div>;
}
