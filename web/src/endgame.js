import {missionAwayIds,missionPartyConflict} from "./sanctuaryMissions.js";
/**
 * Primalbound endgame systems.
 * All calculations are deterministic/pure to allow future server-side enforcement.
 * This local save prototype is NOT authoritative for multiplayer or paid currency.
 */
import {settleStamina,spendStamina} from "./progression.js";
import {equipmentStats} from "./equipment.js";
import {growthBonuses,isPrimeActive,effectiveGrowthStats} from "./growth.js";
import {talentBonuses,titanPowerBonus} from "./legacySystems.js";
import {geneBonuses,speciesIdOf} from "./geneBonuses.js";

export const MUTATION_LIMIT=3;
export const MUTATIONS=[
 {id:"predator-instinct",name:"Predator's Instinct",diet:"Carnivore",minLevel:3,minStage:1,stat:"atk",bonus:.13,shards:3,bones:450,description:"+13% attack from heightened hunting senses"},
 {id:"serrated-bite",name:"Serrated Bite",diet:"Carnivore",minLevel:8,minStage:20,stat:"atk",bonus:.19,shards:8,bones:1100,description:"+19% attack with a devastating bite"},
 {id:"iron-hide",name:"Iron Hide",diet:"Any",minLevel:3,minStage:1,stat:"hp",bonus:.16,shards:4,bones:500,description:"+16% maximum health from hardened scales"},
 {id:"unyielding-bones",name:"Unyielding Bones",diet:"Herbivore",minLevel:5,minStage:12,stat:"hp",bonus:.22,shards:6,bones:850,description:"+22% maximum health when defending the herd"},
 {id:"herd-fury",name:"Herd Fury",diet:"Herbivore",minLevel:8,minStage:35,stat:"atk",bonus:.18,shards:8,bones:1300,description:"+18% attack when protecting companions"},
 {id:"opportunist",name:"Opportunist",diet:"Omnivore",minLevel:4,minStage:15,stat:"atk",bonus:.15,shards:5,bones:750,description:"+15% attack with adaptable combat tactics"},
 {id:"resilient-metabolism",name:"Resilient Metabolism",diet:"Omnivore",minLevel:5,minStage:28,stat:"hp",bonus:.2,shards:6,bones:950,description:"+20% health through exceptional resilience"},
 {id:"prime-resonance",name:"Prime Resonance",diet:"Any",minLevel:10,minStage:50,stat:"both",bonus:.12,shards:14,bones:3000,requiresPrime:true,description:"+12% attack and maximum health; Prime form required"}
];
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
export const DUNGEONS=[
 {id:"fangwood-depths",name:"Fangwood Depths",subtitle:"A forgotten hunting ground beneath the ancient forest.",icon:"🌲",minStage:10,stamina:15,baseThreat:145,bones:750,essence:3,shards:3,firstClearShards:5,gradient:"forest"},
 {id:"sunken-catacombs",name:"Sunken Catacombs",subtitle:"Survive predators lurking in drowned halls.",icon:"🌊",minStage:55,stamina:25,baseThreat:540,bones:2100,essence:8,shards:6,firstClearShards:10,gradient:"delta"},
 {id:"obsidian-trials",name:"Obsidian Trials",subtitle:"Five ruthless trials before the Prime throne.",icon:"👑",minStage:120,stamina:40,baseThreat:1170,bones:5600,essence:20,shards:12,firstClearShards:20},
 {id:"crystal-labyrinth",name:"Crystal Labyrinth",subtitle:"Fight echoes of yourself beneath crystalline caverns.",icon:"💎",minStage:260,stamina:50,baseThreat:2300,bones:10500,essence:30,shards:18,firstClearShards:30},
 {id:"stormscar-gauntlet",name:"Stormscar Gauntlet",subtitle:"Survive five punishing challenges against the lightning.",icon:"⛈️",minStage:420,stamina:65,baseThreat:3900,bones:18000,essence:45,shards:25,firstClearShards:45},
 {id:"eternal-prime-trial",name:"Eternal Prime Trial",subtitle:"Challenge the last five guardian forms of the ancient world.",icon:"🌀",minStage:620,stamina:80,baseThreat:5700,bones:30000,essence:75,shards:40,firstClearShards:70}
];
export const dungeonOf=id=>DUNGEONS.find(d=>d.id===id);
export function dungeonFloors(dungeon){
 return Array.from({length:5},(_,i)=>({
   floor:i+1,
   name:i===4?"ANCIENT GUARDIAN":i===2?"ELITE SENTINEL":"Wildlands Wave "+(i+1),
   threat:Math.round(dungeon.baseThreat*(.77+i*.13)),
   boss:i===4
 }));
}
/**
 * A deterministic expedition summary: no free repeated payouts, all rewards limited
 * by stamina. Floor checkpoints provide consolation Bones only, no shards on defeat.
 */
export function enterDungeon(save,id,packPower,now=Date.now()){
 if(missionPartyConflict(save))return {ok:false,reason:"A companion is away on a Sanctuary Mission. Collect or recall its team first."};
 const dungeon=dungeonOf(id);
 if(!dungeon)return {ok:false,reason:"Unknown dungeon."};
 if(save.stage<dungeon.minStage)return {ok:false,reason:"Reach campaign stage "+dungeon.minStage+" to unlock."};
 if(!Number.isFinite(packPower)||packPower<=0)return {ok:false,reason:"Assemble a battle party first."};
 const stamina=spendStamina(save.stamina,dungeon.stamina,now);
 if(!stamina)return {ok:false,reason:"Not enough stamina (requires "+dungeon.stamina+")."};
 const floors=dungeonFloors(dungeon);
 let floorsCleared=0;
 for(const floor of floors){
   if(packPower<floor.threat)break;
   floorsCleared++;
 }
 const victory=floorsCleared===floors.length;
 const previous=save.dungeons||{runs:0,clears:{},best:{}};
 const alreadyCleared=(Number(previous.clears?.[id])||0)>0;
 const multiplier=victory?1:floorsCleared/floors.length*.5;
 const reward={
  bones:Math.floor(dungeon.bones*multiplier),
  essence:victory?dungeon.essence:0,
  shards:victory?dungeon.shards+(!alreadyCleared?dungeon.firstClearShards:0):0
 };
 const next={...save,
  stamina,
  bones:save.bones+reward.bones,
  essence:save.essence+reward.essence,
  shards:(save.shards||0)+reward.shards,
  dungeons:{runs:(previous.runs||0)+1,
    clears:{...previous.clears,[id]:(previous.clears?.[id]||0)+(victory?1:0)},
    best:{...previous.best,[id]:Math.max(floorsCleared,previous.best?.[id]||0)}
  }
 };
 return {ok:true,victory,challenge:dungeon,floors,floorsCleared,reward,save:next};
}
export function combatPower(team,gear={claws:0,guard:0},inventory=null,titans=null){
 return team.reduce((sum,d)=>{
  const bonuses=mutationBonus(d),growth=growthBonuses(d),genes=geneBonuses(d),talent=talentBonuses(d),base=effectiveGrowthStats(d),equipment=equipmentStats(d.id,inventory);
  return sum+((base.atk*bonuses.attack*growth.attack*genes.attack*talent.attack*titanPowerBonus(titans)+equipment.attack)*2)+((base.hp*bonuses.hp*growth.hp*genes.hp*talent.hp+equipment.hp)*.1)+(d.level-1)*9+(isPrimeActive(d)?65:0)+(gear.claws||0)*12+(gear.guard||0)*14;
 },0);
}
