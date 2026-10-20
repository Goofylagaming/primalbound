import React,{useState} from "react";
import {Dna,ArrowUpCircle,Lock,CheckCircle2,Crown,Coins,Zap,Heart,Swords} from "lucide-react";
import {species,art,money,speciesForDino} from "./game.js";
import {GROWTH_BOOSTS,growthBonuses,growthCost,growthPercent,isPrimeActive,nextGrowthReward,PRIME_GROWTH,MAX_GROWTH} from "./growth.js";

function GrowthPortrait({id,name,prime}){
 const [failed,setFailed]=useState(false);
 return <div className="growth-portrait">{art.creature[id]&&!failed?<img loading="lazy" src={art.creature[id]} alt={name} onError={()=>setFailed(true)}/>:<span>🦖</span>}{prime&&<b>✦ PRIME</b>}</div>;
}
export default function GrowthPage({save,onTrain,onPrime}){
 const [id,setId]=useState(save.active?.[0]||"rex");
 const owned=save.dinos.filter(d=>d.owned);
 const chosen=owned.find(d=>d.id===id)||owned[0];
 const detail=chosen&&speciesForDino(chosen);
 const growth=chosen?growthPercent(chosen):1;
 const buffs=chosen?growthBonuses(chosen):{attack:1,hp:1};
 const next=chosen?nextGrowthReward(chosen):null;
 const dormant=Boolean(chosen?.prime&&!isPrimeActive(chosen));
 return <div className="growth-page">
  <div className="page-title"><span>ANCIENT LIFE CYCLE</span><h1>DINOSAUR GROWTH</h1><p>Each dinosaur starts at 1% growth. Spend Bones to gain one growth level (1%) at a time. Powerful permanent passives unlock at 25%, 50% and 75%, with extra boosts throughout the life cycle. Prime only activates at 75% growth.</p></div>
  <div className="growth-layout">
   <section className="growth-selector panel"><h2>CHOOSE YOUR DINOSAUR</h2><div className="growth-dino-options">{owned.map(d=>{const s=speciesForDino(d);return <button key={d.id} className={chosen?.id===d.id?"chosen":""} onClick={()=>setId(d.id)}><span>🦖</span><div><strong>{d.name||s.name}</strong><small>{s.species}</small><small>{growthPercent(d)}% growth {isPrimeActive(d)?"· PRIME":""}</small></div></button>})}</div></section>
   <section className="growth-detail panel">{chosen&&detail?<><div className="growth-head"><GrowthPortrait id={chosen.speciesId||chosen.id} name={detail.species} prime={isPrimeActive(chosen)}/><div><small>{detail.species} · {detail.diet}</small><h2>{chosen.name||detail.name}</h2><strong>{growth}% GROWTH</strong><div className="growth-progress"><div style={{width:growth+"%"}}/></div><small>{growth===MAX_GROWTH?"Fully grown":MAX_GROWTH-growth+"% remaining until maturity"}</small></div></div>
    <div className="growth-current"><span><Swords size={16}/> +{Math.round((buffs.attack-1)*100)}% PERMANENT ATK</span><span><Heart size={16}/> +{Math.round((buffs.hp-1)*100)}% PERMANENT HP</span></div>
    <div className="growth-next"><div><small>NEXT LIFECYCLE BOOST</small><b>{next?next.at+"% — "+next.name:"100% — Fully grown"}</b><p>{next?next.description:"All natural growth boosts unlocked."}</p></div><button disabled={growth===MAX_GROWTH||save.bones<growthCost(chosen)} onClick={()=>onTrain(chosen.id)}><ArrowUpCircle size={17}/> {growth===MAX_GROWTH?"MAX GROWTH":"GROW +1% · "+money(growthCost(chosen))+" BONES"}</button></div>
    <div className="growth-prime"><Crown size={27}/><div><b>{isPrimeActive(chosen)?"PRIME ACTIVE":dormant?"PRIME DORMANT · REQUIRES 75%":"PRIME AWAKENING AT 75%"}</b><small>{dormant?"Legacy Prime unlock preserved; power activates once growth reaches 75%.":isPrimeActive(chosen)?"This dinosaur has awakened Prime power.":"Reach at least 75% growth and spend 10 Prime Essence."}</small></div><button disabled={chosen.prime||growth<PRIME_GROWTH||save.essence<10} onClick={()=>onPrime(chosen.id)}>{isPrimeActive(chosen)?"AWAKENED":dormant?"DORMANT":growth<PRIME_GROWTH?"LOCKED · "+(PRIME_GROWTH-growth)+"% TO GO":"ASCEND · 10 PRIME"}</button></div>
   </>:<p>Recruit a dinosaur to start growing your collection.</p>}</section>
  </div>
  <div className="growth-milestone-title"><small>PERMANENT PROGRESSION TREE</small><h2>Life cycle milestones</h2></div>
  <div className="growth-track">{GROWTH_BOOSTS.map(boost=><div key={boost.at} className={"growth-reward "+(growth>=boost.at?"earned":"locked")+" "+(boost.kind==="PASSIVE"?"passive":"minor")}><div className="growth-reward-threshold">{growth>=boost.at?<CheckCircle2 size={18}/>:<Lock size={18}/>}<strong>{boost.at}%</strong></div><span>{boost.kind==="PASSIVE"?"PERMANENT PASSIVE":"BOOST"}</span><h3>{boost.name}</h3><p>{boost.description}</p></div>)}</div>
 </div>;
}
