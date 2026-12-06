import {FIELD_SPECIALISATIONS} from './fieldSpecialisationState.js';
import {missionReward} from './missionState.js';
import {isSupplyWeekend} from './eventWeekend.js';
export function missionPayout(mission,terms){
 const reward=fieldMissionReward(missionReward(mission,terms.bonus),terms.fieldRoles);
 return terms.supplyWeekend&&isSupplyWeekend(terms.startedAt)?Object.fromEntries(Object.entries(reward).map(([key,amount])=>[key,amount*2])):reward;
}
export function fieldMissionReward(reward,roles=[]){
 const [herbalist,excavator,quartermaster]=FIELD_SPECIALISATIONS.map(id=>roles.includes(id)?10:0);
 return {bones:Math.floor(reward.bones*(100+quartermaster-excavator)/100),herbs:Math.floor(reward.herbs*(100+herbalist-quartermaster)/100),stones:Math.floor(reward.stones*(100+excavator-herbalist)/100)};
}
