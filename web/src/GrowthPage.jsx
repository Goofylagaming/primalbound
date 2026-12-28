import "./bulkControls.css";
import React,{Suspense,lazy,useEffect,useRef,useState} from "react";
import {Dna,ArrowUpCircle,Lock,CheckCircle2,Crown,Coins,Zap,Heart,Swords,Users} from "lucide-react";
import {art,money,speciesForDino} from "./game.js";
import {GROWTH_BOOSTS,growthBonuses,growthPercent,isPrimeActive,nextGrowthReward,PRIME_GROWTH,MAX_GROWTH} from './growth.js';
import {quoteGrowth} from './growthActions.js';
import {hatchlingAttackBonus} from "./geneBonuses.js";
import SpeciesArtwork from "./SpeciesArtwork.jsx";
import {creatureArtworkSources} from "./creatureArtwork.js";

import {workspacePage,WORKSPACE_PAGE_SIZE} from "./workspacePage.js";
import "./creatureWorkspaces.css";

const TrainingPlanner=lazy(()=>import('./TrainingPlanner.jsx'));
const PrimeGrowthPanel=lazy(()=>import("./PrimeGrowthPanel.jsx"));

function GrowthPortrait({id,name,prime}){
 const [failed,setFailed]=useState(false);
 return <div className="growth-portrait">{creatureArtworkSources(id,art)&&!failed?<SpeciesArtwork portrait id={id} name={name} onError={()=>setFailed(true)}/>:<span>🦖</span>}{prime&&<b>✦ PRIME</b>}</div>;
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

export default function GrowthPage({save,onTrain,onPrime,onGrow,onPrimeGrow,initialId=null}){
 const owned=save.dinos.filter(d=>d.owned),initial=owned.some(d=>d.id===initialId)?initialId:save.active?.[0]||"rex";
 const [id,setId]=useState(initial);
 const [mode,setMode]=useState('natural'),[query,setQuery]=useState(''),[group,setGroup]=useState('All companions'),[page,setPage]=useState(()=>Math.floor(Math.max(0,owned.findIndex(d=>d.id===initial))/WORKSPACE_PAGE_SIZE)+1);
 const matches=owned.filter(d=>{const species=speciesForDino(d),needle=query.trim().toLowerCase();return (!needle||[d.name,species.name,species.species].some(value=>value?.toLowerCase().includes(needle)))&&(group==='All companions'||group==='Active pack'&&save.active?.includes(d.id)||group==='Needs natural growth'&&growthPercent(d)<MAX_GROWTH||group==='Prime unlocked'&&d.prime);});
 const browser=workspacePage(matches,{page,selectedId:id}),chosen=browser.selected;
 const browserRef=useRef(null);useEffect(()=>{browserRef.current?.scrollTo(0,0);},[browser.page,query,group]);
 function resetBrowser(){setPage(1);setId(null);}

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
  <nav className="gw-modes" aria-label="Growth workspaces">{[['natural','Natural growth'],['prime','Prime awakening & growth'],['collection','Collection upgrades']].map(([value,label])=><button type="button" key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}>{label}</button>)}</nav>
  {mode==='collection'?<div>  <section className="growth-bulk panel" aria-label="Upgrade all owned dinosaurs">
   <div className="growth-bulk-heading"><span className="growth-bulk-icon"><Users size={20}/></span><div><small>COLLECTION-WIDE UPGRADES</small><h2>UPGRADE ALL DINOSAURS</h2><p>Applies to all {owned.length} owned dinosaurs, skipping any already at 100%. Costs are exact; nothing is spent unless you can afford the entire purchase.</p></div><div className="growth-bones"><Coins size={17}/><span>{money(save.bones)}<small>BONES AVAILABLE</small></span></div></div>
   <div className="growth-bulk-actions">
    {[{steps:1,q:allOne},{steps:10,q:allTen}].map(({steps,q})=><div className="growth-bulk-option" key={steps}><div><strong>ALL +{steps}%</strong><small>{q.ok?q.changes.length+" dinosaurs · "+q.levels+" total levels":"All dinosaurs fully grown"}</small></div><div className="growth-price"><Coins size={14}/><b>{money(q.cost||0)}</b> Bones</div><button disabled={!available(q)} onClick={()=>onGrow(ids,steps)}><ArrowUpCircle size={15}/> UPGRADE ALL +{steps}%</button></div>)}
   </div>
  </section>
</div>:<div className="growth-layout">
   <section className="growth-selector panel"><h2>CHOOSE A COMPANION</h2><label>Search companions<input aria-label="Search Growth companions" value={query} onChange={e=>{setQuery(e.target.value);resetBrowser();}} placeholder="Name or species…"/></label><label>Collection group<select aria-label="Growth companion group" value={group} onChange={e=>{setGroup(e.target.value);resetBrowser();}}>{['All companions','Active pack','Needs natural growth','Prime unlocked'].map(value=><option key={value}>{value}</option>)}</select></label><p>{browser.from}–{browser.to} of {browser.total} matching · {owned.length} owned</p><div ref={browserRef} className="growth-dino-options" aria-label="Growth companion browser">{browser.items.map((d,index)=>{const species=speciesForDino(d);return <button type="button" key={d.id} aria-pressed={chosen?.id===d.id} aria-label={'Inspect '+(d.name||species.name)+' · companion '+(browser.from+index)} className={chosen?.id===d.id?'chosen':''} onClick={()=>setId(d.id)}><div><strong>{d.name||species.name}</strong><small>{species.species}</small><small>{growthPercent(d)}% natural growth {d.prime?'· PRIME UNLOCKED':''}</small></div></button>})}</div><nav className="cw-pages" aria-label="Growth companion pages"><button type="button" disabled={browser.page===1} onClick={()=>{setPage(browser.page-1);setId(null);}}>Previous</button><span>Page {browser.page} of {browser.pages}</span><button type="button" disabled={browser.page===browser.pages} onClick={()=>{setPage(browser.page+1);setId(null);}}>Next</button></nav>{!browser.total&&<><p>No companions match these filters.</p><button type="button" onClick={()=>{setQuery('');setGroup('All companions');resetBrowser();}}>Clear companion filters</button></>}<a href="#growth-selected">View selected companion →</a></section>
   <section id="growth-selected" className="growth-detail panel" aria-label="Selected Growth companion" data-companion-id={chosen?.id}>{chosen&&detail?<><div className="growth-head"><GrowthPortrait key={chosen.speciesId||chosen.id} id={chosen.speciesId||chosen.id} name={detail.species} prime={isPrimeActive(chosen)}/><div><small>{detail.species} · {detail.diet}</small><h2>{chosen.name||detail.name}</h2><strong>{growth}% GROWTH</strong><div className="growth-progress"><div style={{width:growth+"%"}}/></div><small>{growth===MAX_GROWTH?"Fully grown":MAX_GROWTH-growth+"% remaining until maturity"}</small></div></div>
    {mode==='natural'&&<><div className="growth-current"><span><Swords size={16}/> +{Math.round((buffs.attack-1)*100)}% PERMANENT ATK</span>{chosen.id.startsWith("bred-")&&<span><Dna size={16}/> +{Math.round(hatchlingAttackBonus(chosen)*100)}% HATCHLING ATK</span>}<span><Heart size={16}/> +{Math.round((buffs.hp-1)*100)}% PERMANENT HP</span></div>
    <div className="growth-next"><div><small>NEXT LIFECYCLE BOOST</small><b>{next?next.at+"% — "+next.name:"100% — Fully grown"}</b><p>{next?next.description:"All natural growth boosts unlocked."}</p></div></div>
    <div className="growth-selected-upgrades"><div className="growth-selected-title"><small>UPGRADE SELECTED DINOSAUR</small><strong>Choose increments or hold +1%</strong></div>
      <div className="growth-selected-options">
        <HoldGrowthButton key={chosen.id} disabled={!available(selectedOne)} onStep={silent=>onGrow([chosen.id],1,silent)} cost={selectedOne.cost||0}/>
        <button disabled={!available(selectedTen)} onClick={()=>onGrow([chosen.id],10)}><ArrowUpCircle size={15}/> UPGRADE +{Math.min(10,MAX_GROWTH-growth)}% <small>{money(selectedTen.cost||0)} Bones total</small></button>
      </div>
      <p className="growth-control-hint">Hold the +1% button to keep growing. The cost adjusts after every level and automatically stops spending at 100% or when Bones run out.</p>
    </div>
    </>}
    {mode==='prime'&&<>
    <div className="growth-prime"><Crown size={27}/><div><b>{isPrimeActive(chosen)?"PRIME ACTIVE":dormant?"PRIME DORMANT · REQUIRES 75%":"PRIME AWAKENING AT 75%"}</b><small>{dormant?"Legacy Prime unlock preserved; power activates once growth reaches 75%.":isPrimeActive(chosen)?"This dinosaur has awakened Prime power.":"Reach at least 75% growth and spend 10 Prime Essence."}</small></div><button disabled={chosen.prime||growth<PRIME_GROWTH||save.essence<10} onClick={()=>onPrime(chosen.id)}>{isPrimeActive(chosen)?"AWAKENED":dormant?"DORMANT":growth<PRIME_GROWTH?"LOCKED · "+(PRIME_GROWTH-growth)+"% TO GO":"ASCEND · 10 PRIME"}</button></div>
    <Suspense fallback={<div className="pg-panel" role="status">Loading Prime Growth…</div>}><PrimeGrowthPanel save={save} dino={chosen} onGrow={onPrimeGrow}/></Suspense></>}
    <details className="cw-planner"><summary>Plan this companion’s training budget</summary><Suspense fallback={<p role="status">Loading training planner…</p>}><TrainingPlanner key={chosen.id} save={save} dino={chosen}/></Suspense></details>
    {mode==='natural'&&<details className="cw-milestones"><summary>Life cycle milestones</summary>  <div className="growth-milestone-title"><small>PERMANENT PROGRESSION TREE</small><h2>Life cycle milestones</h2></div>
  <div className="growth-track">{GROWTH_BOOSTS.map(boost=><div key={boost.at} className={"growth-reward "+(growth>=boost.at?"earned":"locked")+" "+(boost.kind==="PASSIVE"?"passive":"minor")}><div className="growth-reward-threshold">{growth>=boost.at?<CheckCircle2 size={18}/>:<Lock size={18}/>}<strong>{boost.at}%</strong></div><span>{boost.kind==="PASSIVE"?"PERMANENT PASSIVE":"BOOST"}</span><h3>{boost.name}</h3><p>{boost.description}</p></div>)}</div></details>}
   </>:<p>No companion selected. Choose an owned companion or clear the collection filters.</p>}</section>
  </div>}
 </div>;
}
