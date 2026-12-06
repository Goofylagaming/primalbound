import {biomes,encounters} from './game.js';
import {operationReview} from './expeditionOperations.js';

/** Prepared itineraries use the existing seeded route generator and dispatch checks. */
export const EXPEDITION_ROUTE_CHOICES=Object.freeze([
 Object.freeze({id:'adapted-trail',name:'Adapted Trail',typeId:'explore',modifierId:'biome-adaptation',description:'Three encounters shaped by the region’s hazard, chosen crew and supply counter.'}),
 Object.freeze({id:'survey-trail',name:'Survey Trail',typeId:'survey',modifierId:'none',description:'Three encounters under clear conditions.'}),
 Object.freeze({id:'recovery-trail',name:'Recovery Trail',typeId:'recover',modifierId:'none',description:'Three recovery encounters with the existing improved rare-fossil chance.'}),
 Object.freeze({id:'deep-hunt',name:'Deep Hunt',typeId:'deep-route',modifierId:'predator-density',description:'Five encounters with Predator Density; requires Logistics I.'})
]);
function reviewChoice(save,choice,setup,now){
 return operationReview(save,{typeId:choice.typeId,modifierId:choice.modifierId,
  biomeId:setup?.biomeId,crew:setup?.crew,supply:setup?.supply||'none'},{biomes,encounters,now});
}
export function compareExpeditionRoutes(save,setup,now){
 return EXPEDITION_ROUTE_CHOICES.map(choice=>{
  const planned=reviewChoice(save,choice,setup,now);
  if(!planned.ok)return {...choice,ok:false,reason:planned.reason};
  const r=planned.review;
  return {...choice,ok:true,review:planned,costs:{...r.costs},rareChance:r.rareChance,biomeAdaptation:r.modifier.biomeAdaptation||null,
   nodes:r.nodes.map((n,i)=>({index:i+1,name:n.encounter.name,enemy:n.encounter.enemy,
    stage:n.encounter.global,power:n.encounter.power,guardian:!!(n.encounter.boss||n.encounter.finalGuardian),bones:n.bones})),
   potentialBones:r.nodes.reduce((sum,n)=>sum+n.bones,0),potentialFossils:r.nodes.length};
 });
}
/** Configuration only. No save, supply reservation, reward or dispatch is returned. */
export function prepareExpeditionRoute(save,id,setup,now,{battleActive=false}={}){
 if(battleActive)return {ok:false,reason:'Close the current battle before preparing a route.'};
 if(save.operations?.active)return {ok:false,reason:'Finish or extract your current operation first.'};
 const choice=EXPEDITION_ROUTE_CHOICES.find(row=>row.id===id);
 if(!choice)return {ok:false,reason:'Choose one of the displayed route itineraries.'};
 const checked=reviewChoice(save,choice,setup,now);
 if(!checked.ok)return checked;
 return {ok:true,name:choice.name,config:{typeId:choice.typeId,modifierId:choice.modifierId,fossilSpeciesId:null}};
}
