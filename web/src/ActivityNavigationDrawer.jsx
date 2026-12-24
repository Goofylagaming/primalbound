import React from 'react';
import {MapPin,LayoutDashboard,Compass,Pickaxe,Castle,Swords,PawPrint,Sprout,Shield,Egg,Star,Dna,FlaskConical,Flame,BookOpen,Trophy,CalendarDays,Target} from 'lucide-react';
import {OUTPOST_NAV,outpostView} from './outpostView.js';
import {missionSummary} from './missionState.js';
import {journeyStateView} from './journeyState.js';
import {weeklyReadyCount} from './weeklyContractCore.js';
import {Meter} from './OutpostUI.jsx';
import {outpostReadiness} from './outpostReadiness.js';
const icons={MapPin,Target,Trophy,CalendarDays,LayoutDashboard,Compass,Pickaxe,Castle,Swords,PawPrint,Sprout,Shield,Egg,Star,Dna,FlaskConical,Flame,BookOpen};

export default function ActivityNavigationDrawer({tab,save,now,onNavigate}){
 const view=outpostView(save,now),badges={outpost:outpostReadiness(save,now,view).rewards,roster:missionSummary(save,now).ready.length,journal:journeyStateView(save).ready.length,contracts:weeklyReadyCount(save,now),hatchery:view.readyEggs,legacy:view.readyContracts};
 return <>
  <nav className="op-nav" aria-label="Game activities">{OUTPOST_NAV.map(group=><section key={group.label}><h2>{group.label}</h2>{group.items.map(([id,label,icon])=>{
   const Icon=icons[icon],badge=badges[id];
   return <button type="button" key={id} aria-label={label} title={label} className={tab===id?'is-active':''} aria-current={tab===id?'page':undefined} onClick={()=>onNavigate(id)}><Icon size={19}/><span>{label}</span>{badge>0?<b className="op-nav-badge" title="Ready to claim">{badge}</b>:id==='camp'?<i className="op-live-dot" aria-label="Gathering active"/>:null}</button>;
  })}</section>)}</nav>
  <button type="button" className="op-side-activity" onClick={()=>onNavigate('camp')}><span className="op-kicker"><i className="op-live-dot"/> GATHERING ACTIVE</span><strong><Pickaxe size={16}/>{view.job.name}</strong><small>{view.supplies.capReached?'Storage full · collect supplies':view.job.rate+' · up to '+(12+2*Math.min(6,(save.stage/1000|0)))+'h offline'}</small><Meter value={view.cycle} label="Current gathering cycle"/></button>
  <p className="sw-drawer-footer">The wildlands await.</p>
 </>;
}
