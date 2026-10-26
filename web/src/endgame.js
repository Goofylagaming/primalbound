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
export function mutationEligibility(save,dino,species,mutation){
 if(!dino?.owned)return "Recruit this dinosaur first.";
 if(!mutation||!species)return "Unknown mutation or species.";
 const selected=Array.isArray(dino.mutations)?dino.mutations:[];
 if(selected.includes(mutation.id))return "Already equipped.";
 if(selected.length>=MUTATION_LIMIT)return "Three mutations already equipped.";
 if(mutation.diet!=="Any"&&mutation.diet!==species.diet)return "This mutation is incompatible with its diet.";
 if((Number(dino.level)||0)<mutation.minLevel)return "Requires dinosaur level "+mutation.minLevel+".";
 if((Number(save.stage)||0)<mutation.minStage)return "Reach campaign stage "+mutation.minStage+".";
 if(mutation.requiresPrime&&!isPrimeActive(dino))return "Awaken Prime at 75% growth first.";
 if((Number(save.shards)||0)<mutation.shards)return "Not enough mutation shards.";
 if((Number(save.bones)||0)<mutation.bones)return "Not enough Bones.";
 return null;
}
export function acquireMutation(save,dinoId,mutationId,speciesCatalog){
 const d=save.dinos.find(x=>x.id===dinoId),s=speciesCatalog.find(x=>x.id===speciesIdOf(d)),m=mutationOf(mutationId);
 const reason=mutationEligibility(save,d,s,m);if(reason)return {ok:false,reason};
 return {ok:true,mutation:m,save:{...save,shards:save.shards-m.shards,bones:save.bones-m.bones,dinos:save.dinos.map(x=>x.id===dinoId?{...x,mutations:[...(x.mutations||[]),mutationId]}:x)}};
}
export function combatPower(team,gear={claws:0,guard:0},inventory=null,titans=null){
 return team.reduce((sum,d)=>{
  const bonuses=mutationBonus(d),growth=growthBonuses(d),genes=geneBonuses(d),talent=talentBonuses(d),base=effectiveGrowthStats(d),equipment=equipmentStats(d.id,inventory);
  return sum+((base.atk*bonuses.attack*growth.attack*genes.attack*talent.attack*titanPowerBonus(titans)*(1+hatchlingAttackBonus(d))+equipment.attack)*2)+((base.hp*bonuses.hp*growth.hp*genes.hp*talent.hp+equipment.hp)*.1)+(d.level-1)*9+(isPrimeActive(d)?65:0)+(gear.claws||0)*12+(gear.guard||0)*14;
 },0);
}
