import {missionAwayIds,missionPartyConflict} from "./sanctuaryMissions.js";
/**
 * Primalbound endgame systems.
 * All calculations are deterministic/pure to allow future server-side enforcement.
 * This local save prototype is NOT authoritative for multiplayer or paid currency.
 */
import {settleStamina,spendStamina} from "./progression.js";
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
const LEGACY_DUNGEONS=[
 {id:"fangwood-depths",name:"Fangwood Depths",subtitle:"A forgotten hunting ground beneath the ancient forest.",icon:"🌲",minStage:10,stamina:5,baseThreat:145,bones:750,essence:3,shards:3,firstClearShards:5,gradient:"forest"},
 {id:"sunken-catacombs",name:"Sunken Catacombs",subtitle:"Survive predators lurking in drowned halls.",icon:"🌊",minStage:55,stamina:8,baseThreat:540,bones:2100,essence:8,shards:6,firstClearShards:10,gradient:"delta"},
 {id:"obsidian-trials",name:"Obsidian Trials",subtitle:"Five ruthless trials before the Prime throne.",icon:"👑",minStage:120,stamina:10,baseThreat:1170,bones:5600,essence:20,shards:12,firstClearShards:20},
 {id:"crystal-labyrinth",name:"Crystal Labyrinth",subtitle:"Fight echoes of yourself beneath crystalline caverns.",icon:"💎",minStage:260,stamina:12,baseThreat:2300,bones:10500,essence:30,shards:18,firstClearShards:30},
 {id:"stormscar-gauntlet",name:"Stormscar Gauntlet",subtitle:"Survive five punishing challenges against the lightning.",icon:"⛈️",minStage:420,stamina:15,baseThreat:3900,bones:18000,essence:45,shards:25,firstClearShards:45},
 {id:"eternal-prime-trial",name:"Eternal Prime Trial",subtitle:"Challenge the last five guardian forms of the ancient world.",icon:"🌀",minStage:620,stamina:18,baseThreat:5700,bones:30000,essence:75,shards:40,firstClearShards:70}
];
const NEW_DUNGEON_ROUTES=[
 {id:"moonshadow-barrows",name:"Moonshadow Barrows",subtitle:"A buried forest kingdom where silent hunters guard the old roads.",icon:"🌙",minStage:800,gradient:"forest"},
 {id:"coralvault-catacombs",name:"Coralvault Catacombs",subtitle:"Tidal chambers conceal an ancient clutch beneath the reef.",icon:"🪸",minStage:1200,gradient:"delta"},
 {id:"ashen-maw-foundry",name:"Ashen Maw Foundry",subtitle:"A volcanic forge ringed by predators tempered in fire.",icon:"🌋",minStage:1600,gradient:"ember"},
 {id:"thunderpeak-vault",name:"Thunderpeak Vault",subtitle:"Cross a lightning-struck fortress guarded by highland titans.",icon:"⛈️",minStage:2000,gradient:"rift"},
 {id:"verdigris-root-crypt",name:"Verdigris Root-Crypt",subtitle:"Explore a living tomb woven through the oldest jungle roots.",icon:"🌳",minStage:2400,gradient:"forest"},
 {id:"frostglass-sanctum",name:"Frostglass Sanctum",subtitle:"Break through a frozen shrine where the ice remembers every intruder.",icon:"❄️",minStage:2800,gradient:"delta"},
 {id:"stormscar-labyrinth",name:"Stormscar Labyrinth",subtitle:"Find the guardian path through a maze carved by endless storms.",icon:"⚡",minStage:3200,gradient:"rift"},
 {id:"celestial-archive",name:"Celestial Archive",subtitle:"Climb a star-lit vault filled with ancient sentinels.",icon:"🌌",minStage:3600,gradient:"prime"},
 {id:"bonegrave-crucible",name:"Bonegrave Crucible",subtitle:"Endure five trials among the fossil kings of the wastes.",icon:"🦴",minStage:4000,gradient:"ember"},
 {id:"shattered-coast-abyss",name:"Shattered Coast Abyss",subtitle:"Descend below the storm-torn shore into a leviathan's den.",icon:"🌊",minStage:4400,gradient:"delta"},
 {id:"primeval-bloom-vault",name:"Primeval Bloom Vault",subtitle:"A verdant sanctuary protects a sleeping primeval brood.",icon:"🌿",minStage:4800,gradient:"forest"},
 {id:"obsidian-crown-keep",name:"Obsidian Crown Keep",subtitle:"Scale the black citadel and face its throne-bound guardian.",icon:"👑",minStage:5200,gradient:"ember"},
 {id:"veilstalker-warrens",name:"Veilstalker Warrens",subtitle:"Track a hidden predator through shifting passages.",icon:"🕸️",minStage:5600,gradient:"rift"},
 {id:"titanroot-depths",name:"Titanroot Depths",subtitle:"Descend beneath colossal roots to challenge the ancient wardens.",icon:"🌲",minStage:6000,gradient:"forest"},
 {id:"eternal-glacier-hall",name:"Eternal Glacier Hall",subtitle:"Cross a blue-ice palace haunted by the First Ancients.",icon:"🧊",minStage:6400,gradient:"delta"},
 {id:"emberfall-catacombs",name:"Emberfall Catacombs",subtitle:"Ash and molten rivers hide a sovereign's burial chamber.",icon:"🔥",minStage:6800,gradient:"ember"},
 {id:"riftbound-necropolis",name:"Riftbound Necropolis",subtitle:"Enter a broken city where ancient echoes guard the rift.",icon:"🌀",minStage:7200,gradient:"rift"},
 {id:"ancient-skyway",name:"Ancient Skyway",subtitle:"Cross suspended ruins defended by the greatest fliers.",icon:"🌠",minStage:7600,gradient:"prime"},
 {id:"amberlight-temple",name:"Amberlight Temple",subtitle:"Search a golden temple sealed around a living fossil heart.",icon:"🟠",minStage:8000,gradient:"ember"},
 {id:"ironroot-citadel",name:"Ironroot Citadel",subtitle:"Breach a fortress grown from ironwood and stone.",icon:"🛡️",minStage:8400,gradient:"forest"},
 {id:"sulfur-maw",name:"Sulfur Maw",subtitle:"Survive toxic vents and the tyrant beneath the burning peaks.",icon:"☠️",minStage:8800,gradient:"ember"},
 {id:"lunar-basin",name:"Lunar Basin",subtitle:"Hunt through a crater where moonlit giants gather.",icon:"🌑",minStage:9200,gradient:"prime"},
 {id:"firstlight-throne",name:"Firstlight Throne",subtitle:"Challenge the crown guardians at the world's final dawn.",icon:"✨",minStage:9600,gradient:"prime"},
 {id:"primordial-nexus",name:"Primordial Nexus",subtitle:"The last dungeon joins every ancient path at the world's heart.",icon:"⚜️",minStage:10000,gradient:"prime"}
];
function dungeonCampaignPower(stage){
 const tier=Math.floor((stage-1)/1000)+1,tierLevel=stage-(tier-1)*1000;
 const localThreat=36+tierLevel*4.9+Math.pow(tierLevel,1.17)*.6;
 if(tier===1){
  const original=Math.round(36+stage*4.9+Math.pow(stage,1.17)*.6);
  return Math.round(original*(1+Math.min(4,Math.floor((stage-1)/200))*.08));
 }
 return Math.round((10100+localThreat*1.23)*Math.pow(1.85,tier-2));
}
const EXPANDED_DUNGEONS=NEW_DUNGEON_ROUTES.map((route,index)=>{
 const progression=index+1,tier=Math.min(10,Math.ceil(route.minStage/1000));
 const tierLevel=route.minStage-(tier-1)*1000,biome=Math.floor((tierLevel-1)/50),level=(tierLevel-1)%50+1;
 const boss=level%10===0,oldRewardMultiplier=[1.2,1.6,2.2,3,4][Math.min(4,Math.floor((route.minStage-1)/200))];
 const rawBones=tier===1?85+route.minStage*22+(boss?route.minStage*19:0):91000+tierLevel*100+(boss?tierLevel*47:0);
 const bones=Math.round(rawBones*(tier===1?oldRewardMultiplier:Math.pow(2.15,tier-2))*.35);
 const rawEssence=tier===1?(boss?2+biome*3+Math.floor(level/10):Math.floor(level/9))*Math.sqrt(oldRewardMultiplier):65+tierLevel*.04+(boss?20+tierLevel*.05:0);
 const essence=Math.max(1,Math.round(rawEssence*(tier===1?.8:Math.pow(1.8,tier-2)*.8)));
 const shards=Math.round(40*Math.pow(1.07,progression-1));
 return Object.freeze({...route,tier,stamina:18+Math.floor((progression-1)*7/23),baseThreat:Math.max(1,Math.round(dungeonCampaignPower(route.minStage)*.86)),bones,essence,shards,firstClearShards:Math.round(shards*1.75)});
});
export const DUNGEONS=Object.freeze([
 ...LEGACY_DUNGEONS.map(dungeon=>Object.freeze({...dungeon,tier:1})),
 ...EXPANDED_DUNGEONS
]);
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
  return sum+((base.atk*bonuses.attack*growth.attack*genes.attack*talent.attack*titanPowerBonus(titans)*(1+hatchlingAttackBonus(d))+equipment.attack)*2)+((base.hp*bonuses.hp*growth.hp*genes.hp*talent.hp+equipment.hp)*.1)+(d.level-1)*9+(isPrimeActive(d)?65:0)+(gear.claws||0)*12+(gear.guard||0)*14;
 },0);
}
