import React from 'react';
import {ArrowUpCircle,CheckCircle2,Coins,Crown,Lock,Shield,Swords,Zap} from 'lucide-react';
import {MAX_GROWTH,MAX_PRIME_GROWTH,PRIME_GROWTH,PRIME_GROWTH_TIER_STEP,growthPercent,isPrimeActive,primeGrowthPercent,totalGrowthPercent} from './growth.js';
import {PRIME_TRIALS,unlockedPrimeGrowthCap} from './primeTrials.js';
import {primeGrowthCost,quotePrimeGrowth} from './primeGrowth.js';
import {money} from './game.js';
import './primeGrowth.css';

const tierRows=[{tier:1,total:PRIME_GROWTH,trial:null,bonus:'Prime battle multiplier ×1.35'},
 ...Array.from({length:MAX_PRIME_GROWTH/PRIME_GROWTH_TIER_STEP},(_,index)=>{
  const tier=index+2,primeGrowth=(index+1)*PRIME_GROWTH_TIER_STEP;
  return {tier,total:MAX_GROWTH+primeGrowth,trial:PRIME_TRIALS[index],bonus:'+5% innate Attack and Health'};
 })];

export default function PrimeGrowthPanel({save,dino,onGrow}){
 const natural=growthPercent(dino),primeGrowth=primeGrowthPercent(dino),total=totalGrowthPercent(dino);
 const cap=unlockedPrimeGrowthCap(save),eligible=!!dino?.owned&&natural===MAX_GROWTH&&isPrimeActive(dino);
 const nextOne=quotePrimeGrowth(save,dino.id,1),nextTen=quotePrimeGrowth(save,dino.id,10);
 const step=eligible?Math.min(PRIME_GROWTH_TIER_STEP-(primeGrowth%PRIME_GROWTH_TIER_STEP)||PRIME_GROWTH_TIER_STEP,Math.max(0,cap-primeGrowth)):0;
 const blockedReason=natural<MAX_GROWTH?'Reach 100% natural Growth first.':!isPrimeActive(dino)?'Awaken Prime before starting Prime Growth.':cap===0?'Clear Prime Trial Rank I to unlock the next tier.':primeGrowth>=cap&&primeGrowth<MAX_PRIME_GROWTH?'Clear Prime Trial Rank '+(Math.floor(cap/PRIME_GROWTH_TIER_STEP)+1)+' to unlock the next tier.':null;
 const progress=eligible?primeGrowth:0;
 return <section className="pg-panel" aria-labelledby="pg-title">
  <header className="pg-heading"><span className="pg-emblem"><Crown size={20}/></span><div><small>OPTIONAL ENDGAME PROGRESSION</small><h3 id="pg-title">Prime Growth · 100% to 200%</h3><p>Prime Trials unlock four growth tiers. Each tier adds +5% innate Attack and Health, up to +20% at 200% total growth. Flat equipment is added separately.</p></div><div className="pg-total"><strong>{total}%</strong><small>TOTAL GROWTH</small></div></header>
  <div className="pg-meter-copy"><span>Natural Growth <b>{natural}%</b></span><span>Prime Growth <b>{primeGrowth}% / {MAX_PRIME_GROWTH}%</b></span></div>
  <div className="pg-meter" role="progressbar" aria-label="Prime Growth" aria-valuemin={0} aria-valuemax={MAX_PRIME_GROWTH} aria-valuenow={progress}><span style={{width:(progress/MAX_PRIME_GROWTH*100)+'%'}}/></div>
  <div className="pg-tier-grid">{tierRows.map(row=>{
   const reached=row.tier===1?isPrimeActive(dino):total>=row.total;
   const unlocked=row.tier===1?natural>=PRIME_GROWTH:cap>=row.total-MAX_GROWTH;
   return <article key={row.tier} className={'pg-tier'+(reached?' is-reached':unlocked?' is-ready':' is-locked')}>
    <div className="pg-tier-state">{reached?<CheckCircle2 size={15}/>:unlocked?<Zap size={15}/>:<Lock size={15}/>}<span>{reached?'REACHED':unlocked?'UNLOCKED':'LOCKED'}</span></div>
    <strong>PRIME TIER {['I','II','III','IV','V'][row.tier-1]}</strong><b>{row.tier===1?'75% natural growth':row.total+'% total growth'}</b>
    <small>{row.trial?`Clear Prime Trial Rank ${row.trial.rank}`:'Awaken with 10 Prime Essence'}</small><small>{row.bonus}</small>
   </article>;
  })}</div>
  {!eligible&&<p className="pg-lock-note"><Shield size={15}/>{blockedReason||'Prime Growth is available to fully grown, awakened companions.'}</p>}
  {eligible&&<div className="pg-actions"><div><small>Next level</small><b>{step?`+${step}% · ${money(primeGrowthCost(dino))} Bones / level`:primeGrowth>=MAX_PRIME_GROWTH?'Prime Growth complete':'Next tier locked'}</b></div>
   <button type="button" disabled={!nextOne.ok||!nextOne.affordable} onClick={()=>onGrow(dino.id,1)}><ArrowUpCircle size={15}/>PRIME GROW +1%<small>{nextOne.ok?money(nextOne.cost)+' Bones':nextOne.reason}</small></button>
   <button type="button" disabled={!nextTen.ok||!nextTen.affordable} onClick={()=>onGrow(dino.id,10)}><ArrowUpCircle size={15}/>PRIME GROW +{nextTen.ok?nextTen.count:Math.min(10,Math.max(0,cap-primeGrowth))}%<small>{nextTen.ok?money(nextTen.cost)+' Bones':nextTen.reason}</small></button>
  </div>}
  <p className="pg-footnote"><Swords size={14}/>Prime Growth improves combat stats only. Mission, breeding and hatchling Growth bonuses stay capped at natural 100%.</p>
 </section>;
}
