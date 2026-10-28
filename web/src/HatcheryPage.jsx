import BreedingPairsPanel from './BreedingPairsPanel.jsx';
import {pairParentName} from './breedingPairs.js';
import {missionAwayIds} from './missionState.js';
import {reviewBreeding} from './breedingReviews.js';
import {nurseryReduction} from "./facilityState.js";
import React,{useState,useEffect,useRef} from "react";
import {Dna,Clock,Heart,Zap,Coins,ChevronRight,CheckCircle2,Shield,Users,Lock,ArrowUpCircle,Leaf} from "lucide-react";
import {species,art,money,speciesForDino} from "./game.js";
import {geneBonuses,heritableGeneDetails,GENES,BREED_GROWTH,BREED_COST_BONES,BREED_COST_HERBS,BREED_COOLDOWN_MS,HATCHERY_EGG_CAP,HATCHERY_OFFSPRING_CAP,lineageRecord} from "./breeding.js";
import {growthPercent} from "./growth.js";
import {hatchlingAttackBonus} from "./geneBonuses.js";
import {breedingPlan} from "./breeding.js";
import BreedingPreview from "./BreedingPreview.jsx";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import {creatureArtworkSources} from "./creatureArtwork.js";

function DinoThumbnail({dino}){
 const [failed,setFailed]=useState(false);
 const id=dino.speciesId||dino.id,name=speciesForDino(dino)?.species||"Dinosaur";
 return <div className="nursery-thumb">{creatureArtworkSources(id,art)&&!failed?<SpeciesArtwork id={id} name={name} onError={()=>setFailed(true)}/>:<span>🦖</span>}</div>;
}
function remaining(until,now){const seconds=Math.max(0,Math.ceil((until-now)/1000));return seconds<=0?"Ready":Math.floor(seconds/3600)>0?Math.floor(seconds/3600)+"h "+Math.floor(seconds%3600/60)+"m":Math.floor(seconds/60)+"m "+seconds%60+"s";}
export default function HatcheryPage({save,onBreed,onHatch,onActivate,onRename,onFavorite,onPairAction,now,battleActive=false,initialLineageId=null}){
 const available=save.dinos.filter(d=>d.owned&&!d.retired),hatchery=save.hatchery||{eggs:[],cooldowns:{},totalHatched:0};
 const [first,setFirst]=useState("rex"),[second,setSecond]=useState("raptor"),[pairBusy,setPairBusy]=useState(false),parentARef=useRef(null),selectedFromPlan=useRef(false);
 useEffect(()=>{if(selectedFromPlan.current&&!pairBusy){selectedFromPlan.current=false;parentARef.current?.scrollIntoView({block:'center'});parentARef.current?.focus({preventScroll:true});}},[first,second,pairBusy]);
 const [renaming,setRenaming]=useState(null),[newName,setNewName]=useState(""),[lineageId,setLineageId]=useState(initialLineageId);
 useEffect(()=>{if(lineageId){const node=document.getElementById("hatchery-lineage-record");node?.scrollIntoView({block:"start"});node?.focus({preventScroll:true});}},[lineageId]);
 const favorites=new Set(hatchery.favorites||[]),parentOptions=[...available].sort((x,y)=>Number(favorites.has(y.id))-Number(favorites.has(x.id))||growthPercent(y)-growthPercent(x)||(x.name||speciesForDino(x)?.name||"").localeCompare(y.name||speciesForDino(y)?.name||""));
 const a=save.dinos.find(d=>d.owned&&d.id===first),b=save.dinos.find(d=>d.owned&&d.id===second);
 const [reviewPair,setReviewPair]=useState(null),[busy,setBusy]=useState(false),[breedingError,setBreedingError]=useState(''),breedingLock=useRef(false);
 const reviewed=reviewBreeding(save,a?.id,b?.id,species,{battleActive},now),pairChanged=reviewPair&&(!reviewed.ok||reviewed.review.token!==reviewPair.review.token);
 async function confirmBreeding(){if(breedingLock.current)return;breedingLock.current=true;setBusy(true);setBreedingError('');try{const result=await onBreed(reviewPair);if(result?.ok)setReviewPair(null);else setBreedingError(result?.reason||'This pair was not confirmed. Review it again.');}catch{setBreedingError('Unable to confirm breeding. Review the current pair again.');}finally{breedingLock.current=false;setBusy(false);}}
 const plan=breedingPlan(save,a?.id,b?.id,species,now);
 const offspring=save.dinos.filter(d=>d.owned&&d.speciesId);
 const ready=hatchery.eggs.filter(x=>x.readyAt<=now).length;
 const compatible=a&&b&&a.id!==b.id&&speciesForDino(a)?.diet===speciesForDino(b)?.diet;
 const breedingReady=plan.ok&&!battleActive,away=missionAwayIds(save);
 return <div className="nursery-page">
  <div className="page-title"><span>PREHISTORIC GENETICS · FAMILY LINEAGES</span><h1>HATCHERY & BREEDING</h1><p>Breed two dinosaurs of the same diet at 25% growth or higher. Incubate eggs offline, discover inherited genetic traits and raise new dinosaurs that can join your battle party.</p></div>
  <div className="nursery-summary"><div><Dna size={22}/><b>{offspring.length}/{HATCHERY_OFFSPRING_CAP}</b><small>HATCHLINGS OWNED</small></div><div><Clock size={22}/><b>{hatchery.eggs.length}/{HATCHERY_EGG_CAP}</b><small>INCUBATING EGGS</small></div><div><CheckCircle2 size={22}/><b>{ready}</b><small>READY TO HATCH</small></div><div><Leaf size={22}/><b>{money(save.idle.herbs)}</b><small>HERBS AVAILABLE</small></div></div>
  <BreedingPairsPanel save={save} parents={[first,second]} onSelect={ids=>{selectedFromPlan.current=true;setFirst(ids[0]);setSecond(ids[1]);setReviewPair(null);setBreedingError('');}} onAction={onPairAction} disabled={busy} onBusyChange={setPairBusy} now={now}/>
  <div className="nursery-columns"><section className="panel nursery-breed"><h2>BREEDING PAIR</h2><p>Select two dinosaurs. Pairs that share a parent or grandparent in their recorded lineage cannot breed. Each parent rests for six hours after breeding; the egg inherits one gene from each and may inherit one parental mutation.</p>
    <div className="nursery-parents">{[{label:"PARENT A",value:first,set:setFirst,dino:a},{label:"PARENT B",value:second,set:setSecond,dino:b}].map(row=><div className="nursery-parent" key={row.label}><label htmlFor={"breeding-"+row.label.replace(" ","-")}>{row.label}</label><select ref={row.label==="PARENT A"?parentARef:null} id={"breeding-"+row.label.replace(" ","-")} value={row.value} disabled={busy||pairBusy} onChange={e=>{row.set(e.target.value);setReviewPair(null);}}>{!parentOptions.some(d=>d.id===row.value)&&<option value={row.value}>{row.dino?.name||speciesForDino(row.dino)?.name||row.value} · unavailable</option>}{parentOptions.map(d=><option key={d.id} value={d.id}>{favorites.has(d.id)?"★ ":""}{pairParentName(save,d.id)} · {growthPercent(d)}%</option>)}</select>{row.dino&&<><DinoThumbnail dino={row.dino}/><strong>{row.dino.name||speciesForDino(row.dino)?.name}</strong><small>{speciesForDino(row.dino)?.species} · {speciesForDino(row.dino)?.diet}</small><small>PASS-ON GENE ODDS & EFFECTS</small><div className="nursery-genes nursery-parent-genes" aria-label={row.label+" pass-on gene odds and effects"}>{heritableGeneDetails(row.dino,species).map(gene=><span key={gene.id}>{gene.name} · {Math.round(gene.chance*100)}%<small>{gene.description}</small></span>)}</div><span>{growthPercent(row.dino)}% GROWTH</span><div className="nursery-meter"><div style={{width:growthPercent(row.dino)+"%"}}/></div><small>{row.dino.retired?"Retired · return in Sanctuary":away.has(row.dino.id)?"Away on a Sanctuary Mission":(hatchery.cooldowns[row.dino.id]||0)>now?"Resting: "+remaining(hatchery.cooldowns[row.dino.id],now):"Available for breeding"}</small><button type="button" className={"nursery-favorite "+(favorites.has(row.dino.id)?"is-favorite":"")} disabled={busy||pairBusy} onClick={()=>onFavorite(row.dino.id)}>{favorites.has(row.dino.id)?"★ FAVORITE BREEDER":"☆ FAVORITE BREEDER"}</button></>}</div>)}</div>
    <div className="nursery-requirements"><span className={compatible?"ok":""}><Heart size={15}/> Same diet: {compatible?"✓":"Required"}</span><span className={a&&b&&Math.min(a.level,b.level)>=BREED_GROWTH?"ok":""}><Shield size={15}/> Both at 25%+</span><span className={save.bones>=BREED_COST_BONES?"ok":""}><Coins size={15}/> {money(BREED_COST_BONES)} Bones</span><span className={save.idle.herbs>=BREED_COST_HERBS?"ok":""}><Leaf size={15}/> {BREED_COST_HERBS} Herbs</span></div>
    <BreedingPreview plan={plan}/>
    <p className="nursery-note">Nursery Shelter: {nurseryReduction(save)}% shorter incubation for new eggs, after parent growth. Existing eggs keep their finish times; parent recovery is still six hours.</p>
    {reviewPair?<div className="bp-confirm" aria-label="Confirm breeding pair"><p>Create an egg from <b>{a?.name||speciesForDino(a)?.name}</b> and <b>{b?.name||speciesForDino(b)?.name}</b>? Spend {money(BREED_COST_BONES)} Bones and {BREED_COST_HERBS} Herbs. Both parents will rest for six hours.</p><div><button className="fw-button" disabled={busy||pairBusy} onClick={()=>setReviewPair(null)}>Cancel</button><button className="fw-button fw-primary" disabled={busy||pairBusy||!breedingReady||Boolean(pairChanged)} onClick={confirmBreeding}>Confirm breeding</button></div></div>:
    <button className="primary" disabled={busy||pairBusy||!breedingReady} onClick={()=>{setReviewPair(reviewed);setBreedingError('');}}><Dna size={18}/> REVIEW BREEDING <ChevronRight size={16}/></button>}
    {pairChanged&&<p role="alert">This pair or its breeding terms changed. Cancel and review again.</p>}{breedingError&&<p role="alert">{breedingError}</p>}{busy&&<p role="status">Confirming breeding…</p>}{battleActive&&<p role="status">Close the current battle before breeding.</p>}
    <p className="nursery-note">The exact incubation time for this pair is shown above. Eggs continue incubating while the browser is closed. Reviewing or cancelling this confirmation spends nothing.</p>
  </section>
  <section className="panel nursery-incubation"><h2>INCUBATING EGGS</h2><p>Your incubator has two slots. Hatch completed eggs to create permanent, individually trainable offspring.</p>
   {hatchery.eggs.length===0&&<div className="nursery-empty"><span>🥚</span><b>Both incubators are empty</b><small>Breed two compatible dinosaurs to create your first egg.</small></div>}
   <div className="nursery-eggs">{hatchery.eggs.map(egg=>{
     const progress=Math.min(100,Math.max(0,(now-egg.startedAt)/(egg.readyAt-egg.startedAt)*100));
     const s=species.find(x=>x.id===egg.speciesId);
     return <div key={egg.id} className={"nursery-egg "+(progress>=100?"hatching":"")}><div className="nursery-egg-title"><span>🥚</span><div><strong>{s?.species||"Ancient"} Egg</strong><small>Generation {egg.generation} · {progress>=100?"Ready to hatch":remaining(egg.readyAt,now)+" remaining"}</small></div></div><div className="nursery-meter"><div style={{width:progress+"%"}}/></div><div className="nursery-genes">{egg.genes.map((id,i)=><span key={i}>{GENES.find(g=>g.id===id)?.name||"Ancient Gene"}</span>)}</div><button disabled={progress<100} onClick={()=>onHatch(egg.id)}>{progress>=100?"🐣 HATCH DINOSAUR":"INCUBATING…"}</button></div>})}</div>
   <div className="nursery-gene-guide"><h3>INHERITABLE GENES</h3>{GENES.map(g=><div key={g.id}><Dna size={14}/><b>{g.name}</b><small>{g.description}</small></div>)}<p>Inherited gene effects stack with growth passives, talents, mutations and equipped gear.</p></div>
  </section></div>
  <section className="nursery-family"><div><span>THE ANCIENT BLOODLINES</span><h2>Hatchling Sanctuary</h2></div><small>{offspring.length} offspring collected · {hatchery.totalHatched} eggs hatched · {favorites.size} shared companion favourites</small></section>
  <p className="nursery-note">Each 10% Growth milestone grants hatchlings +2% Attack, up to +20% at full growth. This bonus stacks with inherited genes.</p>
  {lineageId&&(()=>{const record=lineageRecord(save,lineageId);if(!record)return null;const name=d=>d?.name||speciesForDino(d)?.name||"Unknown";return <section id="hatchery-lineage-record" tabIndex={-1} className="lineage-panel journal-focus-target"><div className="lineage-heading"><div><span>FAMILY RECORD</span><h3>{name(record.dino)} · Generation {record.generation||"Founder"}</h3></div><button type="button" onClick={()=>setLineageId(null)}>Close</button></div><div className="lineage-grid"><div><small>PARENTS</small><strong>{record.parents.length?record.parents.map(name).join(" + "):"Founder / no recorded parents"}</strong></div><div><small>GRANDPARENTS</small><strong>{record.grandparents.length?record.grandparents.map(name).join(" · "):"No recorded grandparents"}</strong></div><div><small>SIBLINGS</small><strong>{record.siblings.length?record.siblings.map(name).join(" · "):"No recorded siblings"}</strong></div><div><small>OFFSPRING</small><strong>{record.children.length?record.children.map(name).join(" · "):"No offspring recorded"}</strong></div><div className="lineage-wide"><small>CLOSE RELATIVES · BREEDING BLOCKED</small><strong>{record.closeRelatives.length?record.closeRelatives.map(name).join(" · "):"No recorded close relatives"}</strong></div></div><p>Lineage is reconstructed from saved parent identities. Renaming a dinosaur does not break its family record.</p></section>})()}
  {offspring.length===0&&<div className="nursery-empty nursery-wide"><span>🦖</span><b>Your breeding legacy begins here</b><small>Hatched dinosaurs join the Sanctuary, Growth, Talent, Gene Lab and Armoury systems.</small></div>}
  <div className="nursery-collection">{offspring.map(d=>{
    const s=speciesForDino(d),bonus=geneBonuses(d),hatchlingBonus=hatchlingAttackBonus(d);
    return <article key={d.id} className="nursery-child"><DinoThumbnail dino={d}/><div><span>GEN {d.generation} · {s?.diet.toUpperCase()}</span><h3>{d.name}</h3><p>{s?.species} · {growthPercent(d)}% Growth · +{Math.round(hatchlingBonus*100)}% Hatchling ATK</p><small>Inherited: +{Math.round((bonus.attack-1)*100)}% Attack · +{Math.round((bonus.hp-1)*100)}% Health</small><div className="nursery-genes">{d.genes?.map((id,i)=><span key={i}>{GENES.find(g=>g.id===id)?.name}</span>)}</div>
 <div className="nursery-rename">
 {renaming===d.id?<><input aria-label="New hatchling name" maxLength={24} value={newName} onChange={e=>setNewName(e.target.value)}/><button onClick={async()=>{if(await onRename(d.id,newName))setRenaming(null)}}>SAVE NAME</button><button onClick={()=>setRenaming(null)}>CANCEL</button></>:<button onClick={()=>{setRenaming(d.id);setNewName(d.name)}}>✎ RENAME</button>}
 </div>
 <div className="nursery-child-actions"><button type="button" onClick={()=>setLineageId(d.id)}>VIEW LINEAGE</button><button type="button" className={favorites.has(d.id)?"is-favorite":""} onClick={()=>onFavorite(d.id)}>{favorites.has(d.id)?"★ BREEDING FAVORITE":"☆ FAVORITE"}</button></div><button disabled={d.retired||save.active.includes(d.id)||save.active.length>=3} onClick={()=>onActivate(d.id)}>{d.retired?"RETIRED · RETURN IN SANCTUARY":save.active.includes(d.id)?"✓ IN BATTLE PARTY":save.active.length>=3?"PARTY FULL":"+ DEPLOY TO PARTY"}</button></div></article>
  })}</div>
  <p className="muted-note">Hatchlings are separate dinosaurs with their own identity, growth, mutations, talents and equipment slots. Breeding and incubation use your normal game save, including cloud sync when connected. Outcomes are calculated on this device; multiplayer trading and real-money accelerators are not enabled.</p>
 </div>;
}

import "./hatcheryLineage.css";
