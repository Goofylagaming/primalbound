import {gearDefinition} from './equipmentCatalog.js';
import {money} from './game.js';

export default function CampaignRunSummary({summary}){
 const totals=summary.totals||{bones:0,essence:0,shards:0,dna:0,loot:[]};
 const rows=[['Bones',money(totals.bones)],['Prime Essence',money(totals.essence)]];
 if(totals.shards)rows.push(['Shards',money(totals.shards)]);
 if(totals.dna)rows.push(['DNA fragments',money(totals.dna)]);
 for(const item of totals.loot||[]){
  const name=gearDefinition(item.baseId)?.name||'Recovered gear';
  rows.push([name,'×'+item.count]);
 }
 return <div className="pb-run-summary" aria-label="Trail run summary">
  <h4>{summary.biome} · {summary.trail} · {summary.levels}</h4>
  <p className="pb-run-line">Stages {summary.runStages}</p>
  <p className="pb-run-line">{summary.headline}</p>
  {summary.campaignComplete&&<p className="pb-run-line">The expedition campaign is complete.</p>}
  {summary.reason&&<p className="pb-run-line">{summary.reason}</p>}
  <ul className="pb-run-totals">{rows.map(([label,value],index)=><li key={label+' '+index}><b>{label}</b> {value}</li>)}</ul>
 </div>;
}
