import {breedingPairs,validPairParentId} from './breedingPairState.js';
import {validCompanionName} from './companionName.js';
import {speciesForDino} from './game.js';
export const pairToken=(slot,pair)=>JSON.stringify([slot,pair]);
export function pairParentName(save,id){const d=save.dinos.find(d=>d.id===id),name=d?.name||speciesForDino(d)?.name||'Unavailable companion';const repeated=save.dinos.filter(x=>x.owned&&(x.name||speciesForDino(x)?.name)===name).length>1;return name+(repeated||!d?' · '+id:'');}
export function planBreedingPairAction(save,action){
 if((save.version??0)<29)return {ok:false,reason:'Update this save before using saved breeding pairs.'};
 const pairs=breedingPairs(save.hatchery?.pairs),slot=action?.slot;if(!Number.isInteger(slot)||slot<0||slot>=3)return {ok:false,reason:'Choose a saved pair slot.'};
 if(action.expected!==pairToken(slot,pairs[slot]))return {ok:false,reason:'This saved pair changed. Review it again.'};
 if(action.type==='select')return pairs[slot]?{ok:true,parents:pairs[slot].slice(1)}:{ok:false,reason:'This pair slot is empty.'};
 if(action.type==='remove'){if(!pairs[slot])return {ok:false,reason:'This pair slot is empty.'};pairs[slot]=null;}
 else if(action.type==='store'){
  const name=typeof action.name==='string'?action.name.trim().replace(/\s+/g,' '):'';
  if(!validCompanionName(name))return {ok:false,reason:'Use a pair name of 2–24 characters without angle brackets or control characters.'};
  if(pairs.some((p,i)=>i!==slot&&p&&p[0].toLocaleLowerCase('en-AU')===name.toLocaleLowerCase('en-AU')))return {ok:false,reason:'Another saved pair already has this name.'};
  const ids=action.parents;if(!Array.isArray(ids)||ids.length!==2||!ids.every(validPairParentId)||ids[0]===ids[1])return {ok:false,reason:'Select two different owned parents.'};
  const parents=ids.map(id=>save.dinos.find(d=>d.owned&&d.id===id));if(parents.some(d=>!d))return {ok:false,reason:'A parent is missing or no longer owned. Existing plans were kept.'};
  const diets=parents.map(d=>speciesForDino(d)?.diet);if(!diets[0]||diets[0]!==diets[1])return {ok:false,reason:'Saved breeding parents must share a diet.'};
  pairs[slot]=[name,...ids];
 }else return {ok:false,reason:'Unknown pair action.'};
 return {ok:true,save:{...save,hatchery:{...save.hatchery,pairs}}};
}
export function breedingPairAction({action,readSave,commit}){const result=planBreedingPairAction(readSave(),action);if(!result.ok)return result;return commit(save=>{const latest=planBreedingPairAction(save,action);return latest.ok&&action.type==='select'?{...latest,save}:latest;});}
