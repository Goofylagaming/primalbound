import {breedingPlan,speciesIdOf} from './breeding.js';
import {rankBreedingPartners} from './progressionPlanning.js';
/** Advice only. Every displayed forecast comes from the same plan used to breed eggs. */
export function breedingPartnerAdvice(save,parentId,target,catalog,now){
  const byId=new Map((Array.isArray(save?.dinos)?save.dinos:[]).filter(d=>d?.owned===true&&typeof d.id==='string').map(d=>[d.id,d]));
  const parent=byId.get(parentId);
  if(!parent)return {rows:[],matching:0,reason:'Choose an owned parent.'};
  const definition=catalog.find(s=>s.id===speciesIdOf(parent));
  if(!definition)return {rows:[],matching:0,reason:'This parent has no supported species record.'};
  const forecasts=[...byId.values()].filter(d=>d.id!==parentId&&catalog.find(s=>s.id===speciesIdOf(d))?.diet===definition.diet)
    .map(d=>({id:d.id,name:d.name||catalog.find(s=>s.id===speciesIdOf(d))?.name||d.id,
      species:catalog.find(s=>s.id===speciesIdOf(d))?.species||d.id,
      plan:breedingPlan(save,parentId,d.id,catalog,now)}));
  const all=rankBreedingPartners(forecasts,target,20);
  return {rows:all.slice(0,6),matching:forecasts.filter(row=>rankBreedingPartners([row],target).length).length,
    reason:all.length?'':'No recorded partner can produce this target with this parent. Try another parent, species or gene target.'};
}
