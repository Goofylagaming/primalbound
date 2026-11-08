import React,{useState} from 'react';
import {expeditionMapRegions,expeditionLandmarks} from './expeditionWorldMap.js';
import {regionalOutlook} from './regionalConditions.js';
import {regionalStanding,REGIONAL_PROJECTS} from './regionalResearch.js';
import {ANCIENT_HUNTS} from './ancientHuntCatalog.js';
import {fossilRecoverySpecies,reviewFossilRecovery} from './fossilRecovery.js';
import './expeditionWorldMap.css';

export default function ExpeditionWorldMap({save,tierIndex,biome,onRoute,onActivity}){
 const [selected,setSelected]=useState(biome);
 const regions=expeditionMapRegions(save,tierIndex);
 const region=regions[selected];
 if(!region)return null;
 const outlook=region.unlocked?regionalOutlook(save,region.biome.id):null;
 const standing=region.unlocked?regionalStanding(save,region.biome.id):null;
 const hunts=ANCIENT_HUNTS.filter(hunt=>hunt.biomeId===region.biome.id);
 const fossilSites=region.knownSpecies.filter(id=>reviewFossilRecovery(save,id,region.biome.id).ok);
 const landmarks=expeditionLandmarks(region,hunts,fossilSites);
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
    <section aria-label="Landmark discoveries"><h4>Landmark discoveries · {landmarks.filter(site=>site.discovered).length}/{landmarks.length}</h4>
     <ul>{landmarks.map(site=><li key={site.id}>{site.discovered
      ?<button type="button" onClick={()=>onActivity(region.biome.id,site.view,site.target)}>{site.name}{site.target?.speciesId?' · '+fossilRecoverySpecies(site.target.speciesId).name:''}</button>
      :<><strong>Undiscovered · {site.at} regional clears</strong><p>{site.clue}</p></>}</li>)}</ul>
    </section>
    {hunts.length>0&&<section aria-label="Local Ancient Hunts"><h4>Local Ancient Hunts</h4>
     {hunts.map(hunt=><button type="button" key={hunt.id} onClick={()=>onActivity(region.biome.id,'ancients',{huntId:hunt.id})}>{hunt.name}</button>)}
    </section>}
    {fossilSites.length>0&&<section aria-label="Local fossil targets"><h4>Local fossil targets</h4>
     {fossilSites.map(id=><button type="button" key={id} onClick={()=>onActivity(region.biome.id,'archive',{speciesId:id})}>{fossilRecoverySpecies(id).name}</button>)}
    </section>}
   </>:<p>Reach stage {region.first.toLocaleString('en-AU')} to unlock this region in the selected tier.</p>}
  </section>
 </section>;
}
