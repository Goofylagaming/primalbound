import {awardGear,makeGear} from '../web/src/equipment.js';
import {gearDefinition} from '../web/src/equipmentCatalog.js';
import {unpackGear} from '../web/src/gearSaveEncoding.js';
import {decodeSave,encodeSave} from '../web/src/saveEncoding.js';
import {inventoryCapacity} from '../web/src/facilityState.js';
import {validateCloudSave,validateCloudSaveVersionTransition} from './account-core.mjs';
import {difficultyTransitionProblem} from './difficulty-transition.mjs';
import {progressionTransitionProblem} from './progression-transition.mjs';
import {explorationTransitionProblem} from './exploration-transition.mjs';

const clone=value=>JSON.parse(JSON.stringify(value));
const packed=save=>Array.isArray(save?.inventory?.items)&&save.inventory.items.length===2&&save.inventory.items[0]==='g1';

function decoded(save){
 const copy=clone(save);
 if(copy?.saveEncoding)return decodeSave(copy);
 if(packed(copy))unpackGear(copy);
 return copy;
}
function add(current,amount){
 const base=typeof current==='number'&&Number.isFinite(current)?current:0;
 const sum=base+amount;
 if(!Number.isFinite(sum)||sum<0||sum>Number.MAX_SAFE_INTEGER)return null;
 return sum;
}
function withCurrencies(save,currencies){
 const next={...save};
 if(currencies.bones){const value=add(save.bones,currencies.bones);if(value===null)return null;next.bones=value;}
 if(currencies.essence){const value=add(save.essence,currencies.essence);if(value===null)return null;next.essence=value;}
 if(currencies.shards){const value=add(save.shards??0,currencies.shards);if(value===null)return null;next.shards=value;}
 if(currencies.herbs||currencies.stones){
  if(save.idle!==undefined&&(typeof save.idle!=='object'||Array.isArray(save.idle)))return null;
  const idle={...(save.idle||{})};
  if(currencies.herbs){const value=add(idle.herbs??0,currencies.herbs);if(value===null)return null;idle.herbs=value;}
  if(currencies.stones){const value=add(idle.stones??0,currencies.stones);if(value===null)return null;idle.stones=value;}
  next.idle=idle;
 }
 if(currencies.insight){
  if(save.researchArchive!==undefined&&(typeof save.researchArchive!=='object'||Array.isArray(save.researchArchive)))return null;
  const archive={...(save.researchArchive||{})};
  const value=add(archive.insight??0,currencies.insight);
  if(value===null)return null;
  archive.insight=value;
  next.researchArchive=archive;
 }
 if(currencies.tonics){
  if(save.workshop!==undefined&&(typeof save.workshop!=='object'||Array.isArray(save.workshop)))return null;
  const workshop={serial:0,job:null,queue:[],goal:null,...(save.workshop||{})};
  const value=add(workshop.tonics??0,currencies.tonics);
  if(value===null)return null;
  workshop.tonics=value;
  next.workshop=workshop;
 }
 return next;
}
function protectedView(save){
 return JSON.stringify({
  version:save?.version??null,
  operations:save?.operations??null,
  stamina:save?.stamina??null,
  dinos:save?.dinos??null,
  claws:save?.idle?.claws??null,
  guard:save?.idle?.guard??null
 });
}

/**
 * Add the gift to a copy of the save. Currencies and catalogue gear only.
 * A full bag refuses the gift. The save format version is left unchanged.
 */
export function applyGrantToSave(save,grant,now=Date.now()){
 let plain;
 try{plain=decoded(save);}catch{return {ok:false,message:'The cloud save could not be read. The gift stays pending.'};}
 if(!plain?.inventory||!Array.isArray(plain.inventory.items))return {ok:false,message:'The cloud save has no equipment bag. The gift stays pending.'};
 const before=protectedView(plain);
 const pieces=[];
 for(const item of grant.gear||[]){
  if(!gearDefinition(item.baseId))return {ok:false,message:'Unknown gear id. The gift stays pending.'};
  for(let i=0;i<item.count;i++){
   const made=makeGear(item.baseId,now+i);
   if(!made)return {ok:false,message:'Unknown gear id. The gift stays pending.'};
   made.level=grant.level;
   pieces.push(made);
  }
 }
 const held=plain.inventory.items.length;
 const capacity=inventoryCapacity(plain);
 if(held+pieces.length>capacity){
  const slotsNeeded=held+pieces.length-capacity;
  return {ok:false,slotsNeeded,capacity,held,message:'The equipment bag needs '+slotsNeeded+' more slot'+(slotsNeeded===1?'':'s')+'. The gift stays pending.'};
 }
 const next=withCurrencies(plain,grant.currencies||{});
 if(!next)return {ok:false,message:'Those amounts do not fit on this save. The gift stays pending.'};
 const awarded=pieces.length?awardGear(next,pieces):next;
 if(pieces.length&&awarded.inventory.items.length!==held+pieces.length){
  const slotsNeeded=held+pieces.length-awarded.inventory.items.length;
  return {ok:false,slotsNeeded,capacity,held,message:'The equipment bag needs '+slotsNeeded+' more slot'+(slotsNeeded===1?'':'s')+'. The gift stays pending.'};
 }
 const compact=Boolean(save?.saveEncoding)||packed(save);
 let stored=compact?encodeSave(awarded):awarded;
 let problem=validateCloudSave(stored);
 if(problem&&stored!==awarded){stored=awarded;problem=validateCloudSave(stored);}
 if(problem)return {ok:false,message:'The gift could not be checked against this save. It stays pending.'};
 let after;
 try{after=protectedView(decoded(stored));}catch{return {ok:false,message:'The gift could not be checked against this save. It stays pending.'};}
 if(before!==after)return {ok:false,message:'The gift would have changed protected progress. It stays pending.'};
 const transition=validateCloudSaveVersionTransition(save,stored)||difficultyTransitionProblem(save,stored)||progressionTransitionProblem(save,stored)||explorationTransitionProblem(save,stored);
 if(transition)return {ok:false,message:transition};
 if((stored.version??null)!==(save.version??null))return {ok:false,message:'The gift would have changed the save format. It stays pending.'};
 return {ok:true,save:stored,added:pieces.map(item=>item.uid)};
}
