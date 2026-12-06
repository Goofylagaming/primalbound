import {encounters,EXPEDITION_TIERS,speciesForDino} from './game.js';
import {expeditionMapRegions,expeditionLandmarks} from './expeditionWorldMap.js';
import {ANCIENT_HUNTS} from './ancientHuntCatalog.js';
import {reviewFossilRecovery} from './fossilRecovery.js';
import {normalizeChronicle} from './companionChronicle.js';

export function expeditionChronicle(save){
 let discovered=0,latest=null;
 for(const [tierIndex] of EXPEDITION_TIERS.entries()){
  for(const region of expeditionMapRegions(save,tierIndex)){
   if(!region.unlocked)continue;
   const hunts=ANCIENT_HUNTS.filter(hunt=>hunt.biomeId===region.biome.id);
   const fossils=region.knownSpecies.filter(id=>reviewFossilRecovery(save,id,region.biome.id).ok);
   for(const landmark of expeditionLandmarks(region,hunts,fossils)){
    if(!landmark.discovered)continue;
    discovered++;
    const stage=region.first+landmark.at-1;
    if(!latest||stage>latest.stage)latest={name:landmark.name,tier:tierIndex+1,stage};
   }
  }
 }
 const guardians=encounters.filter(encounter=>encounter.boss&&encounter.global<save.stage);
 const records=normalizeChronicle(save.companionChronicle,save.dinos).records;
 const standout=save.dinos.filter(dino=>dino.owned&&records[dino.id]?.guardians>0)
  .sort((a,b)=>records[b.id].guardians-records[a.id].guardians)[0];
 const lastGuardian=guardians.at(-1);
 return [
  {id:'landmarks',label:'Landmarks',text:discovered+' discovered'+(latest?' · '+latest.name+' (Tier '+latest.tier+')':'')},
  {id:'guardians',label:'Campaign Guardians',text:guardians.length+' cleared'+(lastGuardian?' · '+lastGuardian.enemy+' (Stage '+lastGuardian.global+')':'')},
  {id:'rift',label:'Ancient Rift',text:'Best settled depth '+(save.ancientRift?.bestDepth??save.ancientRift?.weekly?.depth??0)},
  ...(standout?[{id:'companion',label:'Standout companion',text:(standout.name||speciesForDino(standout)?.name||'Companion')+' · '+records[standout.id].guardians+' Guardian battles'}]:[]),
 ];
}

export function expeditionCard(records,selected){
 const lines=records.filter(record=>selected.includes(record.id)).map(record=>record.label+': '+record.text);
 return lines.length?['Primalbound Web · Expedition Chronicle',...lines].join('\n'):'';
}
