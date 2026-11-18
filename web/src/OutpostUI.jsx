import {missionSummary} from "./missionState.js";
import {journeyStateView as journeyView} from "./journeyState.js";
import React, {useEffect, useLayoutEffect, useRef} from 'react';
import {LayoutDashboard,Compass,Pickaxe,Castle,Swords,PawPrint,Sprout,Shield,Egg,Star,Dna,FlaskConical,Flame,BookOpen,Menu,X,ChevronRight,Coins,Zap,Leaf,Mountain,Trophy,CalendarDays,Target} from 'lucide-react';
import {money} from './game.js';
import {AccountButton} from './AccountButton.jsx';
import {OUTPOST_NAV, outpostView, formatWait} from './outpostView.js';
import {weeklyReadyCount} from "./weeklyContractCore.js";
import './outpostWorkspace.css';
const icons={Target,Trophy,CalendarDays,LayoutDashboard,Compass,Pickaxe,Castle,Swords,PawPrint,Sprout,Shield,Egg,Star,Dna,FlaskConical,Flame,BookOpen};

export function Meter({value,label}) {
 const safe=Math.max(0,Math.min(100,value||0));
 return <div className="op-meter" role="progressbar" aria-label={label} aria-valuenow={Math.round(safe)} aria-valuemin={0} aria-valuemax={100}><span style={{width:safe+'%'}}/></div>;
}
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
    const badge=id==='roster'?missionSummary(save,now).ready.length:id==='journal'?journeyView(save).ready.length:id==='contracts'?weeklyReadyCount(save,now):id==='hatchery'?view.readyEggs:id==='legacy'?view.readyContracts:null;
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
