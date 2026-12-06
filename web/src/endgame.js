import {progressionBonuses} from './progressionPerkState.js';
/**
 * Primalbound endgame systems.
 * All calculations are deterministic/pure to allow future server-side enforcement.
 * This local save prototype is NOT authoritative for multiplayer or paid currency.
 */
import {equipmentStats} from "./equipmentCatalog.js";
import {growthBonuses,isPrimeActive,effectiveGrowthStats} from "./growth.js";
import {talentBonuses,titanPowerBonus} from "./legacySystems.js";
import {geneBonuses,speciesIdOf,hatchlingAttackBonus} from "./geneBonuses.js";
import {MUTATION_LIMIT,MUTATIONS} from "./mutationCatalog.js";

export {MUTATION_LIMIT,MUTATIONS};
export const mutationOf=id=>MUTATIONS.find(m=>m.id===id);
export function mutationBonus(dino){
 const equipped=Array.isArray(dino?.mutations)?dino.mutations:[];
 let attack=1,hp=1;
 for(const id of new Set(equipped)){
  const m=mutationOf(id);if(!m)continue;
  if(m.stat==="atk"||m.stat==="both")attack+=m.bonus;
  if(m.stat==="hp"||m.stat==="both")hp+=m.bonus;
 }
 return {attack,hp};
}
export function combatPower(team,gear={claws:0,guard:0},inventory=null,titans=null,context=null){
 return team.reduce((sum,d)=>{
  const perks=progressionBonuses(d,context),bonuses=mutationBonus(d),growth=growthBonuses(d),genes=geneBonuses(d),talent=talentBonuses(d),base=effectiveGrowthStats(d),equipment=equipmentStats(d.id,inventory);
  return sum+((base.atk*bonuses.attack*growth.attack*genes.attack*talent.attack*perks.attack*titanPowerBonus(titans)*(1+hatchlingAttackBonus(d))+equipment.attack)*2)+((base.hp*bonuses.hp*growth.hp*genes.hp*talent.hp*perks.hp+equipment.hp)*.1)+(d.level-1)*9+(isPrimeActive(d)?65:0)+(gear.claws||0)*12+(gear.guard||0)*14;
 },0);
}
