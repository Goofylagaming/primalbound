import React, {lazy, Suspense, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {LayoutDashboard,Compass,PawPrint,FlaskConical,BookOpen,Menu,X,ChevronRight,Coins,Zap,Leaf,Mountain,Dna,Flame} from 'lucide-react';
import {money} from './game.js';
const AccountButton=lazy(()=>import('./AccountButton.jsx').then(module=>({default:module.AccountButton})));
import {OUTPOST_NAV,PRIMARY_NAV,formatWait} from './outpostNavigation.js';
import {settleStamina,staminaNextIn,STAMINA_CAP} from './progressionState.js';
import './outpostWorkspace.css';
import './stoneWildNavigation.css';
const primaryIcons={LayoutDashboard,Compass,PawPrint,FlaskConical,BookOpen};

export function Meter({value,label}) {
 const safe=Math.max(0,Math.min(100,value||0));
 return <div className="op-meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(safe)} aria-valuemin={0} aria-valuemax={100}><span style={{width:safe+'%'}}/></div>;
}
export function OutpostSidebar({tab,save,now,open,onOpen,onClose,onNavigate}) {
 const panel=useRef(null),opener=useRef(null);
 const [Drawer,setDrawer]=useState(null),[failed,setFailed]=useState(false),[attempt,setAttempt]=useState(0);
 useEffect(()=>{
  if(!open||Drawer)return;
  let current=true;setFailed(false);
  import('./ActivityNavigationDrawer.jsx').then(module=>{if(current)setDrawer(()=>module.default);},()=>{if(current)setFailed(true);});
  return()=>{current=false;};
 },[open,Drawer,attempt]);
 useEffect(()=>{
  if(!open)return;
  const previous=opener.current||document.activeElement,overflow=document.body.style.overflow;opener.current=null;
  document.body.style.overflow='hidden';
  const buttons=()=>Array.from(panel.current?.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')||[]).filter(node=>node.getClientRects().length);
  buttons()[0]?.focus();
  const handle=e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}
   if(e.key==='Tab'){
    const items=buttons(),first=items[0],last=items.at(-1);
    if(!panel.current?.contains(document.activeElement)){e.preventDefault();first?.focus();}
    else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
    else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
  };
  const contain=e=>{if(!panel.current?.contains(e.target))buttons()[0]?.focus();};
  document.addEventListener('keydown',handle,true);document.addEventListener('focusin',contain);
  return()=>{
   document.body.style.overflow=overflow;document.removeEventListener('keydown',handle,true);document.removeEventListener('focusin',contain);
   const target=previous?.isConnected&&previous!==document.body?previous:document.querySelector('[aria-label="Open navigation"]');target?.focus?.();
  };
 },[open,onClose]);
 return <>
  <aside className={'sw-primary-rail'+(open?' is-covered':'')} aria-label="Primary activities" aria-hidden={open||undefined} inert={open}>
   <div className="sw-rail-mark" aria-hidden="true"><PawPrint size={26}/></div>
   <nav className="sw-primary-nav" aria-label="Primary game activities">{PRIMARY_NAV.map(([id,short,label,icon])=>{
    const Icon=primaryIcons[icon];
    return <button type="button" key={id} aria-label={label} title={label} aria-current={tab===id?'page':undefined} onClick={()=>onNavigate(id)}><Icon size={23}/><span>{short}</span></button>;
   })}</nav>
   <button type="button" className="sw-browse-activities" aria-label="Browse all activities" title="Browse all activities" aria-expanded={open} aria-controls="outpost-navigation" onClick={event=>{opener.current=event.currentTarget;onOpen();}}><Menu size={23}/><span>Browse all</span></button>
   <span className="sw-rail-wordmark" aria-hidden="true">HOLLOW VALLEY</span>
  </aside>
  {open&&<div className="sw-navigation-layer">
   <button type="button" className="sw-navigation-backdrop" aria-label="Close navigation backdrop" onClick={onClose} tabIndex={-1}/>
   <section id="outpost-navigation" ref={panel} className="sw-activity-drawer" role="dialog" aria-modal="true" aria-labelledby="sw-navigation-title">
    <header className="sw-drawer-header"><div><small>PRIMALBOUND</small><h2 id="sw-navigation-title">All activities</h2></div><button type="button" aria-label="Close navigation" onClick={onClose}><X size={22}/></button></header>
    <div className="sw-drawer-body">{Drawer?<Drawer tab={tab} save={save} now={now} onNavigate={id=>{onNavigate(id);onClose();}}/>:failed?<div className="sw-navigation-message" role="alert"><h3>Activities could not be loaded.</h3><p>Check your connection and try again, or return to your game.</p><button type="button" onClick={()=>{panel.current?.querySelector('button')?.focus();setAttempt(value=>value+1);}}>Try loading activities again</button><button type="button" onClick={onClose}>Return to game</button></div>:<div className="sw-navigation-message" role="status" aria-busy="true"><h3>Opening your field guide…</h3><p>Loading all activities.</p></div>}</div>
   </section>
  </div>}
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
 const stamina=settleStamina(save.stamina,now);
 const title=tab==='events'?'Event controls':OUTPOST_NAV.flatMap(g=>g.items).find(x=>x[0]===tab)?.[1]||'Outpost';
 const resources=[
  {label:'Bones',value:money(save.bones),display:compactBalance(save.bones),Icon:Coins,to:'resources:bones',tip:'Where to find and spend Bones'},
  {label:'Prime',value:money(save.essence),display:compactBalance(save.essence),Icon:Zap,to:'resources:essence',tip:'Where to find and spend Prime Essence'},
  {label:'Stamina',value:stamina.value+'/'+STAMINA_CAP,Icon:Flame,to:'resources:stamina',tip:stamina.value>=STAMINA_CAP?'Stamina full':'Next point in '+formatWait(staminaNextIn(save.stamina,now))+' · recovery at Outpost'},
  {label:'Herbs',value:money(save.idle.herbs),display:compactBalance(save.idle.herbs),Icon:Leaf,to:'resources:herbs',tip:'Where to find and spend Herbs'},
  {label:'Stone',value:money(save.idle.stones),display:compactBalance(save.idle.stones),Icon:Mountain,to:'resources:stones',tip:'Where to find and spend Stone'},
  {label:'Shards',value:money(save.shards||0),display:compactBalance(save.shards||0),Icon:Dna,to:'resources:shards',tip:'Where to find and spend Mutation Shards'}
 ];
 return <header ref={header} className="op-top">
  <div className="op-top-line"><button type="button" className="op-menu-toggle" aria-label="Open navigation" aria-expanded={open} aria-controls="outpost-navigation" onClick={event=>{event.currentTarget.focus();onMenu();}}><Menu size={22}/></button><div className="op-breadcrumb"><Compass size={17}/><span>Primalbound</span><ChevronRight size={13}/><strong>{title}</strong></div><div className="op-account"><Suspense fallback={<span className="account-status">CLOUD CHECK…</span>}><AccountButton cloud={cloud} onExportDevice={onExport}/></Suspense></div></div>
  <div className="op-resource-bar" aria-label="Player resources">{resources.map(({label,value,display,Icon,to,tip})=><button key={label} className={'op-resource resource-'+label.toLowerCase()} title={label+': '+value+'. '+tip} aria-label={label+': '+value+'. '+tip} onClick={()=>onNavigate(to)}><Icon size={19}/><span><small>{label}</small><strong>{display||value}</strong></span></button>)}</div>
 </header>;
}
