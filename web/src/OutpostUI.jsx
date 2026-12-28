import React, {lazy, Suspense, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {Compass,Lock,Menu,X,ChevronRight,Coins,Zap,Leaf,Mountain,Dna,Flame} from 'lucide-react';
import {money} from './game.js';
const AccountButton=lazy(()=>import('./AccountButton.jsx').then(module=>({default:module.AccountButton})));
import {HUBS,pageTitle,formatWait,hubEntry,hubFor} from './outpostNavigation.js';
import worldIcon from './assets/world/hub_world.webp';
import questsIcon from './assets/world/hub_quests.webp';
import packIcon from './assets/world/hub_pack.webp';
import townIcon from './assets/world/hub_town_home.webp';
import challengesIcon from './assets/world/hub_challenges.webp';
const HelpButton=lazy(()=>import('./AccountButton.jsx').then(module=>({default:module.HelpButton})));
import {settleStamina,staminaNextIn,STAMINA_CAP} from './progressionState.js';
import './outpostWorkspace.css';
import './stoneWildNavigation.css';
import './worldLook.css';
const hubIcons={world:worldIcon,quests:questsIcon,pack:packIcon,town:townIcon,challenges:challengesIcon};
let lastReady={};
/** Ready marks, worked out once for the bar and the tabs. */
function useReady(save,now){
 const [ready,setReady]=useState(null);
 useEffect(()=>{let live=true;import('./railReady.js').then(module=>{
  if(!live)return;
  if(lastReady.save!==save||lastReady.now!==now)lastReady={save,now,value:module.readyMarks(save,now)};
  setReady(lastReady.value);
 }).catch(()=>{});return()=>{live=false;};},[save,now]);
 return ready;
}

/** The places inside the hub on show, as World shows them. */
export function HubTabs({page,save,now,gate,guide,onNavigate}){
 const hub=hubFor(page),ready=useReady(save,now),strip=useRef(null);
 useEffect(()=>{
  const row=strip.current,on=row?.querySelector('[aria-current]');
  if(on)row.scrollLeft=on.offsetLeft-(row.clientWidth-on.offsetWidth)/2;
 },[page]);
 if(!hub)return null;
 return <nav ref={strip} className="wl-tabs" aria-label={hub.label}>{hub.items.map(([id,label])=>{
  const lock=gate?.(id),mark=!lock&&ready?.places[id],next=!lock&&guide===id&&page!==id;
  return <button type="button" key={id} className={lock?'is-locked':next?'is-next':undefined} aria-current={page===id?'page':undefined} aria-label={lock?label+', locked. '+lock.short:mark||next?label+(mark?', '+mark+' ready':'')+(next?', next step':''):undefined} title={lock?.message} onClick={()=>onNavigate(id)}>{lock&&<Lock size={13}/>}{label}{mark&&<b aria-hidden="true">{mark}</b>}</button>;
 })}</nav>;
}

export function Meter({value,label}) {
 const safe=Math.max(0,Math.min(100,value||0));
 return <div className="op-meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(safe)} aria-valuemin={0} aria-valuemax={100}><span style={{width:safe+'%'}}/></div>;
}
export function OutpostSidebar({page,save,now,open,onOpen,onClose,onNavigate,gate,guide}) {
 const panel=useRef(null),opener=useRef(null);
 const [Drawer,setDrawer]=useState(null),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 const ready=useReady(save,now),currentHub=hubFor(page);
 useEffect(()=>{
  if(!open||Drawer)return;
  let current=true;setFailed(false);
  import('./ActivityNavigationDrawer.jsx').then(module=>{if(current)setDrawer(()=>module.default);},()=>{if(current)setFailed(true);});
  return()=>{current=false;};
 },[open,Drawer,attempt]);
 useEffect(()=>{
  if(!open)return;
  const previous=opener.current||document.activeElement;opener.current=null;
  let cleanup=()=>{},current=true;
  import('./drawerFocus.js').then(module=>{if(current)cleanup=module.bindDrawerFocus(panel,onClose,previous);});
  return()=>{current=false;cleanup();};
 },[open,onClose]);
 return <>
  <aside className={'sw-primary-rail'+(open?' is-covered':'')} aria-label="Primary activities" aria-hidden={open||undefined} inert={open}>
   <nav className="sw-primary-nav" aria-label="Primary game activities">{HUBS.map(hub=>{
    const {lock,target}=hubEntry(hub,gate),mark=lock?'':ready?.hubs[hub.id],next=!lock&&currentHub!==hub&&hubFor(guide)===hub;
    return <button type="button" key={hub.id} className={lock?'is-locked':next?'is-next':undefined} aria-label={hub.label+(lock?', locked. '+lock.short:mark?', '+mark+' ready':'')+(next?', next step':'')} title={lock?.short||hub.label} aria-current={currentHub===hub?'page':undefined} onClick={()=>onNavigate(target)}><img src={hubIcons[hub.id]} alt="" width="44" height="44"/><span>{hub.label}</span>{mark&&<span className="sw-ready-badge" aria-hidden="true">{mark}</span>}</button>;
   })}</nav>
   <button type="button" className="sw-browse-activities" aria-label="Browse all activities" title="Browse all activities" aria-expanded={open} aria-controls="outpost-navigation" onClick={event=>{opener.current=event.currentTarget;onOpen();}}><Menu size={23}/><span>Browse all</span></button>
   <span className="sw-rail-wordmark" aria-hidden="true">HOLLOW VALLEY</span>
  </aside>
  {open&&<div className="sw-navigation-layer">
   <button type="button" className="sw-navigation-backdrop" aria-label="Close navigation backdrop" onClick={onClose} tabIndex={-1}/>
   <section id="outpost-navigation" ref={panel} className="sw-activity-drawer" role="dialog" aria-modal="true" aria-labelledby="sw-navigation-title">
    <header className="sw-drawer-header"><div><small>PRIMALBOUND</small><h2 id="sw-navigation-title">All activities</h2></div><button type="button" aria-label="Close navigation" onClick={onClose}><X size={22}/></button></header>
    <div className="sw-drawer-body">{Drawer?<Drawer gate={gate} page={page} save={save} now={now} onNavigate={id=>{onNavigate(id);onClose();}}/>:failed?<div className="sw-navigation-message" role="alert"><h3>Activities could not be loaded.</h3><p>Check your connection and try again, or return to your game.</p><button type="button" onClick={()=>{panel.current?.querySelector('button')?.focus();setAttempt(value=>value+1);}}>Try loading activities again</button><button type="button" onClick={onClose}>Return to game</button></div>:<div className="sw-navigation-message" role="status" aria-busy="true"><h3>Opening your field guide…</h3><p>Loading all activities.</p></div>}</div>
   </section>
  </div>}
 </>;
}
const headerAmount=new Intl.NumberFormat("en-AU",{notation:"compact",maximumFractionDigits:2});
const compactBalance=n=>headerAmount.format(Math.floor(n));
export function OutpostHeader({page,save,now,cloud,open,onMenu,onNavigate,onExport}) {
 const header=useRef(null);
 useLayoutEffect(()=>{
  const node=header.current,shell=node?.closest('.outpost-shell');if(!node||!shell)return;
  const measure=()=>shell.style.setProperty('--op-header-clearance',Math.ceil(node.getBoundingClientRect().height+16)+'px');measure();
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(measure):null;
  if(observer)observer.observe(node);else window.addEventListener('resize',measure);
  return()=>{observer?.disconnect();window.removeEventListener('resize',measure);shell.style.removeProperty('--op-header-clearance');};
 },[]);
 const stamina=settleStamina(save.stamina,now);
 const title=pageTitle(page);
 const resources=[
  {label:'Bones',value:money(save.bones),display:compactBalance(save.bones),Icon:Coins,to:'resources:bones',tip:'Where to find and spend Bones'},
  {label:'Prime',value:money(save.essence),display:compactBalance(save.essence),Icon:Zap,to:'resources:essence',tip:'Where to find and spend Prime Essence'},
  {label:'Stamina',value:stamina.value+'/'+STAMINA_CAP,Icon:Flame,to:'resources:stamina',tip:stamina.value>=STAMINA_CAP?'Stamina full':'Next point in '+formatWait(staminaNextIn(save.stamina,now))+' · recovery at Outpost'},
  {label:'Herbs',value:money(save.idle.herbs),display:compactBalance(save.idle.herbs),Icon:Leaf,to:'resources:herbs',tip:'Where to find and spend Herbs'},
  {label:'Stone',value:money(save.idle.stones),display:compactBalance(save.idle.stones),Icon:Mountain,to:'resources:stones',tip:'Where to find and spend Stone'},
  {label:'Shards',value:money(save.shards||0),display:compactBalance(save.shards||0),Icon:Dna,to:'resources:shards',tip:'Where to find and spend Mutation Shards'}
 ];
 return <header ref={header} className="op-top">
  <div className="op-top-line"><button type="button" className="op-menu-toggle" aria-label="Open navigation" aria-expanded={open} aria-controls="outpost-navigation" onClick={event=>{event.currentTarget.focus();onMenu();}}><Menu size={22}/></button><div className="op-breadcrumb"><Compass size={17}/><span>Primalbound</span><ChevronRight size={13}/><strong>{title}</strong><Suspense><HelpButton page={page} onNavigate={onNavigate}/></Suspense></div><div className="op-account"><Suspense fallback={<span className="account-status">CLOUD CHECK…</span>}><AccountButton cloud={cloud} onExportDevice={onExport}/></Suspense></div></div>
  <div className="op-resource-bar" aria-label="Player resources">{resources.map(({label,value,display,Icon,to,tip})=><button key={label} className={'op-resource resource-'+label.toLowerCase()} title={label+': '+value+'. '+tip} aria-label={label+': '+value+'. '+tip} onClick={()=>onNavigate(to)}><Icon size={19}/><span><small>{label}</small><strong>{display||value}</strong></span></button>)}</div>
 </header>;
}
