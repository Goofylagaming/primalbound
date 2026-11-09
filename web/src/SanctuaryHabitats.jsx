import React,{useRef,useState} from 'react';
import {HABITATS,HABITAT_DECORATIONS,HABITAT_DECORATION_RESIDENTS,habitatReserves} from './sanctuaryHabitats.js';
import {speciesForDino} from './game.js';
import {companionFavourites} from './companionShortlist.js';
import {isPrimeActive} from './growth.js';
import './sanctuaryHabitats.css';
import {habitatFamilies} from './habitatFamilies.js';

export default function SanctuaryHabitats({save,blocked,onAssign,onFamily}){
 const [habitat,setHabitat]=useState('');
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false),lock=useRef(false);
 const favourites=companionFavourites(save);
 const assignments=save.sanctuaryHabitats??{};
 const reserves=habitatReserves(save).sort((a,b)=>Number(favourites.has(b.id))-Number(favourites.has(a.id)));
 const residents=reserves.filter(dino=>(assignments[dino.id]??'')===habitat);
 const decorated=save.habitatDecorations?.includes(habitat);
 return <section className="panel" aria-labelledby="habitats-title">
  <h2 id="habitats-title">Sanctuary Habitats</h2>
  <p>Place reserve companions in habitats. Assignments stay saved when companions deploy, travel or retire. They return to the habitat when available again.</p>
  <nav className="sw-workspaces" aria-label="Habitat groups">{['',...HABITATS].map(group=>
   <button type="button" key={group} aria-pressed={habitat===group} onClick={()=>setHabitat(group)}>
    {group||'Unassigned'} · {reserves.filter(dino=>(assignments[dino.id]??'')===group).length}
   </button>)}</nav>
  <p role="status">{message}</p>
  {habitat&&<div className="habitat-decoration" data-habitat={habitat} data-unlocked={Boolean(decorated)}>
   <strong>{decorated?'✦ ':''}{HABITAT_DECORATIONS[habitat]}</strong>
   <p>{decorated?'Decoration unlocked':`${residents.length}/${HABITAT_DECORATION_RESIDENTS} reserve residents to unlock this decoration`}</p>
  </div>}
  {!residents.length&&<p>No available companions in this group.</p>}
  {habitatFamilies(residents).map(family=><section key={family[0].id} className="habitat-family" aria-label={family.length>1?'Family group':'Individual resident'}>
   {family.length>1&&<h3>Family group · {family.length} residents</h3>}
   <ul>{family.map(dino=>{
   const species=speciesForDino(dino),name=dino.name||species.name;
   return <li key={dino.id}>
    <strong>{favourites.has(dino.id)?'★ ':''}{name}</strong> · {species.species}
    {isPrimeActive(dino)&&' · Prime'}{species.group==='Hybrids'&&' · Hybrid'}{dino.generation>0&&' · Gen '+dino.generation}
    <label> Habitat for {name}<select value={habitat} disabled={blocked||busy} onChange={async event=>{
     if(lock.current)return;const target=event.target.value;lock.current=true;setBusy(true);
     try{const result=await onAssign(dino.id,target);setMessage(result.ok?'Habitat updated for '+name+'.':result.reason);}
     catch{setMessage('Unable to update the habitat. Please try again.');}finally{lock.current=false;setBusy(false);}
    }}>{['',...HABITATS].map(group=><option key={group} value={group}>{group||'Unassigned'}</option>)}</select></label>
    {dino.generation>0&&<button type="button" onClick={()=>onFamily(dino.id)}>View family</button>}
   </li>;
   })}</ul>
  </section>)}
 </section>;
}
