import BiomeAdaptationCard from './BiomeAdaptationCard.jsx';
import React,{useMemo,useState} from 'react';
import {compareExpeditionRoutes,prepareExpeditionRoute} from './expeditionRouteChoices.js';
import './expeditionRouteChoices.css';
const format=n=>n.toLocaleString('en-AU');
function Itineraries({save,setup,now,battleActive,selected,onPrepare}){
 const rows=useMemo(()=>compareExpeditionRoutes(save,setup,now),[save,setup.biomeId,setup.crew,setup.supply,now]);
 const [message,setMessage]=useState('');
 function prepare(id){
  const result=prepareExpeditionRoute(save,id,setup,now,{battleActive});
  if(!result.ok){setMessage(result.reason);return;}
  onPrepare(result.config);setMessage(result.name+' prepared. Review the current terms below, then choose Dispatch Crew. No supplies were spent.');
 }
 return <><p>Compare generated routes for the region, crew and kit selected above. Choosing one only prepares the existing operation form.</p>
  <p role="status">{message}</p><div className="erc-grid">{rows.map(row=><article key={row.id} aria-label={row.name+' itinerary'}><h3>{row.name}</h3><p>{row.description}</p>
   {row.biomeAdaptation&&<BiomeAdaptationCard terms={row.biomeAdaptation}/>}
   {row.ok?<><p><strong>{row.nodes.length} encounters</strong> · {row.costs.herbs} Herbs / {row.costs.stones} Stone on dispatch</p>
    <p>Complete every encounter and extract for <strong>{format(row.potentialBones)} Bones</strong> and {row.potentialFossils} fossil finds. Rare specimen chance: {Math.round(row.rareChance*1000)/10}% per find.</p>
    <details><summary>Inspect {row.name} encounters</summary><ol>{row.nodes.map(node=><li key={node.index}><strong>{node.name}</strong><span>{node.enemy}{node.guardian?' · Guardian':''}</span><small>Stage {format(node.stage)} · threat {format(node.power)} · {format(node.bones)} held Bones</small></li>)}</ol></details>
   </>:<p className="erc-locked">{row.reason}</p>}
   <button type="button" disabled={!row.ok||battleActive} aria-pressed={selected.typeId===row.typeId&&selected.modifierId===row.modifierId} onClick={()=>prepare(row.id)}>Prepare {row.name}</button>
  </article>)}</div>
  <p className="erc-note">These are live previews, not reserved rewards. Changing the crew, region, supplies or progression may change the generated route. Dispatch freezes the reviewed encounters; only cleared cargo can be extracted.</p></>;
}
export default function ExpeditionRouteChoices(props){
 const [open,setOpen]=useState(false);
 return <section className="erc-panel" aria-label="Expedition route comparison"><button type="button" aria-expanded={open} onClick={()=>setOpen(value=>!value)}>{open?'Hide generated routes':'Compare generated routes'}</button>
  {open&&<Itineraries {...props}/>}</section>;
}
