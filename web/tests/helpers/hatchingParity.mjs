import {newSave,species} from '../../src/game.js';
export const HATCH_PARITY_NOW=1793175000000;
export function hatchingParitySummary(hatch){
 const cases=[];for(const speciesId of ['rex','raptor'])for(const genes of [['apex','apex'],['apex','shell'],['shell','adapt'],['adapt','adapt']])for(const generation of [1,20])for(const inheritedMutation of [null,'predator-instinct','iron-hide']){
  const s=newSave(HATCH_PARITY_NOW);s.bones=9876;s.idle.herbs=17;s.hatchery.favorites=['rex'];s.hatchery.pairs=[['Founders','rex','raptor'],null,null];s.hatchery.cooldowns={rex:HATCH_PARITY_NOW+3600000};s.hatchery.totalHatched=3;
  s.hatchery.eggs=[{id:'egg-frozen-parity',parentA:'rex',parentB:'raptor',speciesId,startedAt:HATCH_PARITY_NOW-3600000,readyAt:HATCH_PARITY_NOW,genes,inheritedMutation,generation}];
  const original=JSON.stringify(s),result=hatch(s,'egg-frozen-parity',species,HATCH_PARITY_NOW);if(!result.ok)throw Error(result.reason);if(JSON.stringify(s)!==original)throw Error('Original save mutated.');
  const {dinos:oldDinos,hatchery:oldHatchery,...oldRest}=s,{dinos,hatchery,...rest}=result.save,{eggs:oldEggs,totalHatched:oldTotal,...oldHeld}=oldHatchery,{eggs,totalHatched,...held}=hatchery;
  if(JSON.stringify(oldRest)!==JSON.stringify(rest)||JSON.stringify(oldHeld)!==JSON.stringify(held)||JSON.stringify(dinos.slice(0,-1))!==JSON.stringify(oldDinos)||dinos.length!==oldDinos.length+1||eggs.length!==0||totalHatched!==oldTotal+1)throw Error('Unrelated progress or hatching counters changed.');
  cases.push({speciesId,genes,generation,inheritedMutation,child:{...result.child,id:'bred-canonical'},bonus:result.bonus,totalHatched,remainingEggs:eggs.length,unrelatedSavePreserved:true});
 }return cases;
}
