import React,{useState} from 'react';
import {HABITATS,habitatReserves} from './sanctuaryHabitats.js';
import {speciesForDino} from './game.js';
import {companionFavourites} from './companionShortlist.js';
import {isPrimeActive} from './growth.js';

export default function SanctuaryHabitats({save,blocked,onAssign,onFamily}){
 const [habitat,setHabitat]=useState('');
 const [message,setMessage]=useState('');
 const favourites=companionFavourites(save);
 const assignments=save.sanctuaryHabitats??{};
 const reserves=habitatReserves(save).sort((a,b)=>Number(favourites.has(b.id))-Number(favourites.has(a.id)));
 const residents=reserves.filter(dino=>(assignments[dino.id]??'')===habitat);
 return <section className="panel" aria-labelledby="habitats-title">
  <h2 id="habitats-title">Sanctuary Habitats</h2>
  <p>Place reserve companions in habitats. Assignments stay saved when companions deploy, travel or retire. They return to the habitat when available again.</p>
  <nav className="sw-workspaces" aria-label="Habitat groups">{['',...HABITATS].map(group=>
   <button type="button" key={group} aria-pressed={habitat===group} onClick={()=>setHabitat(group)}>
    {group||'Unassigned'} · {reserves.filter(dino=>(assignments[dino.id]??'')===group).length}
   </button>)}</nav>
  <p role="status">{message}</p>
  {!residents.length&&<p>No available companions in this group.</p>}
  <ul>{residents.map(dino=>{
   const species=speciesForDino(dino),name=dino.name||species.name;
   return <li key={dino.id}>
    <strong>{favourites.has(dino.id)?'★ ':''}{name}</strong> · {species.species}
    {isPrimeActive(dino)&&' · Prime'}{species.group==='Hybrids'&&' · Hybrid'}{dino.generation>0&&' · Gen '+dino.generation}
    <label> Habitat for {name}<select value={habitat} disabled={blocked} onChange={event=>{
     const result=onAssign(dino.id,event.target.value);
     setMessage(result.ok?'Habitat updated for '+name+'.':result.reason);
    }}>{['',...HABITATS].map(group=><option key={group} value={group}>{group||'Unassigned'}</option>)}</select></label>
    {dino.generation>0&&<button type="button" onClick={()=>onFamily(dino.id)}>View family</button>}
   </li>;
  })}</ul>
 </section>;
}
