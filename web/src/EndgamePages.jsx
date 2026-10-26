import React,{useMemo,useState} from "react";
import {Dna,Shield,Heart,Zap,Swords,Flame,Crown,ChevronRight,Lock,CheckCircle2,Coins,AlertCircle,Layers,Star,Trophy} from "lucide-react";
import {species,art,money,speciesForDino,EXPEDITION_TIERS} from "./game.js";
import {MUTATIONS,MUTATION_LIMIT,mutationBonus,mutationEligibility} from "./endgame.js";
import {STAMINA_REGEN_MS} from "./progression.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";

function MiniPortrait({id,name}){
 const [missing,setMissing]=useState(false);
 return <div className="mutation-portrait">{(art.creature[id]||id.startsWith("hybrid-"))&&!missing?<SpeciesArtwork id={id} name={name} onError={()=>setMissing(true)}/>:<span aria-label={name}>🦖</span>}</div>;
}

export function MutationsPage({save,onMutate}){
 const [chosen,setChosen]=useState(save.active[0]||"rex");
 const [diet,setDiet]=useState("All");
 const dinos=useMemo(()=>save.dinos.filter(d=>d.owned).filter(d=>diet==="All"||speciesForDino(d)?.diet===diet),[save.dinos,diet]);
 const selected=dinos.find(d=>d.id===chosen)||dinos[0];
 const entry=selected&&speciesForDino(selected);
 const active=selected?(selected.mutations||[]):[];
 const statBonus=selected?mutationBonus(selected):{attack:1,hp:1};
 return <div className="endgame">
  <div className="page-title"><span>ANCIENT GENETICS · CUSTOMISATION</span><h1>DINOSAUR MUTATIONS</h1><p>Specialise your dinosaurs with up to three permanent genetic traits. Choose carefully: carnivores, herbivores and omnivores have distinct evolutions.</p></div>
  <div className="genome-banner"><div className="genome-emblem"><Dna size={35}/></div><div><strong>GENETIC RESEARCH</strong><p>Mutation Shards are earned from campaign guardians and repeatable dungeons. There are no paid shortcuts.</p></div><div className="shards-counter"><Zap size={20}/><b>{money(save.shards||0)}</b><small>MUTATION SHARDS</small></div></div>
  <div className="genome-layout"><section className="genome-select panel"><h3>YOUR SANCTUARY</h3><div className="genome-diet">{["All","Carnivore","Herbivore","Omnivore"].map(f=><button key={f} className={f===diet?"active":""} onClick={()=>setDiet(f)}>{f}</button>)}</div><div className="genome-list">{dinos.map(d=>{const s=speciesForDino(d);return <button key={d.id} className={selected?.id===d.id?"chosen":""} onClick={()=>setChosen(d.id)}><MiniPortrait id={d.speciesId||d.id} name={s.species}/><span><b>{d.name||s.name}</b><small>{s.species} · LV {d.level}</small><small>{(d.mutations||[]).length}/{MUTATION_LIMIT} TRAITS</small></span><ChevronRight size={14}/></button>})}</div></section>
  <section className="genome-detail panel">{selected&&entry?<><div className="genome-head"><MiniPortrait id={entry.id} name={entry.species}/><div><small>{entry.diet.toUpperCase()} · {entry.role.toUpperCase()}</small><h2>{selected.name||entry.name}</h2><p>{entry.species} · LV {selected.level}{selected.prime?" · PRIME":""}</p></div></div>
   <div className="genome-stats"><span><Swords size={15}/> ATTACK <b>+{Math.round((statBonus.attack-1)*100)}%</b></span><span><Heart size={15}/> HEALTH <b>+{Math.round((statBonus.hp-1)*100)}%</b></span><span><Dna size={15}/> SLOTS <b>{active.length}/{MUTATION_LIMIT}</b></span></div>
   <div className="genome-heading">AVAILABLE MUTATIONS <small>Compatible with {entry.diet.toLowerCase()} dinosaurs</small></div>
   <div className="mutation-grid">{MUTATIONS.filter(m=>m.diet==="Any"||m.diet===entry.diet).map(m=>{const equipped=active.includes(m.id),reason=equipped?null:mutationEligibility(save,selected,entry,m);return <article key={m.id} className={"mutation-card "+(equipped?"equipped":"")}>
    <div><span className="mutation-icon">{m.stat==="hp"?<Shield size={22}/>:m.stat==="both"?<Star size={22}/>:<Swords size={22}/>}</span><div><h3>{m.name}</h3><small>{m.diet.toUpperCase()} · MIN LV {m.minLevel}</small></div></div>
    <p>{m.description}</p>
    <div className="mutation-price"><span><Zap size={13}/> {m.shards} Shards</span><span><Coins size={13}/> {money(m.bones)} Bones</span></div>
    <button onClick={()=>onMutate(selected.id,m.id)} disabled={equipped||!!reason} title={reason||"Acquire mutation"}>{equipped?<><CheckCircle2 size={15}/> EQUIPPED</>:reason?<><Lock size={15}/> {reason}</>:<><Dna size={15}/> MUTATE</>}</button>
   </article>})}</div>
   </>:<p>Recruit a dinosaur to begin genetic research.</p>}</section></div>
 </div>;
}
