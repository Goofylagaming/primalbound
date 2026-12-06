import {species,art} from "../src/game.js";
import {readFileSync} from 'node:fs';
import {applySpeciesPortraits} from "../src/speciesPortraits.js";
import {creatureArtworkSources} from "../src/creatureArtwork.js";
import {auditPortraitAssets,PORTRAIT_MANIFEST_URL,PORTRAIT_MODULE_URL,renderPortraitModule} from './lib/portrait-catalog.mjs';
// Read-only audit. Does not load, write or sync any player save.
const catalogue={...art,creature:{...art.creature}};
applySpeciesPortraits(catalogue);
const invalidMappings=species.filter(creature=>{
 const sources=creatureArtworkSources(creature.id,catalogue);
 return sources?.length!==1||sources[0]!==catalogue.creature[creature.id]||!/^\.\/art\/[a-zA-Z0-9/_-]+\.(?:png|webp)(?:\?v=[a-f0-9]{64})?$/.test(sources[0]);
}).map(({id,species,group})=>({id,species,group}));
const report=auditPortraitAssets(),byGroup=Object.fromEntries([...new Set(species.map(row=>row.group))].map(group=>[group,{
 total:species.filter(row=>row.group===group).length,
 validFiles:report.manifest.portraits.filter(row=>row.group===group).length
}]));
if(report.ok){
 try{
  if(readFileSync(PORTRAIT_MANIFEST_URL,'utf8')!==JSON.stringify(report.manifest,null,2)+'\n')report.errors.push('Public portrait receipts are stale.');
  if(readFileSync(PORTRAIT_MODULE_URL,'utf8')!==renderPortraitModule(report.manifest))report.errors.push('Runtime artwork revision is stale.');
 }catch(error){report.errors.push(error.message);}
}
const ok=!report.errors.length&&!invalidMappings.length;
console.log(JSON.stringify({ok,totalSpecies:species.length,
 individualRasterFiles:report.manifest.portraits.length,retained:report.manifest.retainedCount,
 completed:report.manifest.completedCount,missingCount:report.missing.length,invalidMappings,
 byGroup,missing:report.missing,errors:report.errors},null,2));
if(!ok)process.exitCode=1;
