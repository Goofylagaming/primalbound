import DnaSourceGuide from './DnaSourceGuide.jsx';
import React from "react";
import {Dna,Crown,Coins,Lock,CheckCircle2,Shield,Zap} from "lucide-react";
import {HYBRID_SPECIES,hybridCost,normalizeGenetics,eligibleDNAStages} from "./genetics.js";
import {MUTANT_BOSSES} from "./mutantBosses.js";
import {money,encounters} from "./game.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import "./geneticLab.css";
export default function GeneticLab({save,onRecover,onForge}){
 const dna=normalizeGenetics(save.genetics).dna,pending=eligibleDNAStages(save,encounters);
 return <div className="gene-lab"><div className="page-title"><span>GENETIC EVOLUTION · RESEARCH</span><h1>THE GENETIC LABORATORY</h1><p>Defeat mutant guardians from Expedition Tier 2 onwards. Recover unique DNA once per guardian; combine with Bones and Mutation Shards to evolve original Primalbound hybrids.</p></div>
  <section className="panel gene-recovery"><div><strong><Dna size={19}/> RECOVER COMBAT DNA</strong><p>{pending} previously cleared mutant guardian{pending===1?"":"s"} with unclaimed DNA. Replays cannot duplicate these rewards.</p></div><button disabled={!pending} onClick={onRecover}>{pending?"RECOVER "+pending+" DNA CACHES":"NO UNCLAIMED DNA"}</button></section>
  <div className="gene-hybrids">{HYBRID_SPECIES.map(h=>{
   const monster=MUTANT_BOSSES.find(x=>x.id===h.bossId);
   const cost=hybridCost(h),count=dna[h.bossId]||0,owned=save.dinos.find(x=>x.id===h.id)?.owned;
   const enabled=!owned&&save.stage>=h.unlock&&count>=cost.dna&&save.shards>=cost.shards&&save.bones>=cost.bones;
   return <article className="panel gene-hybrid" key={h.id}>
    <div className="gene-hybrid-title"><Dna size={20}/><span><small>GENETIC BLUEPRINT · {h.species}</small><h3>{h.name}</h3></span>{owned?<CheckCircle2 size={20}/>:<Lock size={18}/>}</div>
    <div className="gene-portrait"><SpeciesArtwork id={h.id} name={h.name+" · "+h.species}/></div>
    <p>{monster.description}</p><div className="gene-ability"><Zap size={15}/> {h.ability} · {h.role}</div>
    <div className="gene-costs"><span><Dna size={14}/> {count}/{cost.dna} DNA</span><span><Coins size={14}/> {money(cost.bones)} Bones</span><span><Shield size={14}/> {cost.shards} Shards</span></div>
    <DnaSourceGuide save={save} hybrid={h}/>
    <button disabled={!enabled} onClick={()=>onForge(h.id)}>{owned?"✓ EVOLVED":save.stage<h.unlock?"REACH STAGE "+money(h.unlock):enabled?"EVOLVE HYBRID":"COLLECT GENETIC MATERIALS"}</button>
   </article>;
  })}</div><p className="muted-note"><Crown size={13}/> Hybrids can grow, wear gear and join your battle pack. Older completed mutant stages can claim DNA retroactively.</p>
 </div>;
}
