import React,{useState} from 'react';
import {lineageRecord} from './breeding.js';
import {speciesForDino} from './game.js';
import './hatcheryFamilyTree.css';

const nameOf=dino=>dino.name||speciesForDino(dino)?.name||'Unknown';
const generationOf=dino=>dino.generation||0;

export default function HatcheryFamilyTree({save,selectedId,onSelect,onClose}){
 const [query,setQuery]=useState('');
 const [generation,setGeneration]=useState('');
 const roster=save.dinos.filter(dino=>dino.owned);
 const generations=[...new Set(roster.map(generationOf))].sort((a,b)=>a-b);
 const search=query.trim().toLowerCase();
 const matches=roster.filter(dino=>(generation===''||String(generationOf(dino))===generation)
  &&[nameOf(dino),speciesForDino(dino)?.species].some(value=>value?.toLowerCase().includes(search)));
 const record=selectedId?lineageRecord(save,selectedId):null;
 const options=record&&!matches.some(dino=>dino.id===selectedId)?[record.dino,...matches]:matches;
 const branch=(label,members)=><section className="family-tree-branch" aria-label={label}>
  <h4>{label}</h4>{members.length?<ul>{members.map(dino=><li key={dino.id}>
   <button type="button" onClick={()=>onSelect(dino.id)}>{nameOf(dino)} · {generationOf(dino)?'Gen '+generationOf(dino):'Founder'}</button>
  </li>)}</ul>:<p>None recorded</p>}
 </section>;
 return <section aria-label="Family tree browser">
  <div className="family-tree-filters">
   <label>Search family records<input value={query} onChange={event=>setQuery(event.target.value)} placeholder="Companion or species"/></label>
   <label>Generation<select value={generation} onChange={event=>setGeneration(event.target.value)}>
    <option value="">All generations</option>{generations.map(value=><option key={value} value={value}>{value||'Founders'}</option>)}
   </select></label>
   <label>Family record<select aria-label="Choose family record" value={selectedId||''} onChange={event=>onSelect(event.target.value||null)}>
    <option value="">Choose an owned companion…</option>{options.map(dino=><option value={dino.id} key={dino.id}>{nameOf(dino)} · {dino.id}</option>)}
   </select></label>
  </div>
  {!matches.length&&<p>No family records match these filters.</p>}
  {record?<section id="hatchery-lineage-record" aria-label="Family record" onKeyDown={event=>{
   if(event.key==='Escape'){event.preventDefault();event.stopPropagation();onClose();}
  }} tabIndex={-1} className="lineage-panel journal-focus-target">
   <div className="lineage-heading"><div><span>FAMILY TREE</span><h3>{nameOf(record.dino)} · Generation {record.generation||'Founder'}</h3></div>
    <button type="button" onClick={onClose}>Close</button></div>
   <div className="family-tree">
    {branch('Grandparents',record.grandparents)}
    {branch('Parents',record.parents)}
    <div className="family-tree-focus">{nameOf(record.dino)}</div>
    {branch('Offspring',record.children)}
   </div>
   {branch('Siblings',record.siblings)}
   <p><strong>Close relatives · breeding blocked</strong><br/>{record.closeRelatives.map(nameOf).join(' · ')||'None recorded'}</p>
  </section>:<p>Choose a companion to inspect their saved family relationships.</p>}
 </section>;
}
