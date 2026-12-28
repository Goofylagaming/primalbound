import React from 'react';
import {CircleHelp,Lock,MapPin,LayoutDashboard,Compass,Pickaxe,Castle,Swords,PawPrint,Sprout,Shield,Egg,Star,Dna,FlaskConical,Flame,BookOpen,Trophy,CalendarDays,Target} from 'lucide-react';
import {OUTPOST_NAV,outpostView} from './outpostView.js';
import {missionSummary} from './missionState.js';
import {journeyStateView} from './journeyState.js';
import {weeklyReadyCount} from './weeklyContractCore.js';
import {Meter} from './OutpostUI.jsx';
import {outpostReadiness} from './outpostReadiness.js';
const icons={overview:MapPin,world:Compass,codex:BookOpen,resources:BookOpen,journal:BookOpen,quests:Star,contracts:CalendarDays,season:CalendarDays,roster:PawPrint,growth:Sprout,equipment:Shield,talents:Star,hatchery:Egg,genetics:FlaskConical,mutations:Dna,forge:Flame,outpost:LayoutDashboard,camp:Pickaxe,operations:Compass,dungeons:Castle,hunts:Swords,training:Target,rift:Flame,help:CircleHelp,community:Trophy,profile:Trophy,legacy:BookOpen};

export default function ActivityNavigationDrawer({page,save,now,onNavigate,gate}){
 const view=outpostView(save,now),badges={outpost:outpostReadiness(save,now,view).rewards,roster:missionSummary(save,now).ready.length,journal:journeyStateView(save).ready.length,contracts:weeklyReadyCount(save,now),hatchery:view.readyEggs,legacy:view.readyContracts};
 return <>
  <nav className="op-nav" aria-label="Game activities">{OUTPOST_NAV.map(group=><section key={group.label}><h2>{group.label}</h2>{group.items.map(([id,label])=>{
   const Icon=icons[id],badge=badges[id],lock=gate?.(id);
   if(lock)return <button type="button" key={id} className="is-locked" aria-disabled="true" aria-label={label+", locked. "+lock.short} title={lock.message} onClick={()=>onNavigate(id)}><Lock size={19}/><span>{label}<small>{lock.short}</small></span></button>;
   return <button type="button" key={id} aria-label={label} title={label} className={page===id?'is-active':''} aria-current={page===id?'page':undefined} onClick={()=>onNavigate(id)}><Icon size={19}/><span>{label}</span>{badge>0?<b className="op-nav-badge" title="Ready to claim">{badge}</b>:id==='camp'?<i className="op-live-dot" aria-label="Gathering active"/>:null}</button>;
  })}</section>)}</nav>
  {!gate?.("camp")&&<button type="button" className="op-side-activity" onClick={()=>onNavigate('camp')}><span className="op-kicker"><i className="op-live-dot"/> GATHERING ACTIVE</span><strong><Pickaxe size={16}/>{view.job.name}</strong><small>{view.supplies.capReached?'Storage full · collect supplies':view.job.rate+' · up to '+(12+2*Math.min(6,(save.stage/1000|0)))+'h offline'}</small><Meter value={view.cycle} label="Current gathering cycle"/></button>}
  <p className="sw-drawer-footer">The wildlands await.</p>
 </>;
}
