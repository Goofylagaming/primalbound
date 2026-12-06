import {validCompanionName} from './companionName.js';
export const BREEDING_PAIR_LIMIT=3;
export const validPairParentId=x=>typeof x==='string'&&x.length>0&&x.length<=100&&!/[\u0000-\u001f\u007f]/.test(x);
export function breedingPairs(raw){
 if(raw===undefined)return [null,null,null];
 const names=new Set();if(!Array.isArray(raw)||raw.length!==3)throw Error('Invalid saved breeding pairs. The original save was kept.');
 for(const p of raw)if(p!==null){if(!Array.isArray(p)||p.length!==3||!validCompanionName(p[0])||p[0].trim()!==p[0]||!validPairParentId(p[1])||!validPairParentId(p[2])||p[1]===p[2]||names.has(p[0].toLocaleLowerCase('en-AU')))throw Error('Invalid saved breeding pairs. The original save was kept.');names.add(p[0].toLocaleLowerCase('en-AU'));}
 return raw.map(p=>p&&[...p]);
}
export function validateBreedingPairs(save){if(save?.hatchery?.pairs!==undefined){if((save.version??0)<29)throw Error('Unsupported saved breeding pairs. The original save was kept.');breedingPairs(save.hatchery.pairs);}}
