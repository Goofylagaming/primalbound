import React,{useEffect,useRef,useState} from 'react';
import {TreePine,Waves,Leaf,Sun,Mountain,Tent,Search,ChevronLeft,ChevronRight,Sparkles} from 'lucide-react';
import {HABITATS,HABITAT_DECORATIONS,HABITAT_DECORATION_RESIDENTS,habitatReserves} from './sanctuaryHabitats.js';
import {speciesForDino} from './game.js';
import {companionFavourites} from './companionShortlist.js';
import {isPrimeActive} from './growth.js';
import CreaturePortrait from './CreaturePortrait.jsx';
import {habitatFamilies} from './habitatFamilies.js';
import {workspacePage} from './workspacePage.js';
import './sanctuaryHabitats.css';
import './stoneWildHabitats.css';

const habitatIcons={'':Tent,Forest:TreePine,Wetlands:Waves,Plains:Leaf,Desert:Sun,Alpine:Mountain};
const habitatNotes={
 '':'Choose a home for each available reserve companion.',
 Forest:'A sheltered clearing beneath the canopy.',
 Wetlands:'Quiet pools and reed-lined resting places.',
 Plains:'Open grassland beneath a wide sky.',
 Desert:'Warm stone and shade beside the dunes.',
 Alpine:'A high refuge among frost and pine.',
};

export default function SanctuaryHabitats({save,blocked,onAssign,onFamily}){
 const [habitat,setHabitat]=useState(''),[query,setQuery]=useState(''),[page,setPage]=useState(1);
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false),lock=useRef(false),residentList=useRef(null),restoreFocus=useRef(false);
 const favourites=companionFavourites(save),assignments=save.sanctuaryHabitats??{};
 const reserves=habitatReserves(save).sort((a,b)=>Number(favourites.has(b.id))-Number(favourites.has(a.id)));
 const residents=reserves.filter(dino=>(assignments[dino.id]??'')===habitat);
 const decorated=save.habitatDecorations?.includes(habitat),decorations=HABITATS.filter(group=>save.habitatDecorations?.includes(group)).length;
 const families=habitatFamilies(residents),needle=query.trim().toLowerCase();
 const matches=dino=>[dino.name,speciesForDino(dino)?.name,speciesForDino(dino)?.species,dino.id].some(value=>String(value||'').toLowerCase().includes(needle));
 const listed=workspacePage(families.flatMap(family=>family.filter(matches)),{page});
 const visible=new Set(listed.items.map(dino=>dino.id));
 const Icon=habitatIcons[habitat];
 useEffect(()=>{if(restoreFocus.current&&!busy){restoreFocus.current=false;residentList.current?.focus({preventScroll:true});}},[busy]);
 function chooseHabitat(group){setHabitat(group);setPage(1);setQuery('');}
 function turnPage(next){setPage(next);residentList.current?.scrollIntoView({block:'start'});residentList.current?.focus({preventScroll:true});}
 async function assign(dino,target){
  if(lock.current)return;
  lock.current=true;setBusy(true);
  try{
   const result=await onAssign(dino.id,target);
   setMessage(result.ok?'Habitat updated for '+(dino.name||speciesForDino(dino)?.name||dino.id)+'.':result.reason);
   if(result.ok)restoreFocus.current=true;
  }catch{setMessage('Unable to update the habitat. Please try again.');}
  finally{lock.current=false;setBusy(false);}
 }
 return <section className="panel sw-habitats" aria-labelledby="habitats-title">
  <header className="sw-habitat-heading"><div><span className="op-kicker">THE LIVING SANCTUARY</span><h2 id="habitats-title">Sanctuary Habitats</h2><p>Give your reserves a place to call home. Browse each habitat, bring families together and watch its decoration become part of your Sanctuary.</p></div><div className="sw-habitat-totals" aria-label="Habitat summary"><div><strong>{reserves.length}</strong><span>Available reserves</span></div><div><strong>{decorations}/{HABITATS.length}</strong><span>Decorations unlocked</span></div></div></header>
  <p className="sw-habitat-note">Assignments stay saved when companions deploy, travel or retire. They return to the habitat when available again.</p>
  <nav className="sw-habitat-groups" aria-label="Habitat groups">{['',...HABITATS].map(group=>{
   const GroupIcon=habitatIcons[group],count=reserves.filter(dino=>(assignments[dino.id]??'')===group).length;
   return <button type="button" key={group} data-habitat={group||'Unassigned'} aria-label={(group||'Unassigned')+' · '+count} aria-pressed={habitat===group} onClick={()=>chooseHabitat(group)}><GroupIcon size={23} aria-hidden="true"/><span><strong>{group||'Unassigned'}</strong><small>{count} available {count===1?'resident':'residents'}</small></span><b>{group&&save.habitatDecorations?.includes(group)?'✦':count}</b></button>;
  })}</nav>
  <div className="sw-habitat-location" data-habitat={habitat||'Unassigned'}><div className="sw-habitat-landmark" aria-hidden="true"><Icon size={56}/></div><div><span className="op-kicker">{habitat?'HABITAT FIELD NOTES':'RESERVE ROLL CALL'}</span><h3>{habitat||'Around the campfire'}</h3><p>{habitatNotes[habitat]}</p></div>
   {habitat&&<div className="habitat-decoration" data-habitat={habitat} data-unlocked={Boolean(decorated)}><strong><Sparkles size={16} aria-hidden="true"/>{HABITAT_DECORATIONS[habitat]}</strong><p>{decorated?'Decoration unlocked':residents.length+'/'+HABITAT_DECORATION_RESIDENTS+' reserve residents to unlock this decoration'}</p><progress aria-label={habitat+' decoration progress'} max={HABITAT_DECORATION_RESIDENTS} value={decorated?HABITAT_DECORATION_RESIDENTS:Math.min(residents.length,HABITAT_DECORATION_RESIDENTS)}/><small>{decorated?'This decoration stays unlocked when residents leave.':'Assign three available reserves to unlock permanently.'}</small></div>}
  </div>
  <div className="sw-habitat-controls"><label><span>Find a resident</span><div><Search size={16} aria-hidden="true"/><input aria-label="Search habitat residents" placeholder="Companion or species name" value={query} onChange={event=>{setQuery(event.target.value);setPage(1);}}/></div></label><p>{listed.from}–{listed.to} of {listed.total} matching residents<span>24 per page · Favourites first within family groups</span></p></div>
  {blocked&&<p className="sw-habitat-notice">Close the battle before changing habitats.</p>}
  <p className="sw-habitat-feedback" role="status" aria-live="polite">{message}</p>
  <div className="sw-habitat-residents" ref={residentList} tabIndex={-1} aria-label="Habitat residents" aria-busy={busy}>
   {!listed.total&&<div className="sw-habitat-empty"><Icon size={30} aria-hidden="true"/><h3>{residents.length?'No residents match this search.':'No available companions in this group.'}</h3><p>{residents.length?'Try a companion name or species.':'Choose another group to move a reserve companion here. Dinosaurs in your pack and retired ones keep their home.'}</p>{query&&<button type="button" onClick={()=>{setQuery('');setPage(1);}}>Clear resident search</button>}</div>}
   {families.map(family=>{
    const shown=family.filter(dino=>visible.has(dino.id));if(!shown.length)return null;
    return <section key={family[0].id} className="habitat-family" aria-label={family.length>1?'Family group':'Individual resident'}>
     {family.length>1&&<h3>Family group · {family.length} residents{shown.length<family.length&&<small>{shown.length} shown on this page</small>}</h3>}
     <ul>{shown.map(dino=>{
      const species=speciesForDino(dino),name=dino.name||species?.name||dino.id;
      return <li key={dino.id} className="sw-habitat-resident" data-habitat-resident-id={dino.id}>
       <div className="sw-habitat-portrait"><CreaturePortrait id={dino.speciesId||dino.id} name={species?.species||name} prime={isPrimeActive(dino)}/><span>RESERVE RESIDENT</span></div>
       <div className="sw-habitat-resident-copy"><h4>{favourites.has(dino.id)?'★ ':''}{name}</h4><p>{species?.species}{isPrimeActive(dino)&&' · Prime'}{species?.group==='Hybrids'&&' · Hybrid'}{dino.generation>0&&' · Gen '+dino.generation}</p><small className="sw-habitat-individual" id={"habitat-individual-"+dino.id}>Individual · {dino.id}</small><label>Habitat for {name}<select aria-describedby={"habitat-individual-"+dino.id} value={habitat} disabled={blocked||busy} onChange={event=>assign(dino,event.target.value)}>{['',...HABITATS].map(group=><option key={group} value={group}>{group||'Unassigned'}</option>)}</select></label>{dino.generation>0&&<button type="button" aria-describedby={"habitat-individual-"+dino.id} onClick={()=>onFamily(dino.id)}>View family</button>}</div>
      </li>;
     })}</ul>
    </section>;
   })}
  </div>
  <nav className="sw-habitat-pages" aria-label="Habitat resident pages"><button type="button" disabled={listed.page<=1} onClick={()=>turnPage(listed.page-1)}><ChevronLeft size={16} aria-hidden="true"/>Previous residents</button><span>Page {listed.page} / {listed.pages}</span><button type="button" disabled={listed.page>=listed.pages} onClick={()=>turnPage(listed.page+1)}>Next residents<ChevronRight size={16} aria-hidden="true"/></button></nav>
 </section>;
}
