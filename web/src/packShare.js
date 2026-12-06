import {speciesForDino} from './game.js';
import {formationOrder} from './packPresets.js';
import {EQUIPMENT_SLOTS,gearDefinition} from './equipmentCatalog.js';
import {talentRanks,validTalentRanks} from './talentState.js';
import {BEHAVIOURS} from './behaviourState.js';
import {missionAwayIds} from './missionState.js';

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

export function reviewSharedFormation(save,code){
 const pack=readPackShareCode(code);
 if(!pack)return {ok:false,reason:'Invalid or unsupported pack share code.'};
 const active=formationOrder(save),away=missionAwayIds(save);
 const available=save.dinos.filter(dino=>dino.owned&&!dino.retired&&!away.has(dino.id));
 const candidates=[...active.map(id=>available.find(dino=>dino.id===id)).filter(Boolean),
  ...available.filter(dino=>!active.includes(dino.id))];
 const members=[];
 for(const slot of pack.members){
  const dino=candidates.find(candidate=>speciesForDino(candidate)?.id===slot.species&&!members.includes(candidate.id));
  if(!dino)return {ok:false,reason:'You need another available '+speciesForDino({id:slot.species}).species+' to match this formation.'};
  members.push(dino.id);
 }
 return {ok:true,members,token:JSON.stringify([code,active,members])};
}

export function applySharedFormation(save,code,token){
 const review=reviewSharedFormation(save,code);
 if(!review.ok)return review;
 if(review.token!==token)return {ok:false,reason:'Your available pack changed. Review the shared formation again.'};
 return {ok:true,save:{...save,active:review.members,formation:review.members}};
}
