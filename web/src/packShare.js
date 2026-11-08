import {speciesForDino} from './game.js';
import {formationOrder} from './packPresets.js';
import {EQUIPMENT_SLOTS,gearDefinition} from './equipmentCatalog.js';
import {talentRanks,validTalentRanks} from './talentState.js';
import {BEHAVIOURS} from './behaviourState.js';

const masteries=[null,'ward','mender','disruptor','riposte','triple-guard'];
const prefix='PB49.';

export function packShareSnapshot(save){
 const items=new Map(save.inventory.items.map(item=>[item.uid,item]));
 return {mastery:save.primeTrials?.activeMastery??null,members:formationOrder(save).map(id=>{
  const dino=save.dinos.find(companion=>companion.id===id);
  const equipped=save.inventory.equipped[id]??{};
  return {species:dino.speciesId||id,talents:talentRanks(dino.talents),behaviour:dino.behaviour??'instinctive',
   gear:EQUIPMENT_SLOTS.map(slot=>items.get(equipped[slot.id])?.baseId??null)};
 })};
}

export function packShareCode(save){
 return prefix+btoa(JSON.stringify(packShareSnapshot(save)));
}

export function readPackShareCode(value){
 const code=typeof value==='string'?value.trim():'';
 if(code.length>2500||!code.startsWith(prefix)||!/^[A-Za-z0-9+/]+={0,2}$/.test(code.slice(prefix.length)))return null;
 try{
  const raw=JSON.parse(atob(code.slice(prefix.length)));
  if(!masteries.includes(raw?.mastery)||!Array.isArray(raw.members)||raw.members.length<1||raw.members.length>3)return null;
  const members=[];
  for(const member of raw.members){
   if(typeof member?.species!=='string'||!speciesForDino({id:member.species})||!validTalentRanks(member.talents)||!BEHAVIOURS.includes(member.behaviour)
    ||!Array.isArray(member.gear)||member.gear.length!==EQUIPMENT_SLOTS.length
    ||member.gear.some((id,index)=>id!==null&&gearDefinition(id)?.slot!==EQUIPMENT_SLOTS[index].id))return null;
   members.push({species:member.species,talents:member.talents,behaviour:member.behaviour,gear:member.gear});
  }
  return {mastery:raw.mastery,members};
 }catch{return null;}
}
