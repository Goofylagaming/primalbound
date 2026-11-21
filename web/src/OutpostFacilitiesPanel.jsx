import React,{useEffect,useState,useRef} from 'react';
import {Warehouse,Hammer,Egg,Check,Lock,ArrowRight,ArrowUpRight,Coins,Leaf,Mountain,Shield,Info,ChevronRight} from 'lucide-react';
import {FACILITIES,facilityQuote,facilityEffect,upgradeFacility,facilitySummary} from './outpostFacilities.js';
import {facilityLevel} from './facilityState.js';
import './outpostFacilities.css';
const icons={Warehouse,Hammer,Egg},materials={bones:{name:'Bones',Icon:Coins,skill:'fossils'},herbs:{name:'Herbs',Icon:Leaf,skill:'forage'},stones:{name:'Stone',Icon:Mountain,skill:'stone'}};
const number=n=>Number.isFinite(n)?Math.floor(n).toLocaleString('en-AU'):'Unavailable';
export default function OutpostFacilitiesPanel({save,onBuild,onSkill}){
 const [selected,setSelected]=useState('storehouse'),[review,setReview]=useState(null),detail=useRef(null),reviewButton=useRef(null);
 const returnToReview=()=>requestAnimationFrame(()=>{(reviewButton.current&&!reviewButton.current.disabled?reviewButton.current:detail.current)?.focus({preventScroll:true});});
 const q=facilityQuote(save,selected),summary=facilitySummary(save),Icon=icons[q.facility.icon];
 useEffect(()=>setReview(null),[selected,q.review]);
 return <section className="of-page" aria-label="Outpost facilities">
  <header className="of-heading"><div><span className="op-kicker">INVEST IN YOUR HOME</span><h2>A camp worth coming back to.</h2><p>Turn supplies into permanent improvements. Build at your own pace.</p></div><div className="of-progress"><Shield size={20}/><strong>{summary.levels}<small> / {summary.maximum}</small></strong><span>UPGRADES BUILT</span></div></header>
  <div className="of-summary" aria-label="Current facility benefits"><div><Warehouse size={21}/><span><b>{summary.slots}</b><small>Equipment slots · {summary.racks}</small></span></div><div><Hammer size={21}/><span><b>−{summary.craftPercent}%</b><small>New crafting time</small></span></div><div><Egg size={21}/><span><b>−{summary.incubationPercent}%</b><small>New incubation time</small></span></div></div>
  <nav className="of-district" aria-label="Choose a facility">{FACILITIES.map(f=>{const I=icons[f.icon],level=facilityLevel(save,f.id);return <button type="button" key={f.id} aria-pressed={selected===f.id} onClick={()=>{setSelected(f.id);setReview(null);}}><span className="of-building-icon"><I size={28}/></span><span className="of-building-name"><strong>{f.name}</strong><small>{level===3?'FULLY UPGRADED':`TIER ${level} / 3`}</small></span><span className="of-tier-dots" aria-label={`${level} of 3 tiers built`}>{[1,2,3].map(n=><i className={n<=level?'built':''} key={n}/>)}</span><ChevronRight size={15}/></button>;})}</nav>
  <a className="of-detail-link" href="#facility-upgrade-detail" onClick={e=>{e.preventDefault();detail.current?.focus({preventScroll:true});detail.current?.scrollIntoView({block:"start",behavior:"instant"});}}>View selected facility details →</a>
  <div className="of-layout">
   <article ref={detail} id="facility-upgrade-detail" tabIndex={-1} className="of-blueprint" aria-label={`${q.facility.name} upgrade details`}>
    <div className="of-blueprint-heading"><span className="of-emblem"><Icon size={43}/></span><div><span className="op-kicker">{q.maxed?'FACILITY COMPLETE':'NEXT BUILDING PROJECT'}</span><h3>{q.facility.name}</h3><p>{q.facility.description}</p></div></div>
    <div className="of-benefit"><div><small>CURRENT · TIER {q.level}</small><strong>{q.currentEffect}</strong></div><ArrowRight size={22}/><div><small>{q.maxed?'ALL TIERS COMPLETE':`NEXT · TIER ${q.nextLevel}`}</small><strong>{q.maxed?'Built to last':q.nextEffect}</strong></div></div>
    <p className="of-rule"><Info size={15}/>{q.facility.note}</p>
    {!q.maxed?<>
     <h4>{q.tier.name}</h4>
     <div className="of-requirements" aria-label="Upgrade requirements"><span className={q.stageReady?'ready':''}>{q.stageReady?<Check size={15}/>:<Lock size={15}/>}Stage {q.tier.stage}<small>Current: {number(save.stage)}</small></span><span className={q.skillReady?'ready':''}>{q.skillReady?<Check size={15}/>:<Lock size={15}/>} {q.facility.skillName} {q.tier.skillLevel}<small>Current: {q.skillLevel}</small></span></div>
     <div className="of-materials" aria-label="Building materials"><div className="of-materials-head"><span>SUPPLY</span><span>OWNED / COST</span><span>SHORTFALL</span></div>{q.materials.map(m=>{const {name,Icon:I,skill}=materials[m.id];return <div className={'of-material-row'+(m.missing>0?' short':'')} key={m.id}><span><I size={18}/>{name}</span><strong>{number(m.held)} <small>/ {number(m.needed)}</small></strong><span>{m.missing>0?<button type="button" onClick={()=>onSkill(skill)} aria-label={`View ${name} gathering`}>{number(m.missing)}<ArrowUpRight size={13}/></button>:<><Check size={14}/>Ready</>}</span></div>;})}</div>
     {review===q.review?<section className="of-review" aria-label="Confirm facility upgrade"><h4>Build {q.tier.name}?</h4><p>Spend {q.materials.map(m=>`${number(m.needed)} ${materials[m.id].name}`).join(' + ')} for <b>{q.nextEffect}</b>. This is a permanent purchase, not a refundable crafting order.</p><div><button type="button" className="op-button" onClick={()=>{setReview(null);returnToReview();}}>Keep planning</button><button type="button" className="op-button op-button-primary" disabled={!q.ok} onClick={()=>{const id=selected,token=q.review;onBuild(current=>upgradeFacility(current,id,token));setReview(null);returnToReview();}}>Confirm facility upgrade<Check size={16}/></button></div></section>:<button ref={reviewButton} type="button" className="op-button op-button-primary of-build" disabled={!q.ok} onClick={()=>setReview(q.review)}>Review upgrade<ArrowRight size={16}/></button>}
     {!q.ok&&<p className="of-blocker" role="status">{q.reason}</p>}
    </>:<div className="of-complete"><Check size={25}/><strong>Every improvement is built.</strong><p>Your facility benefits are active. No more materials are needed here.</p></div>}
   </article>
   <aside className="of-roadmap" aria-label="Facility upgrade path"><h3><Mountain size={18}/>From camp to outpost</h3>{q.facility.tiers.map((t,i)=><div className={'of-step'+(i<q.level?' complete':i===q.level?' next':'')} key={t.name}><span className="of-step-number">{i<q.level?<Check size={16}/>:i+1}</span><div><small>{i<q.level?'BUILT':i===q.level?'NEXT UPGRADE':'FUTURE UPGRADE'}</small><strong>{t.name}</strong><p>{facilityEffect(selected,i+1)}</p><span>Stage {t.stage} · {q.facility.skillName} {t.skillLevel}</span></div></div>)}<div className="of-notes"><Info size={15}/><p>Benefits are permanent for this save. No real-money purchases, new currencies or construction timers. Viewing a supply source does not reassign gathering. Existing missions, orders and eggs stay intact.</p></div></aside>
  </div>
 </section>;
}
