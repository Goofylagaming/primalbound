import "./bulkControls.css";
import React,{Suspense,lazy,useEffect,useRef,useState} from "react";
import {Dna,ArrowUpCircle,Lock,CheckCircle2,Crown,Coins,Zap,Heart,Swords,Users} from "lucide-react";
import {art,money,speciesForDino} from "./game.js";
import {GROWTH_BOOSTS,growthBonuses,growthPercent,isPrimeActive,nextGrowthReward,PRIME_GROWTH,MAX_GROWTH,quoteGrowth} from "./growth.js";
import {hatchlingAttackBonus} from "./geneBonuses.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import {creatureArtworkSources} from "./creatureArtwork.js";

const TrainingPlanner=lazy(()=>import('./TrainingPlanner.jsx'));
const PrimeGrowthPanel=lazy(()=>import("./PrimeGrowthPanel.jsx"));

function GrowthPortrait({id,name,prime}){
 const [failed,setFailed]=useState(false);
 return <div className="growth-portrait">{creatureArtworkSources(id,art)&&!failed?<SpeciesArtwork id={id} name={name} onError={()=>setFailed(true)}/>:<span>🦖</span>}{prime&&<b>✦ PRIME</b>}</div>;
}
// Repeated upgrades are dispatched through a functional save updater in App.
// Holding starts after 350ms; releasing/cancelling immediately stops the timer.
function HoldGrowthButton({disabled,onStep,cost}){
 const delay=useRef(null),interval=useRef(null),repeated=useRef(false);
 const [holding,setHolding]=useState(false);
 function release(){
  clearTimeout(delay.current);clearInterval(interval.current);
  delay.current=null;interval.current=null;setHolding(false);
 }
 useEffect(()=>()=>{clearTimeout(delay.current);clearInterval(interval.current);},[]);
 useEffect(()=>{if(disabled){clearTimeout(delay.current);clearInterval(interval.current);delay.current=null;interval.current=null;setHolding(false);}},[disabled]);
 return <button type="button" className={"growth-hold-button"+(holding?" holding":"")} disabled={disabled}
   title="Tap once for +1%. Hold down to upgrade repeatedly while you have enough Bones."
   onPointerDown={e=>{
     if(disabled||e.button!==0)return;
     release();repeated.current=false;setHolding(true);
     // Retain press throughout label/cost changes until pointer release.
     try{e.currentTarget.setPointerCapture(e.pointerId);}catch{}
     delay.current=setTimeout(()=>{
       repeated.current=true;
       onStep(true);
       interval.current=setInterval(()=>onStep(true),140);
     },350);
   }}
   onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release} onBlur={release}
   onClick={()=>{
     if(repeated.current){repeated.current=false;return;}
     onStep(false);
   }}>
   <ArrowUpCircle size={16}/> {disabled?"UNAVAILABLE":"HOLD / TAP +1%"} <small>{money(cost)} Bones / level</small>
 </button>;
}

export default function GrowthPage({save,onTrain,onPrime,onGrow,onPrimeGrow}){
 const [id,setId]=useState(save.active?.[0]||"rex");
 const owned=save.dinos.filter(d=>d.owned);
 const chosen=owned.find(d=>d.id===id)||owned[0];
 const detail=chosen&&speciesForDino(chosen);
 const growth=chosen?growthPercent(chosen):1;
 const buffs=chosen?growthBonuses(chosen):{attack:1,hp:1};
 const next=chosen?nextGrowthReward(chosen):null;
 const dormant=Boolean(chosen?.prime&&!isPrimeActive(chosen));
 const ids=owned.map(d=>d.id);
 const selectedOne=chosen?quoteGrowth(save,[chosen.id],1):{ok:false,cost:0};
 const selectedTen=chosen?quoteGrowth(save,[chosen.id],10):{ok:false,cost:0};
 const allOne=quoteGrowth(save,ids,1);
 const allTen=quoteGrowth(save,ids,10);
 const available=q=>q.ok&&q.affordable;
 return <div className="growth-page">
  <div className="page-title"><span>ANCIENT LIFE CYCLE</span><h1>DINOSAUR GROWTH</h1><p>Spend Bones to grow dinosaurs from 1% to 100%. Buy +1% or +10% at once, or hold to level up continuously. Every upgrade applies normal permanent stats and milestone bonuses.</p></div>
  <section className="growth-bulk panel" aria-label="Upgrade all owned dinosaurs">
   <div className="growth-bulk-heading"><span className="growth-bulk-icon"><Users size={20}/></span><div><small>COLLECTION-WIDE UPGRADES</small><h2>UPGRADE ALL DINOSAURS</h2><p>Applies to all {owned.length} owned dinosaurs, skipping any already at 100%. Costs are exact; nothing is spent unless you can afford the entire purchase.</p></div><div className="growth-bones"><Coins size={17}/><span>{money(save.bones)}<small>BONES AVAILABLE</small></span></div></div>
   <div className="growth-bulk-actions">
    {[{steps:1,q:allOne},{steps:10,q:allTen}].map(({steps,q})=><div className="growth-bulk-option" key={steps}><div><strong>ALL +{steps}%</strong><small>{q.ok?q.changes.length+" dinosaurs · "+q.levels+" total levels":"All dinosaurs fully grown"}</small></div><div className="growth-price"><Coins size={14}/><b>{money(q.cost||0)}</b> Bones</div><button disabled={!available(q)} onClick={()=>onGrow(ids,steps)}><ArrowUpCircle size={15}/> UPGRADE ALL +{steps}%</button></div>)}
   </div>
  </section>
  <div className="growth-layout">
   <section className="growth-selector panel"><h2>CHOOSE YOUR DINOSAUR</h2><div className="growth-dino-options">{owned.map(d=>{const s=speciesForDino(d);return <button key={d.id} className={chosen?.id===d.id?"chosen":""} onClick={()=>setId(d.id)}><span>🦖</span><div><strong>{d.name||s.name}</strong><small>{s.species}</small><small>{growthPercent(d)}% growth {isPrimeActive(d)?"· PRIME":""}</small></div></button>})}</div></section>
   <section className="growth-detail panel">{chosen&&detail?<><div className="growth-head"><GrowthPortrait id={chosen.speciesId||chosen.id} name={detail.species} prime={isPrimeActive(chosen)}/><div><small>{detail.species} · {detail.diet}</small><h2>{chosen.name||detail.name}</h2><strong>{growth}% GROWTH</strong><div className="growth-progress"><div style={{width:growth+"%"}}/></div><small>{growth===MAX_GROWTH?"Fully grown":MAX_GROWTH-growth+"% remaining until maturity"}</small></div></div>
    <div className="growth-current"><span><Swords size={16}/> +{Math.round((buffs.attack-1)*100)}% PERMANENT ATK</span>{chosen.id.startsWith("bred-")&&<span><Dna size={16}/> +{Math.round(hatchlingAttackBonus(chosen)*100)}% HATCHLING ATK</span>}<span><Heart size={16}/> +{Math.round((buffs.hp-1)*100)}% PERMANENT HP</span></div>
    <div className="growth-next"><div><small>NEXT LIFECYCLE BOOST</small><b>{next?next.at+"% — "+next.name:"100% — Fully grown"}</b><p>{next?next.description:"All natural growth boosts unlocked."}</p></div></div>
    <div className="growth-selected-upgrades"><div className="growth-selected-title"><small>UPGRADE SELECTED DINOSAUR</small><strong>Choose increments or hold +1%</strong></div>
      <div className="growth-selected-options">
        <HoldGrowthButton key={chosen.id} disabled={!available(selectedOne)} onStep={silent=>onGrow([chosen.id],1,silent)} cost={selectedOne.cost||0}/>
        <button disabled={!available(selectedTen)} onClick={()=>onGrow([chosen.id],10)}><ArrowUpCircle size={15}/> UPGRADE +{Math.min(10,MAX_GROWTH-growth)}% <small>{money(selectedTen.cost||0)} Bones total</small></button>
      </div>
      <p className="growth-control-hint">Hold the +1% button to keep growing. The cost adjusts after every level and automatically stops spending at 100% or when Bones run out.</p>
    </div>
    <Suspense fallback={<p role="status">Loading training planner…</p>}><TrainingPlanner key={chosen.id} save={save} dino={chosen}/></Suspense>
    <div className="growth-prime"><Crown size={27}/><div><b>{isPrimeActive(chosen)?"PRIME ACTIVE":dormant?"PRIME DORMANT · REQUIRES 75%":"PRIME AWAKENING AT 75%"}</b><small>{dormant?"Legacy Prime unlock preserved; power activates once growth reaches 75%.":isPrimeActive(chosen)?"This dinosaur has awakened Prime power.":"Reach at least 75% growth and spend 10 Prime Essence."}</small></div><button disabled={chosen.prime||growth<PRIME_GROWTH||save.essence<10} onClick={()=>onPrime(chosen.id)}>{isPrimeActive(chosen)?"AWAKENED":dormant?"DORMANT":growth<PRIME_GROWTH?"LOCKED · "+(PRIME_GROWTH-growth)+"% TO GO":"ASCEND · 10 PRIME"}</button></div>
    <Suspense fallback={<div className="pg-panel" role="status">Loading Prime Growth…</div>}><PrimeGrowthPanel save={save} dino={chosen} onGrow={onPrimeGrow}/></Suspense>
   </>:<p>Recruit a dinosaur to start growing your collection.</p>}</section>
  </div>
  <div className="growth-milestone-title"><small>PERMANENT PROGRESSION TREE</small><h2>Life cycle milestones</h2></div>
  <div className="growth-track">{GROWTH_BOOSTS.map(boost=><div key={boost.at} className={"growth-reward "+(growth>=boost.at?"earned":"locked")+" "+(boost.kind==="PASSIVE"?"passive":"minor")}><div className="growth-reward-threshold">{growth>=boost.at?<CheckCircle2 size={18}/>:<Lock size={18}/>}<strong>{boost.at}%</strong></div><span>{boost.kind==="PASSIVE"?"PERMANENT PASSIVE":"BOOST"}</span><h3>{boost.name}</h3><p>{boost.description}</p></div>)}</div>
 </div>;
}
