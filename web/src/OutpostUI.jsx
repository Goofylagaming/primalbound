import {facilityTotal} from "./facilityState.js";
import {workshopSummary,loadWorkshopGoalSummary} from "./workshopSummary.js";
import {missionSummary} from "./missionState.js";
import {journeyView} from "./journey.js";
import React, {lazy, Suspense, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {LayoutDashboard,Compass,Pickaxe,Castle,Swords,PawPrint,Sprout,Shield,Egg,Star,Dna,FlaskConical,Flame,BookOpen,Menu,X,ChevronRight,ArrowUpRight,ArrowRight,Coins,Zap,Leaf,Mountain,Clock3,Trophy,Check,Backpack,Cloud,CloudOff,MapPin,CalendarDays,Target,Hammer,Gift} from 'lucide-react';
import {art, biomes, encounters, money, species, speciesForDino} from './game.js';
import {growthPercent, isPrimeActive} from './growth.js';
import {REST_AMOUNT, BREW_AMOUNT} from './staminaRecovery.js';
import {AccountButton} from './AccountButton.jsx';
import {cloudStatus} from './cloudStatus.js';
import {OUTPOST_NAV, outpostView, formatWait} from './outpostView.js';
import {weeklyView} from "./weeklyContracts.js";
import {loginRewardView} from "./dailyLogin.js";
import './outpostWorkspace.css';
import SpeciesArtwork from './SpeciesArtwork.jsx';
import {creatureArtworkSources} from './creatureArtwork.js';
const icons={Target,Trophy,CalendarDays,LayoutDashboard,Compass,Pickaxe,Castle,Swords,PawPrint,Sprout,Shield,Egg,Star,Dna,FlaskConical,Flame,BookOpen};

function Meter({value,label}) {
 const safe=Math.max(0,Math.min(100,value||0));
 return <div className="op-meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(safe)} aria-valuemin={0} aria-valuemax={100}><span style={{width:safe+'%'}}/></div>;
}
function CreatureImage({dino}) {
 const id=dino.speciesId||dino.id, s=speciesForDino(dino);
 const [failed,setFailed]=useState(false);
 return <div className="op-creature-image">{creatureArtworkSources(id,art)&&!failed?<SpeciesArtwork id={id} name={s?.species||'Dinosaur'} onError={()=>setFailed(true)}/>:<PawPrint size={38} aria-label={s?.species||'Dinosaur'}/>}</div>;
}
const CraftingGoalSummary=lazy(loadWorkshopGoalSummary);
const JourneySummary=lazy(()=>import("./OutpostSummaries.jsx").then(module=>({default:module.JourneySummary})));
const WeeklySummary=lazy(()=>import("./OutpostSummaries.jsx").then(module=>({default:module.WeeklySummary})));
export function OutpostSidebar({tab,save,now,open,onClose,onNavigate}) {
 const panel=useRef(null),view=outpostView(save,now);
 useEffect(()=>{
  if(!open)return;
  const media=window.matchMedia('(max-width:760px)');
  if(!media.matches){onClose();return;}
  const onResize=()=>{if(!media.matches)onClose();};
  media.addEventListener('change',onResize);
  const previous=document.activeElement, overflow=document.body.style.overflow;
  document.body.style.overflow='hidden';
  const buttons=()=>Array.from(panel.current?.querySelectorAll('button:not(:disabled),a[href]')||[]);
  buttons()[0]?.focus();
  const handle=e=>{
   if(e.key==='Escape'){e.preventDefault();onClose();}
   if(e.key==='Tab'){
    const items=buttons(),first=items[0],last=items.at(-1);
    if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
  };
  document.addEventListener('keydown',handle);
  return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',handle);media.removeEventListener('change',onResize);previous?.focus?.();};
 },[open,onClose]);
 return <>
  {open&&<button className="op-nav-scrim" aria-label="Close navigation backdrop" onClick={onClose} tabIndex={-1}/>}
  <aside id="outpost-navigation" ref={panel} className={'op-sidebar'+(open?' is-open':'')} aria-label="Outpost navigation" role={open?'dialog':undefined} aria-modal={open?true:undefined}>
   <div className="op-brand"><span className="op-brand-mark"><PawPrint size={24}/></span><div><strong>PRIMALBOUND</strong><small>THE WILDLANDS AWAIT</small></div><button className="op-close-nav" aria-label="Close navigation" onClick={onClose}><X size={20}/></button></div>
   <nav className="op-nav" aria-label="Game activities">{OUTPOST_NAV.map(group=><section key={group.label}><h2>{group.label}</h2>{group.items.map(([id,label,icon])=>{
    const Icon=icons[icon];
    const badge=id==='roster'?missionSummary(save,now).ready.length:id==='journal'?journeyView(save).ready.length:id==='contracts'?weeklyView(save,now).ready:id==='hatchery'?view.readyEggs:id==='legacy'?view.readyContracts:null;
    return <button type="button" key={id} aria-label={label} title={label} className={tab===id?'is-active':''} aria-current={tab===id?'page':undefined} onClick={()=>onNavigate(id)}><Icon size={17}/><span>{label}</span>{badge>0?<b className="op-nav-badge" title="Ready to claim">{badge}</b>:id==='camp'?<i className="op-live-dot" aria-label="Gathering active"/>:null}</button>;
   })}</section>)}</nav>
   <button className="op-side-activity" onClick={()=>onNavigate('camp')}><span className="op-kicker"><i className="op-live-dot"/> GATHERING ACTIVE</span><strong><Pickaxe size={16}/>{view.job.name}</strong><small>{view.supplies.capReached?'Storage full · collect supplies':view.job.rate+' · up to 8h offline'}</small><Meter value={view.cycle} label="Current gathering cycle"/></button>
   <div className="op-sidebar-footer">EXPEDITION OUTPOST <span>UI 01</span></div>
  </aside>
 </>;
}
const headerAmount=new Intl.NumberFormat("en-AU",{notation:"compact",maximumFractionDigits:2});
const compactBalance=n=>headerAmount.format(Math.floor(n));
export function OutpostHeader({tab,save,now,cloud,open,onMenu,onNavigate,onExport}) {
 const header=useRef(null);
 useLayoutEffect(()=>{
  const node=header.current,shell=node?.closest('.outpost-shell');if(!node||!shell)return;
  const measure=()=>shell.style.setProperty('--op-header-clearance',Math.ceil(node.getBoundingClientRect().height+16)+'px');measure();
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  if(observer)observer.observe(node);else window.addEventListener('resize',measure);
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);shell.style.removeProperty('--op-header-clearance');};
 },[]);
 const view=outpostView(save,now);
 const title=OUTPOST_NAV.flatMap(g=>g.items).find(x=>x[0]===tab)?.[1]||'Outpost';
 const resources=[
  {label:'Bones',value:money(save.bones),display:compactBalance(save.bones),Icon:Coins,to:'resources:bones',tip:'Where to find and spend Bones'},
  {label:'Prime',value:money(save.essence),display:compactBalance(save.essence),Icon:Zap,to:'resources:essence',tip:'Where to find and spend Prime Essence'},
  {label:'Stamina',value:`${view.stamina.value}/100`,Icon:Flame,to:'resources:stamina',tip:view.full?'Stamina full':`Next point in ${formatWait(view.nextStamina)} · recovery at Outpost`},
  {label:'Herbs',value:money(save.idle.herbs),display:compactBalance(save.idle.herbs),Icon:Leaf,to:'resources:herbs',tip:'Where to find and spend Herbs'},
  {label:'Stone',value:money(save.idle.stones),display:compactBalance(save.idle.stones),Icon:Mountain,to:'resources:stones',tip:'Where to find and spend Stone'},
  {label:'Shards',value:money(save.shards||0),display:compactBalance(save.shards||0),Icon:Dna,to:'resources:shards',tip:'Where to find and spend Mutation Shards'}
 ];
 return <header ref={header} className="op-top">
  <div className="op-top-line"><button className="op-menu-toggle" aria-label="Open navigation" aria-expanded={open} aria-controls="outpost-navigation" onClick={onMenu}><Menu size={22}/></button><div className="op-breadcrumb"><Compass size={17}/><span>Basecamp</span><ChevronRight size={13}/><strong>{title}</strong></div><div className="op-account"><AccountButton cloud={cloud} onExportDevice={onExport}/></div></div>
  <div className="op-resource-bar" aria-label="Player resources">{resources.map(({label,value,display,Icon,to,tip})=><button key={label} className={'op-resource resource-'+label.toLowerCase()} title={`${label}: ${value}. ${tip}`} aria-label={`${label}: ${value}. ${tip}`} onClick={()=>onNavigate(to)}><Icon size={19}/><span><small>{label}</small><strong>{display||value}</strong></span></button>)}</div>
 </header>;
}
function PanelTitle({Icon,title,action,onAction}) {
 return <div className="op-panel-title"><h2><Icon size={18}/>{title}</h2>{action&&<button className="op-text-button" onClick={onAction}>{action}<ArrowUpRight size={14}/></button>}</div>;
}
export function OutpostOverview({save,now,cloud,party,packPower,onNavigate,onContinue,onCollect,onRecover,onClaimMission,onClaimLogin}) {
 const [workspace,setWorkspace]=useState('expedition');
 const v=outpostView(save,now),sync=cloudStatus(cloud),login=loginRewardView(save,now);
 const workshop=workshopSummary(save,now);
 const workshopStatus=workshop.kind==='goal'?<Suspense fallback={workshop.label}><CraftingGoalSummary save={save} goal={workshop.goal} recipe={workshop.recipe} now={now}/></Suspense>:workshop.label;
 const biomeArt=art.biome[v.position.biome%art.biome.length];
 const cloudLabel=cloud.connected?sync.badge:cloud.user?'Choose your save':cloud.availability==='checking'?'Checking account…':'Guest · this device';
 return <div className="op-overview">
  <div className="op-page-heading"><div><span className="op-kicker">YOUR EXPEDITION OUTPOST</span><h1>The wilds are calling.</h1><p>Gather supplies. Grow your pack. Venture further.</p></div><span className="op-day-tag"><MapPin size={15}/>{v.biome.name}</span></div>
  <nav className="op-overview-workspaces" aria-label="Outpost workspaces">{[['expedition','Expedition & pack'],['supplies','Supplies & recovery'],['rewards','Rewards & records'],['services','Outpost services']].map(([id,label])=>{const ready=id==='rewards'?v.readyContracts+Number(login.ready)+journeyView(save).ready.length+weeklyView(save,now).ready:id==='supplies'?Number(v.hasSupplies)+Number(!v.restDisabled)+Number(!v.brewDisabled):0;return <button type="button" key={id} aria-pressed={workspace===id} onClick={()=>setWorkspace(id)}>{label}{ready>0&&<small> · {ready} ready</small>}</button>;})}</nav>
  <div className={'op-dashboard-grid overview-'+workspace}>
   <div className="op-dashboard-main" hidden={workspace!=='expedition'&&workspace!=='rewards'}>
    <section hidden={workspace!=='expedition'} className="op-frontier" style={{backgroundImage:`linear-gradient(90deg,rgba(15,25,24,.96) 5%,rgba(15,25,24,.72) 58%,rgba(15,25,24,.18)),url("${biomeArt}")`}} aria-label="Current expedition">
     <div className="op-frontier-copy"><span className="op-kicker">EXPEDITION {String(v.position.tierIndex+1).padStart(2,'0')} <span className="op-divider">/</span> {v.complete?'ALL STAGES CLEARED':'YOUR FRONTIER'}</span><h2>{v.biome.name}</h2><p>{v.biome.subtitle}. {v.complete?'All expedition stages cleared. Revisit an encounter or strengthen your pack.':'Your next encounter awaits.'}</p><div className="op-frontier-facts"><span><Swords size={15}/>Stage {money(v.frontier.global)}</span><span><PawPrint size={15}/>{v.frontier.enemy}</span></div><button className="op-button op-button-primary" onClick={onContinue}><Compass size={17}/>{v.complete?'Revisit expedition':'Continue expedition'}<ArrowRight size={17}/></button></div>
     <div className="op-frontier-progress"><div><span>Tier {v.position.tierIndex+1} exploration</span><strong>{money(v.tierCleared)} / 1,000</strong></div><Meter value={v.tierPercent} label="Current expedition tier completion"/></div>
    </section>
    <section hidden={workspace!=='expedition'} className="op-panel op-pack-panel"><PanelTitle Icon={PawPrint} title="Your active pack" action="Manage" onAction={()=>onNavigate('roster')}/><div className="op-pack-summary"><span>{party.length} of 3 companions deployed</span><strong><Swords size={14}/>{money(packPower)} <small>POWER</small></strong></div><div className="op-pack-grid">{party.map(d=>{const s=speciesForDino(d);return <button key={d.id} data-companion-id={d.id} className="op-pack-card" onClick={()=>onNavigate('growth:'+d.id)} aria-label={`Train ${d.name||s?.name}, ${growthPercent(d)}% growth`}><div className="op-portrait-wrap"><CreatureImage dino={d}/><span className="op-role-tag">{s?.role||'Companion'}</span>{isPrimeActive(d)&&<span className="op-prime-badge">✦ PRIME</span>}</div><div className="op-pack-copy"><strong>{d.name||s?.name}</strong><small>{s?.species}</small><div className="op-growth-label"><span>Growth</span><b>{growthPercent(d)}%</b></div><Meter value={growthPercent(d)} label={`${d.name||s?.name} growth`}/></div></button>})}{Array.from({length:Math.max(0,3-party.length)},(_,i)=><button key={'empty-'+i} className="op-pack-empty" onClick={()=>onNavigate('roster')}><PawPrint size={28}/><span>Deploy a creature</span></button>)}</div><div className="op-pack-footer"><span>Passive boosts at 25%, 50% and 75% growth</span><button className="op-text-button" onClick={()=>onNavigate('equipment')}><Shield size={14}/>Check loadout<ArrowRight size={14}/></button></div></section>
    <section hidden={workspace!=='rewards'} className="op-panel"><PanelTitle Icon={Trophy} title="Daily field contracts" action="View legacy" onAction={()=>onNavigate('legacy')}/><div className="op-contracts">{v.contracts.map(m=><div className="op-contract" key={m.id}><span className={'op-contract-icon'+(m.claimed?' is-done':'')}>{m.claimed?<Check size={19}/>:<Swords size={19}/>}</span><div className="op-contract-copy"><strong>{m.name}</strong><small>{m.description} · {money(m.reward.bones)} Bones + {m.reward.essence} Prime</small><Meter value={m.value/m.target*100} label={`${m.name} completion`}/></div><span className="op-contract-count">{m.value}/{m.target}</span><button className="op-button op-button-small" disabled={!m.ready} onClick={()=>onClaimMission(m.id)} aria-label={`Claim ${m.name}`}>{m.claimed?'Claimed':m.ready?'Claim':'In progress'}</button></div>)}</div><p className="op-panel-footnote">Resets daily at 00:00 AEST. Claimed rewards go straight to your resources.</p></section>
   </div>
   <div className="op-dashboard-side" hidden={workspace==='expedition'}>
    <section hidden={workspace!=='supplies'} className="op-panel op-gathering"><PanelTitle Icon={Pickaxe} title="Gathering" action="Change" onAction={()=>onNavigate('camp')}/><span className="op-status"><i className="op-live-dot"/>{v.supplies.capReached?'STORAGE AT CAP':'WORKING WHILE YOU’RE AWAY'}</span><h3>{v.job.name}</h3><div className="op-gathering-rate"><span>{v.job.rate}</span><small>{v.supplies.capReached?'Collect to resume':`Next yield ≈ ${formatWait(v.nextYield)}`}</small></div><Meter value={v.cycle} label="Gathering progress"/><div className="op-supplies"><span><Coins size={17}/><b>{money(v.supplies.bones)}</b><small>Bones</small></span><span><Leaf size={17}/><b>{money(v.supplies.herbs)}</b><small>Herbs</small></span><span><Mountain size={17}/><b>{money(v.supplies.stones)}</b><small>Stone</small></span></div><button className="op-button op-button-primary op-button-wide" disabled={!v.hasSupplies} onClick={onCollect}><Backpack size={16}/>Collect supplies</button><p className="op-panel-footnote"><Clock3 size={12}/>{v.supplies.minutes} min stored · 8 hour limit</p></section>
    <section hidden={workspace!=='rewards'} className="op-panel op-login-rewards"><PanelTitle Icon={Gift} title="Daily login reward"/><div className="op-login-days">{login.cycle.map(entry=><span key={entry.day} className={entry.day===login.day?"current":""}><b>DAY {entry.day}</b><small>{entry.label}</small></span>)}</div><div className="op-login-current"><span><Gift size={20}/></span><div><small>DAY {login.day} · {login.current.label.toUpperCase()}</small><strong>{Object.entries(login.current.reward).map(([key,value])=>value+" "+({bones:"Bones",essence:"Prime",shards:"Shards",herbs:"Herbs",stones:"Stone"}[key]||key)).join(" · ")}</strong><p>Missed days never reset. One claim per AEST day.</p></div></div><button className="op-button op-button-primary op-button-wide" disabled={!login.ready} onClick={onClaimLogin}>{login.blocked?"CHECK DEVICE DATE":login.claimedToday?"CLAIMED TODAY":"CLAIM DAY "+login.day+" REWARD"}</button></section>
    <section hidden={workspace!=='supplies'} className="op-panel op-energy"><PanelTitle Icon={Flame} title="Rest & recover"/><div className="op-energy-total"><strong>{v.stamina.value}<small> / 100</small></strong><span>{v.full?'Fully rested':`+1 in ≈ ${formatWait(v.nextStamina)}`}</span></div><Meter value={v.stamina.value} label="Stamina"/><button className="op-recovery" disabled={v.restDisabled} onClick={()=>onRecover('rest')}><Leaf size={19}/><span><strong>Camp rest <b>+{REST_AMOUNT}</b></strong><small>{v.restReason}</small></span><ChevronRight size={16}/></button><button className="op-recovery" disabled={v.brewDisabled} onClick={()=>onRecover('brew')}><FlaskConical size={19}/><span><strong>Herb tonic <b>+{BREW_AMOUNT}</b></strong><small>{v.brewReason}</small></span><ChevronRight size={16}/></button></section>
    <section hidden={workspace!=='services'} className="op-panel op-outpost-status"><PanelTitle Icon={BookOpen} title="Around the outpost"/><button onClick={()=>onNavigate('facilities')}><Mountain size={19}/><span><strong>Outpost facilities</strong><small>{facilityTotal(save)} / 9 upgrades · storage, crafting &amp; incubation</small></span><ChevronRight size={15}/></button><button onClick={()=>onNavigate('camp')}><Hammer size={19}/><span><strong>Homestead & Workshop</strong><small>{workshopStatus}</small></span><ChevronRight size={15}/></button><button onClick={()=>onNavigate('roster:missions')}><Compass size={19}/><span><strong>Sanctuary Missions</strong><small>{missionSummary(save,now).ready.length?missionSummary(save,now).ready.length+" team(s) ready to collect":missionSummary(save,now).jobs.length+" team(s) away · send reserve companions"}</small></span><ChevronRight size={15}/></button><button onClick={()=>onNavigate('hatchery')}><Egg size={19}/><span><strong>Hatchery</strong><small>{v.readyEggs?`${v.readyEggs} ready to hatch`:v.eggs?`Next hatch in ${formatWait(v.nextEgg)}`:'No eggs incubating'}</small></span><ChevronRight size={15}/></button><button onClick={()=>onNavigate('equipment')}><Shield size={19}/><span><strong>Armoury</strong><small>{v.gearCount} / {v.gearCap} gear slots · break down extras</small></span><ChevronRight size={15}/></button><button onClick={()=>onNavigate('legacy')}><BookOpen size={19}/><span><strong>Legacy &amp; save tools</strong><small>{money(v.cleared)} stages cleared · {money(save.wins)} wins</small></span><ChevronRight size={15}/></button></section>
   </div>
  </div>
  {workspace==='rewards'&&<Suspense fallback={<p role="status">Loading records…</p>}><div className="op-overview-records"><JourneySummary save={save} onOpen={()=>onNavigate("milestones")}/>
  <WeeklySummary save={save} now={now} onOpen={()=>onNavigate("contracts")}/></div></Suspense>}
  <footer className="op-overview-footer"><span>{biomes.length} biomes <i>·</i> {money(encounters.length)} encounters <i>·</i> {species.length} species</span><button className={'op-text-button'+(cloud.sync==='error'?' op-save-error':'')} onClick={()=>cloud.availability==='available'?cloud.setOpen(true):onNavigate('legacy')} title={cloud.connected?sync.detail:'Save tools and backups'}>{cloud.connected&&cloud.sync==='saved'?<Cloud size={14}/>:<CloudOff size={14}/>} {cloudLabel}</button></footer>
 </div>;
}
