import React,{useEffect,useMemo,useRef,useState} from "react";
import {Dna,Shield,Heart,Zap,Swords,Flame,Crown,ChevronRight,Lock,CheckCircle2,Coins,AlertCircle,Layers,Star,Trophy} from "lucide-react";
import {species,art,money,speciesForDino,EXPEDITION_TIERS} from "./game.js";
import {MUTATIONS,MUTATION_LIMIT,mutationBonus} from './endgame.js';
import {mutationEligibility} from './mutationActions.js';
import {STAMINA_REGEN_MS} from "./progressionState.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import {creatureArtworkSources} from "./creatureArtwork.js";

import {workspacePage} from "./workspacePage.js";
import "./researchWorkspace.css";

function MiniPortrait({id,name}){
 const [missing,setMissing]=useState(false);
 return <div className="mutation-portrait">{creatureArtworkSources(id,art)&&!missing?<SpeciesArtwork portrait id={id} name={name} onError={()=>setMissing(true)}/>:<span aria-label={name}>🦖</span>}</div>;
}

export function MutationsPage({save,onMutate}){
 const [chosen,setChosen]=useState(save.active[0]||"rex");
 const [diet,setDiet]=useState("All"),[query,setQuery]=useState(""),[page,setPage]=useState(1),[traitId,setTraitId]=useState(null),listRef=useRef(null);
 const dinos=useMemo(()=>save.dinos.filter(d=>d.owned).filter(d=>diet==="All"||speciesForDino(d)?.diet===diet),[save.dinos,diet]);
 const matches=dinos.filter(d=>{const sp=speciesForDino(d),needle=query.trim().toLowerCase();return !needle||[d.name,sp.name,sp.species].some(v=>v?.toLowerCase().includes(needle));}),browser=workspacePage(matches,{page,selectedId:chosen});
 const selected=chosen?dinos.find(d=>d.id===chosen):browser.selected;
 useEffect(()=>{listRef.current?.scrollTo(0,0);},[browser.page,query,diet]);
 const entry=selected&&speciesForDino(selected);
 const traits=entry?MUTATIONS.filter(m=>m.diet==="Any"||m.diet===entry.diet):[],trait=traits.find(m=>m.id===traitId)||traits[0];
 const active=selected?(selected.mutations||[]):[];
 const statBonus=selected?mutationBonus(selected):{attack:1,hp:1};
 return <div className="endgame rw-mutations">
  <div className="page-title"><span>ANCIENT GENETICS · CUSTOMISATION</span><h1>DINOSAUR MUTATIONS</h1><p>Specialise your dinosaurs with up to three permanent genetic traits. Choose carefully: carnivores, herbivores and omnivores have distinct evolutions.</p></div>
  <div className="genome-banner"><div className="genome-emblem"><Dna size={35}/></div><div><strong>GENETIC RESEARCH</strong><p>Mutation Shards are earned from campaign guardians and repeatable dungeons. There are no paid shortcuts.</p></div><div className="shards-counter"><Zap size={20}/><b>{money(save.shards||0)}</b><small>MUTATION SHARDS</small></div></div>
  <div className="genome-layout"><section className="genome-select panel"><h3>YOUR SANCTUARY</h3><div className="genome-diet">{["All","Carnivore","Herbivore","Omnivore"].map(f=><button key={f} className={f===diet?"active":""} onClick={()=>{setDiet(f);setChosen(null);setPage(1);setTraitId(null);}}>{f}</button>)}</div><label>Search companions<input aria-label="Search Gene companions" value={query} onChange={e=>{setQuery(e.target.value);setChosen(null);setPage(1);setTraitId(null);}}/></label><div ref={listRef} className="genome-list" aria-label="Gene companion browser">{browser.items.map((d,index)=>{const s=speciesForDino(d);return <button type="button" aria-label={"Inspect "+(d.name||speciesForDino(d).name)+" · companion "+(browser.from+index)} aria-pressed={selected?.id===d.id} key={d.id} className={selected?.id===d.id?"chosen":""} onClick={()=>{setChosen(d.id);setTraitId(null);}}><MiniPortrait id={d.speciesId||d.id} name={s.species}/><span><b>{d.name||s.name}</b><small>{s.species} · LV {d.level}</small><small>{(d.mutations||[]).length}/{MUTATION_LIMIT} TRAITS</small></span><ChevronRight size={14}/></button>})}</div><nav className="rw-pages" aria-label="Gene companion pages"><button type="button" disabled={browser.page===1} onClick={()=>{setPage(browser.page-1);setChosen(null);setTraitId(null);}}>Previous</button><span>{browser.from}–{browser.to} of {browser.total}</span><button type="button" disabled={browser.page===browser.pages} onClick={()=>{setPage(browser.page+1);setChosen(null);setTraitId(null);}}>Next</button></nav><a href="#gene-selected">View selected companion →</a></section>
  <section id="gene-selected" className="genome-detail panel" aria-label="Selected Gene companion" data-companion-id={selected?.id}>{selected&&entry?<><div className="genome-head"><MiniPortrait key={entry.id} id={entry.id} name={entry.species}/><div><small>{entry.diet.toUpperCase()} · {entry.role.toUpperCase()}</small><h2>{selected.name||entry.name}</h2><p>{entry.species} · LV {selected.level}{selected.prime?" · PRIME":""}</p></div></div>
   <div className="genome-stats"><span><Swords size={15}/> ATTACK <b>+{Math.round((statBonus.attack-1)*100)}%</b></span><span><Heart size={15}/> HEALTH <b>+{Math.round((statBonus.hp-1)*100)}%</b></span><span><Dna size={15}/> SLOTS <b>{active.length}/{MUTATION_LIMIT}</b></span></div>
   <div className="genome-heading">AVAILABLE MUTATIONS <small>Compatible with {entry.diet.toLowerCase()} dinosaurs</small></div>
   <nav className="rw-choices" aria-label="Compatible mutations">{traits.map(m=><button type="button" key={m.id} aria-pressed={trait?.id===m.id} onClick={()=>setTraitId(m.id)}>{m.name}{active.includes(m.id)?' · EQUIPPED':''}</button>)}</nav><div className="mutation-grid">{(trait?[trait]:[]).map(m=>{const equipped=active.includes(m.id),reason=equipped?null:mutationEligibility(save,selected,entry,m);return <article key={m.id} className={"mutation-card "+(equipped?"equipped":"")}>
    <div><span className="mutation-icon">{m.stat==="hp"?<Shield size={22}/>:m.stat==="both"?<Star size={22}/>:<Swords size={22}/>}</span><div><h3>{m.name}</h3><small>{m.diet.toUpperCase()} · MIN LV {m.minLevel}</small></div></div>
    <p>{m.description}</p>
    <div className="mutation-price"><span><Zap size={13}/> {m.shards} Shards</span><span><Coins size={13}/> {money(m.bones)} Bones</span></div>
    <button onClick={()=>{setChosen(selected.id);onMutate(selected.id,m.id);}} disabled={equipped||!!reason} title={reason||"Acquire mutation"}>{equipped?<><CheckCircle2 size={15}/> EQUIPPED</>:reason?<><Lock size={15}/> {reason}</>:<><Dna size={15}/> MUTATE</>}</button>
   </article>})}</div>
   </>:<p>No owned companions match these filters. Change the search or diet to choose another.</p>}</section></div>
 </div>;
}
