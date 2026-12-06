import {normalizeEquipmentBuilds} from './equipmentBuildState.js';
/** Preset item identities must be removed from the preset before consumption. */
export function savedGearReferences(save,uid){
 return normalizeEquipmentBuilds(save?.equipmentBuilds).builds
  .filter(build=>build.gear.some(row=>Object.values(row).includes(uid)))
  .map(build=>({slot:build.slot,name:build.name}));
}
export function savedGearIds(save){
 return new Set(normalizeEquipmentBuilds(save?.equipmentBuilds).builds.flatMap(build=>build.gear.flatMap(Object.values)));
}
export function gearOwners(save,uid){
 return Object.entries(save?.inventory?.equipped||{}).flatMap(([owner,row])=>
  Object.entries(row||{}).filter(([,id])=>id===uid).map(([slot])=>({owner,slot})));
}
