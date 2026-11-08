import React,{useState} from 'react';
import {expeditionMapRegions} from './expeditionWorldMap.js';
import {regionalOutlook} from './regionalConditions.js';
import {regionalStanding,REGIONAL_PROJECTS} from './regionalResearch.js';
import './expeditionWorldMap.css';

export default function ExpeditionWorldMap({save,tierIndex,biome,onRoute,onActivity}){
 const [selected,setSelected]=useState(biome);
 const regions=expeditionMapRegions(save,tierIndex);
 const region=regions[selected];
 if(!region)return null;
 const outlook=region.unlocked?regionalOutlook(save,region.biome.id):null;
 const standing=region.unlocked?regionalStanding(save,region.biome.id):null;
 return <section className="panel expedition-map" aria-labelledby="expedition-map-title">
  <h2 id="expedition-map-title">Expedition World Map</h2>
  <p>Select a region to see its campaign progress and field activities.</p>
  <ol className="expedition-map-trail">{regions.map(node=><li key={node.biome.id}>
   <button type="button" aria-pressed={selected===node.index} onClick={()=>setSelected(node.index)}>
    <span aria-hidden="true">{node.biome.icon}</span> <strong>{node.biome.name}</strong>
    <small>{node.frontier?'Current frontier':node.unlocked?node.percent+'% cleared':'Locked'}</small>
   </button>
  </li>)}</ol>
  <section className="expedition-map-region" aria-label="Selected region">
   <h3>{region.biome.name}</h3>
   <p>Stages {region.first.toLocaleString('en-AU')}–{region.last.toLocaleString('en-AU')} · {region.cleared}/50 cleared</p>
   {region.unlocked?<><p>{region.undiscovered} undiscovered encounter species{outlook?' · Outlook: '+outlook.name:''}</p>
    <p>{standing.rank.name} · {REGIONAL_PROJECTS.filter(project=>standing.record.projects&project.bit).length}/{REGIONAL_PROJECTS.length} regional projects complete</p>
    <div className="expedition-map-actions">
     <button type="button" onClick={()=>onRoute(region.index)}>Open campaign route</button>
     {[['operations','Field Operations'],['archive','Fossil Archive'],['outlooks','Regional Outlook'],['ancients','Ancient Hunts'],['research','Outpost Research']].map(([view,label])=>
      <button type="button" key={view} onClick={()=>onActivity(region.biome.id,view)}>{label}</button>)}
    </div>
   </>:<p>Reach stage {region.first.toLocaleString('en-AU')} to unlock this region in the selected tier.</p>}
  </section>
 </section>;
}
