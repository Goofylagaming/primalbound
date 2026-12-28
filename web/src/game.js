import {freshQuests,normalizeQuests} from './questState.js';
import {readExploration} from './explorationState.js';
import {readSeasonChallenges} from './seasonChallengeState.js';
import {migrateSeasonRewards,readSeasonRewards} from './seasonTitleState.js';
import {savedProgressionPerks} from './progressionPerkState.js';
import {savedRecessiveGenome,validateRecessiveSave} from './recessiveState.js';
import {readDifficultyLadder} from './difficultyLadderState.js';
import {normalizeJourneyLimits} from './journeyAutomationState.js';
import {normalizeJourneyLoadout} from './journeyLoadoutState.js';
import {normalizeTrainingProject} from './trainingProjectState.js';
import {readAncientRift} from './ancientRiftState.js';
import {normalizeBreedingProject} from './breedingProjectState.js';
import {normalizeHabitats,normalizeHabitatDecorations} from './habitatState.js';
import {normalizeSpeciesMastery} from './speciesMastery.js';
import {freshAscentSession,readAscentSession} from './primeAscentSessionState.js';
import {validateBreedingPairs} from './breedingPairState.js';
import {validateSpecialisations} from './specialisationState.js';
import {savedRetirement,validateRetirementState} from './retirementState.js';
import {savedBehaviour} from './behaviourState.js';
import {freshPackBonds,normalizePackBonds} from './packBondState.js';
import {decodeSave} from "./saveEncoding.js";
import {freshEquipmentBuilds,normalizeEquipmentBuilds} from './equipmentBuildState.js';
import {freshFieldOpportunities,normalizeFieldOpportunities} from './fieldOpportunityState.js';
import {freshRegionalResearch,normalizeRegionalResearch} from './regionalResearchState.js';
import {freshRegionalConditions,normalizeRegionalConditions} from "./regionalConditionState.js";
import {freshTrophyHall,normalizeTrophyHall} from "./trophyHallState.js";
import {freshChronicle,normalizeChronicle,validCompanionName} from "./companionChronicle.js";
import {freshAncientHunts,normalizeAncientHunts} from './ancientHuntState.js';
import {freshFacilities,normalizeFacilities,inventoryCapacity} from "./facilityState.js";
import {freshMissions,restoreMissions} from "./missionState.js";
import {freshPackPresets,normalizePackPresets} from "./packPresetState.js";
import {freshJourney,normalizeJourney} from "./journeyState.js";
import {freshWeekly,normalizeWeekly} from "./weeklyContractCore.js";
import {freshCampSkills,normalizeCampSkills,OFFLINE_CAP_MS} from "./campSkills.js";
import {freshWorkshop,normalizeWorkshop} from "./workshopState.js";
import {staminaFresh,settleStamina,newDaily,dailyForNow} from "./progressionState.js";
import {MUTATIONS,MUTATION_LIMIT} from "./endgame.js";
import {inventoryFresh,normalizeInventory} from "./equipmentCatalog.js";
import {normalizeTalents,normalizeMastery,normalizeTitans} from "./legacySystems.js";
import {freshHatchery,normalizeHatchery,normalizeOffspring} from "./breedingState.js";
import {EXPANDED_SPECIES} from "./prehistoricRoster.js";
import {mutantForStage} from "./mutantBosses.js";
import {encounterMilestone,bossDifficultyFor} from "./encounterMilestones.js";
import {normalizeRecovery} from "./staminaRecovery.js";
import {freshLoginRewards,normalizeLoginRewards} from "./dailyLogin.js";
import {HYBRID_SPECIES,normalizeGenetics} from "./genetics.js";
import {freshPrimeTrials,normalizePrimeTrials,unlockedPrimeGrowthCap} from "./primeTrialState.js";

import {restoreFlootRecord} from "./flootRecoveryRecord.js";
import {freshDungeons,normalizeDungeons} from "./dungeonRunState.js";
import {SAVE_FORMAT_VERSION,getSaveFormatVersion} from "./saveVersion.js";
import {freshChallengeExpeditions,normalizeChallengeExpeditions} from "./challengeExpeditionState.js";
// Independent Primalbound campaign catalog. No Floot imports.
export const species=[
["rex","Tyrannosaurus","Ragnar","Carnivore","Apex","burst","Primal Roar",160,23,1,"Legendary"],
["tri","Triceratops","Thorne","Herbivore","Tank","guard","Hornwall",225,14,1,"Epic"],
["raptor","Velociraptor","Swift","Carnivore","Striker","ambush","Pack Ambush",118,19,1,"Common"],
["stego","Stegosaurus","Bastion","Herbivore","Tank","stun","Thagomizer",250,17,1,"Rare"],
["spino","Spinosaurus","Vesper","Carnivore","Support","heal","River Mend",180,28,1,"Legendary"],
["carno","Carnotaurus","Blitz","Carnivore","Striker","crit","Headlong Charge",145,27,7,"Rare"],
["cerato","Ceratosaurus","Rotfang","Carnivore","Debuffer","venom","Septic Fang",172,21,12,"Rare"],
["deino","Deinosuchus","Abyss","Carnivore","Tank","execute","Death Roll",270,25,21,"Legendary"],
["ptera","Pteranodon","Gale","Carnivore","Scout","dodge","Aerial Evasion",100,18,15,"Rare"],
["dilo","Dilophosaurus","Dusk","Carnivore","Debuffer","venom","Night Venom",125,18,9,"Rare"],
["herra","Herrerasaurus","Canopy","Carnivore","Ambusher","ambush","Drop Assault",118,22,16,"Rare"],
["troodon","Troodon","Whisper","Carnivore","Debuffer","venom","Toxic Pounce",91,18,12,"Rare"],
["omni","Omniraptor","Talon","Carnivore","Striker","bleed","Rending Pounce",130,22,5,"Rare"],
["allo","Allosaurus","Riven","Carnivore","Brawler","bleed","Serrated Bite",205,29,26,"Epic"],
["bary","Baryonyx","Marsh","Carnivore","Hunter","splash","River Slash",190,24,31,"Rare"],
["austro","Austroraptor","Rush","Carnivore","Scout","haste","Swift Current",135,23,36,"Epic"],
["giga","Giganotosaurus","Colossus","Carnivore","Apex","execute","Worldbreaker",285,36,91,"Legendary"],
["utah","Utahraptor","Sickle","Carnivore","Striker","ambush","Sickle Leap",159,26,41,"Epic"],
["achillo","Achillobator","Vex","Carnivore","Striker","crit","Predator Focus",149,27,61,"Rare"],
["acro","Acrocanthosaurus","Scar","Carnivore","Apex","armorBreak","Mountain Break",240,33,110,"Legendary"],
["pachy","Pachycephalosaurus","Boulder","Herbivore","Disruptor","stun","Skull Ram",153,20,17,"Rare"],
["dryo","Dryosaurus","Thistle","Herbivore","Scout","dodge","Fleetfoot",100,13,3,"Common"],
["hypsi","Hypsilophodon","Pip","Herbivore","Scout","dodge","Blinding Spray",94,15,6,"Common"],
["tenonto","Tenontosaurus","Morrow","Herbivore","Defender","stun","Tail Slam",192,20,11,"Rare"],
["diablo","Diabloceratops","Emberhorn","Herbivore","Tank","thorns","Devil Horns",208,20,18,"Epic"],
["kentro","Kentrosaurus","Spike","Herbivore","Defender","thorns","Bristle Ward",225,19,29,"Rare"],
["maia","Maiasaura","Matriarch","Herbivore","Support","rally","Herd Call",215,16,23,"Epic"],
["galli","Gallimimus","Fleet","Omnivore","Scout","haste","Stampede",122,18,7,"Common"],
["bei","Beipiaosaurus","Ripple","Omnivore","Support","regen","Marsh Recovery",134,17,15,"Rare"],
["oviraptor","Oviraptor","Sly","Omnivore","Scout","crit","Egg Thief",105,19,44,"Rare"],
["ava","Avaceratops","Pebblehorn","Herbivore","Tank","guard","Compact Bulwark",161,16,37,"Common"],
["anky","Ankylosaurus","Fortress","Herbivore","Tank","guard","Armoured Shell",315,18,47,"Epic"],
["para","Parasaurolophus","Echo","Herbivore","Support","rally","Crest Resonance",207,18,51,"Rare"],
["theri","Therizinosaurus","Scythe","Herbivore","Striker","bleed","Harvest Claws",235,31,77,"Legendary"],
["brachio","Brachiosaurus","Skyward","Herbivore","Guardian","guard","Towering Presence",420,22,101,"Legendary"],
["iguanodon","Iguanodon","Thumbspike","Herbivore","Brawler","armorBreak","Thumb Spear",198,23,53,"Rare"],
["shantu","Shantungosaurus","Monarch","Herbivore","Tank","rally","Stampede Lord",385,28,144,"Legendary"],
["quetr","Quetzalcoatlus","Zephyr","Carnivore","Scout","crit","Sky Dive",138,30,83,"Epic"],
["comps","Compsognathus","Nibble","Carnivore","Scout","haste","Swarm Rush",74,14,2,"Common"],
["minmi","Minmi","Pebbles","Herbivore","Tank","thorns","Stone Spines",171,14,48,"Rare"],
["deinonychus","Deinonychus","Slash","Carnivore","Striker","bleed","Raptor Flurry",127,23,62,"Rare"],
["sucho","Suchomimus","Reed","Carnivore","Hunter","regen","River Endurance",203,27,75,"Epic"],
["argent","Argentinosaurus","Titan","Herbivore","Guardian","guard","Earthshaker",480,28,157,"Legendary"],
["styraco","Styracosaurus","Crown","Herbivore","Defender","thorns","Crowned Shield",198,21,69,"Epic"],
["alberto","Albertosaurus","Hunter","Carnivore","Striker","execute","Apex Pursuit",207,31,88,"Epic"],
["deinocheirus","Deinocheirus","Mireking","Omnivore","Brawler","splash","Great Claw Sweep",260,28,95,"Epic"],
["pachyrhino","Pachyrhinosaurus","Bulwark","Herbivore","Tank","guard","Stone Nose",245,19,58,"Rare"],
["protoceratops","Protoceratops","Tumble","Herbivore","Support","rally","Little Herd",144,16,33,"Common"],
["monolopho","Monolophosaurus","Crestfang","Carnivore","Debuffer","venom","Crest Venom",177,26,119,"Epic"]
].map(([id,species,name,diet,role,skill,ability,hp,atk,unlock,rarity])=>({id,species,name,diet,role,skill,ability,hp,atk,unlock,rarity,group:"Dinosaurs",origin:"Primalbound"})).concat(EXPANDED_SPECIES,HYBRID_SPECIES);

const assetBase="./art/floot/";
export const art={
  biome:[
    assetBase+"a81472b5-5a5a-404b-b3ab-4e043426175c.webp",
    assetBase+"10f417b9-230f-4767-bc98-5092297b321e.webp",
    assetBase+"35c4c055-c671-4892-9b3b-17aaeb2a5bda.webp",
    assetBase+"e025ef6b-785b-47e4-b4f4-8d27d3d523e2.webp",
    assetBase+"ec914ebb-ebdc-4ae3-8d4d-0dc422d91820.webp"
  ],
  creature:{
    rex:assetBase+"b6c59849-304d-40b1-b740-1d86e239f5b9.webp",
    tri:"./art/stone-wild/trike.webp",
    raptor:"./art/stone-wild/raptor.webp",
    omni:assetBase+"8df24931-73c7-400d-a21f-6c58d6664b02.webp",
    stego:assetBase+"2817ffff-8d06-4239-b084-e6bfd616a201.webp",
    spino:assetBase+"1692daef-7147-432f-b62f-125dbbc2b7ef.webp",
    deino:assetBase+"ae9ae092-c04d-4bc4-87fd-ca5599bc26c1.webp",
    ptera:assetBase+"b210e214-b3f1-47ee-9be0-3423ca68dbb6.webp",
    anky:"./art/stone-wild/anky.webp",
    pachy:assetBase+"5586f438-4897-4d31-94ee-71309263a23c.webp",
    maia:assetBase+"d9363f9a-3984-4bd4-8d46-8ce8254f7938.webp",
    galli:assetBase+"bfe3faa4-f947-4a78-838f-9bba3247cdc7.webp",
    theri:assetBase+"722d00e6-7c96-4020-b998-4d12110725dd.webp",
    dilo:assetBase+"3dd21b0f-a906-4353-b6f8-e023f879ed42.webp",
    allo:assetBase+"1f62a996-020a-4d0f-8359-dac5c11d449e.webp",
    carno:assetBase+"84ddd0d2-e546-4a24-a8bf-20e32655539b.webp",
    giga:assetBase+"ea59925e-6fd2-4d75-86cd-fc2a64872172.webp"
  }
};
export const biomes=[
 {id:"verdant-expanse",name:"Verdant Expanse",subtitle:"Where the first giants wake",icon:"🌿",mobs:["Wild Compys","Raptor Pack","Thicket Stalkers","Armoured Stego"],elites:["Alpha Carnotaurus","Grove Guardian","Ancient Triceratops","Elder Allosaurus","PRIME GIGANOTOSAURUS"]},
 {id:"ashen-badlands",name:"Ashen Badlands",subtitle:"Fire beneath fractured stone",icon:"🌋",mobs:["Scorched Ceratosaurus","Searing Raptor","Cinder Carnotaurus","Ashen Diabloceratops"],elites:["Infernal Allosaurus","Firecrest Therizinosaurus","Blazing Giganotosaurus","Volcanic Ankylosaurus","EMBER TYRANT REX"]},
 {id:"drowned-delta",name:"Drowned Delta",subtitle:"Where predators rule the flood",icon:"🌊",mobs:["Marsh Troodon","Beipiaosaurus Flock","Baryonyx Hunter","River Stalkers"],elites:["Sunken Suchomimus","Deepwater Spinosaurus","Ancient Deinosuchus","Tidebreaker Giganotosaurus","ABYSSAL DEINOSUCHUS"]},
 {id:"frostfang-reach",name:"Frostfang Reach",subtitle:"Survive the hunt in the snow",icon:"❄️",mobs:["Frostfoot Gallimimus","Snowfang Raptor","Tundra Styracosaurus","Glacial Pachyrhinosaurus"],elites:["Frostclaw Therizinosaurus","Northern Tyrannosaurus","Icehide Ankylosaurus","Winter Allosaurus","FROSTFANG COLOSSUS"]},
 {id:"obsidian-crown",name:"Obsidian Crown",subtitle:"Realm of the Prime ancients",icon:"👑",mobs:["Prime Raptor Shade","Obsidian Hornbeast","Elder Ceratosaurus","Royal Deinosuchus"],elites:["Eclipse Spinosaurus","Obsidian Giganotosaurus","Titan Shantungosaurus","Ancient Worldbreaker","SOVEREIGN OF PRIMES"]},
 {id:"crystalline-caverns",name:"Crystalline Caverns",subtitle:"Ancient light trapped under the earth",icon:"💎",mobs:["Crystal Troodon","Glassback Pachycephalosaurus","Cave Allosaurus","Shardscale Ankylosaurus"],elites:["Prism Ceratosaurus","Geode Guardian","Cavern Therizinosaurus","Diamondjaw Giganotosaurus","THE CRYSTAL EMPEROR"]},
 {id:"sunfire-savanna",name:"Sunfire Savanna",subtitle:"Great herds face relentless heat",icon:"☀️",mobs:["Dust Gallimimus","Sunspike Kentrosaurus","Savanna Carnotaurus","Drygrass Tenontosaurus"],elites:["Scarlet Diabloceratops","Highland Shantungosaurus","Blazing Albertosaurus","Suncrest Spinosaurus","THE SUNFIRE TITAN"]},
 {id:"shattered-coast",name:"Shattered Coast",subtitle:"Stormtides reveal the bones of giants",icon:"🌊",mobs:["Saltwater Baryonyx","Cliffside Pteranodon","Tidal Suchomimus","Shellback Stegosaurus"],elites:["Breakwater Deinosuchus","Riptide Austroraptor","Shipwreck Spinosaurus","Colossal Brachiosaurus","THE LEVIATHAN DEINO"]},
 {id:"thunderhead-highlands",name:"Thunderhead Highlands",subtitle:"Survival beneath endless lightning",icon:"⛈️",mobs:["Thunder Raptor","Stormhorn Styracosaurus","Lightning Allosaurus","Cloudpeak Gallimimus"],elites:["Thunderjaw Tyrannosaurus","Peak Ankylosaurus","Stormbound Acrocanthosaurus","Highland Therizinosaurus","THE SKYBREAKER KING"]},
 {id:"twilight-mangroves",name:"Twilight Mangroves",subtitle:"Shadows hunt in the mist",icon:"🌙",mobs:["Ghost Troodon","Moonlit Dilophosaurus","Shade Herrerasaurus","Bog Beipiaosaurus"],elites:["Gloomfang Ceratosaurus","Midnight Deinosuchus","Shadow Allosaurus","Eclipse Spinosaurus","THE TWILIGHT PREDATOR"]},
 {id:"bonegrave-wastes",name:"Bonegrave Wastes",subtitle:"A kingdom made from fossil and dust",icon:"🦴",mobs:["Bone Raptor","Wastes Carnotaurus","Dustborn Pachyrhinosaurus","Fossil Ankylosaurus"],elites:["Gravekeeper Tyrannosaurus","Fossil Giganotosaurus","Skullcrown Triceratops","Deathclaw Therizinosaurus","THE BONEGRAVE COLOSSUS"]},
 {id:"celestial-plateau",name:"Celestial Plateau",subtitle:"The mountain where stars touch earth",icon:"🌌",mobs:["Starlit Parasaurolophus","Crested Pteranodon","Astral Iguanodon","Starfall Troodon"],elites:["Celestial Brachiosaurus","Meteor Allosaurus","Skyward Argentinosaurus","Comet Giganotosaurus","THE STARSPIRE GUARDIAN"]},
 {id:"verdigris-abyss",name:"Verdigris Abyss",subtitle:"Uncharted jungles older than history",icon:"🪸",mobs:["Ancient Dilophosaurus","Deepforest Omniraptor","Verdigris Stegosaurus","Spore Ceratosaurus"],elites:["Mossjaw Suchomimus","Ancient Deinocheirus","Emerald Shantungosaurus","Overgrown Giganotosaurus","THE ABYSSAL ANCIENT"]},
 {id:"stormscar-archipelago",name:"Stormscar Archipelago",subtitle:"A chain of islands ruled by apex beasts",icon:"🏝️",mobs:["Island Oviraptor","Cliffside Pteranodon","Stormscar Carnotaurus","Coralback Kentrosaurus"],elites:["Typhoon Deinosuchus","Hurricane Tyrannosaurus","Island Titan Brachiosaurus","Stormscale Acrocanthosaurus","THE ARCHIPELAGO SOVEREIGN"]},
 {id:"eternal-prime-rift",name:"Eternal Prime Rift",subtitle:"The last challenge beyond the ancient world",icon:"🌀",mobs:["Riftbound Raptor","Prime Shadow Allosaurus","Riftguard Triceratops","Voidfang Spinosaurus"],elites:["Eternal Deinosuchus","Primordial Giganotosaurus","Ancient Titan Argentinosaurus","Apex Worldbreaker","THE ETERNAL PRIME"]},
 {id:"amber-temple",name:"Amber Temple",subtitle:"Resin-covered sanctuaries hide the oldest predators",icon:"🟠",mobs:["Amberback Stegosaurus","Resin Raptor","Temple Ceratosaurus","Golden Pachycephalosaurus"],elites:["Amberfang Tyrannosaurus","Crowned Therizinosaurus","Obsidian Temple Guard","Ancient Amber Titan","THE AMBER ARCHON"]},
 {id:"ironroot-jungle",name:"Ironroot Jungle",subtitle:"Ancient trees and colossal herbivores bar the way",icon:"🌳",mobs:["Ironroot Tenontosaurus","Vinefang Allosaurus","Jungle Carnotaurus","Barkshield Ankylosaurus"],elites:["Ironhide Triceratops","Verdant Giganotosaurus","Elder Deinocheirus","Rootbreaker Argentinosaurus","THE IRONROOT COLOSSUS"]},
 {id:"sulfur-maw",name:"Sulfur Maw",subtitle:"Toxic volcanic vents beneath burning peaks",icon:"🌋",mobs:["Sulfur Ceratosaurus","Ashclaw Omniraptor","Magma Carno","Venomous Troodon"],elites:["Scalding Spinosaurus","Volcanic Deinosuchus","Searing Tyrannosaurus","Blistering Acrocanthosaurus","THE SULFUR TYRANT"]},
 {id:"lunar-basin",name:"Lunar Basin",subtitle:"A moonlit crater where ancient giants gather",icon:"🌙",mobs:["Mooncrest Parasaurolophus","Starfall Raptor","Crescent Styracosaurus","Lunar Baryonyx"],elites:["Moonshard Allosaurus","Twilight Therizinosaurus","Lunar Giganotosaurus","Celestial Argentinosaurus","THE MOONFALL TITAN"]},
 {id:"primordial-throne",name:"Primordial Throne",subtitle:"The final ancient dominion beyond the rift",icon:"⚜️",mobs:["Primordial Carnotaurus","Elder Spinosaurus","Imperial Triceratops","Thronebound Raptor"],elites:["Crown of the Deinosuchus","Sovereign Rex","Immortal Giganotosaurus","The First Worldbreaker","THE PRIMALBOUND EMPEROR"]}
];
// 20 existing biomes × 50 stages each = 1,000 stages PER expedition tier.
// All original stages 1–1,000 retain IDs, enemy catalogs and exact balancing.
export const STAGES_PER_BIOME=50;
export const STAGES_PER_TIER=biomes.length*STAGES_PER_BIOME;
// Tier 1 keeps its legacy bands; Tier 2 starts the high-tier base, then later tiers scale by 2.15.
const tierBoneRewardMultiplier=tierId=>tierId<=2?1:Math.pow(2.15,tierId-2);
export const EXPEDITION_TIERS=[
 {id:1,name:"Expedition Tier 1",title:"The Wildlands",min:1,max:1000,rewardMultiplier:1,ascensionMultiplier:1},
 {id:2,name:"Expedition Tier 2",title:"Savage Reawakening",min:1001,max:2000,rewardMultiplier:tierBoneRewardMultiplier(2),ascensionMultiplier:1.65},
 {id:3,name:"Expedition Tier 3",title:"Ancient Dominion",min:2001,max:3000,rewardMultiplier:tierBoneRewardMultiplier(3),ascensionMultiplier:2.72},
 {id:4,name:"Expedition Tier 4",title:"Prime Ascension",min:3001,max:4000,rewardMultiplier:tierBoneRewardMultiplier(4),ascensionMultiplier:4.49},
 {id:5,name:"Expedition Tier 5",title:"The Sovereigns",min:4001,max:5000,rewardMultiplier:tierBoneRewardMultiplier(5),ascensionMultiplier:7.41},
 {id:6,name:"Expedition Tier 6",title:"Extinction Storm",min:5001,max:6000,rewardMultiplier:tierBoneRewardMultiplier(6),ascensionMultiplier:12.23},
 {id:7,name:"Expedition Tier 7",title:"The First Ancients",min:6001,max:7000,rewardMultiplier:tierBoneRewardMultiplier(7),ascensionMultiplier:20.18},
 {id:8,name:"Expedition Tier 8",title:"Oblivion Rift",min:7001,max:8000,rewardMultiplier:tierBoneRewardMultiplier(8),ascensionMultiplier:33.30},
 {id:9,name:"Expedition Tier 9",title:"Apex Eternity",min:8001,max:9000,rewardMultiplier:tierBoneRewardMultiplier(9),ascensionMultiplier:54.95},
 {id:10,name:"Expedition Tier 10",title:"Primalbound Zenith",min:9001,max:10000,rewardMultiplier:tierBoneRewardMultiplier(10),ascensionMultiplier:90.67}
];
export const CAMPAIGN_STAGES=STAGES_PER_TIER*EXPEDITION_TIERS.length;
export function expeditionTier(global){
 const value=Math.min(CAMPAIGN_STAGES,Math.max(1,Math.floor(Number(global)||1)));
 return EXPEDITION_TIERS[Math.floor((value-1)/STAGES_PER_TIER)];
}
export function campaignPosition(global){
 const value=Math.min(CAMPAIGN_STAGES,Math.max(1,Math.floor(Number(global)||1)));
 const tierIndex=Math.floor((value-1)/STAGES_PER_TIER);
 const tierLevel=value-tierIndex*STAGES_PER_TIER;
 return {global:value,tierIndex,tier:EXPEDITION_TIERS[tierIndex],
  tierLevel,biome:Math.floor((tierLevel-1)/STAGES_PER_BIOME),
  level:(tierLevel-1)%STAGES_PER_BIOME+1,
  group:Math.floor(((tierLevel-1)%STAGES_PER_BIOME)/10)};
}
// A permanent, automatic party-strength bonus earned by reaching the next tier.
// Derived from an existing stage field: no migration or new cloud-save field.
export function expeditionAscension(stage){
 return EXPEDITION_TIERS[Math.min(EXPEDITION_TIERS.length-1,Math.max(0,Math.floor((Math.max(1,Number(stage)||1)-1)/STAGES_PER_TIER)))].ascensionMultiplier;
}
const places=["Trail","Crossing","Hollow","Ridge","Glen","Outpost","Approach","Basin","Passage","Sanctum"];
export const HIGH_TIER_GUARDIAN_TUNING=Object.freeze({guardianPower:1.18,finalPower:1.28,guardianReward:1.12,finalReward:1.22,guardianEssence:1.10,finalEssence:1.15});
export const encounters=EXPEDITION_TIERS.flatMap((tier,tierIndex)=>biomes.flatMap((b,biome)=>
 Array.from({length:STAGES_PER_BIOME},(_,i)=>{
  const level=i+1,tierLevel=biome*STAGES_PER_BIOME+level,global=tierIndex*STAGES_PER_TIER+tierLevel;
  const boss=level%10===0,finalGuardian=level===50;
  const milestone=encounterMilestone(tierLevel);
  const mutation=boss?mutantForStage(tierIndex,biome,level):null;
  const enemy=mutation?.name||(boss?b.elites[Math.floor((level-1)/10)]:b.mobs[(i+biome)%b.mobs.length]);
  const e=enemy.toLowerCase();
  const detectedCreature=e.includes("sovereign")?"giga":e.includes("colossus")?"rex":e.includes("deino")?"deino":e.includes("giga")?"giga":e.includes("rex")?"rex":e.includes("spino")?"spino":e.includes("carnotaurus")||e.includes("carno")?"carno":e.includes("anky")?"anky":e.includes("stego")?"stego":e.includes("triceratops")?"tri":"raptor";
  const creature=mutation?.portrait||detectedCreature;
  // Tier 1 retains EVERY pre-expansion reward and threat, including its old
  // five 200-stage reward bands. Each higher tier is a 1,000-stage rematch.
  const originalPower=Math.round(36+global*4.9+Math.pow(global,1.17)*.6+(boss?global*1.9:0));
  const oldMultiplier=[1.2,1.6,2.2,3,4][Math.min(4,Math.floor((global-1)/200))];
  const localThreat=Math.round(36+tierLevel*4.9+Math.pow(tierLevel,1.17)*.6+(boss?tierLevel*1.9:0));
  const basePower=tierIndex===0?Math.round(originalPower*(1+(Math.min(4,Math.floor((global-1)/200)))*.08)):
   Math.round((10100+localThreat*1.23)*Math.pow(1.85,tierIndex-1));
  const guardianPower=tierIndex>0&&boss&&!mutation?(finalGuardian?HIGH_TIER_GUARDIAN_TUNING.finalPower:HIGH_TIER_GUARDIAN_TUNING.guardianPower):1;
  const power=mutation?Math.round(basePower*mutation.threat):Math.round(basePower*guardianPower);
  const rankRewardMultiplier=bossDifficultyFor({boss,milestone,tier:tier.id,global}).rewardMultiplier;
  const originalBones=Math.round(85+global*22+(boss?global*19:0));
  const baseReward=tierIndex===0?Math.round(originalBones*oldMultiplier):
   Math.round((91000+tierLevel*100+(boss?tierLevel*47:0))*tier.rewardMultiplier);
  const guardianReward=tierIndex>0&&boss&&!mutation?(finalGuardian?HIGH_TIER_GUARDIAN_TUNING.finalReward:HIGH_TIER_GUARDIAN_TUNING.guardianReward):1;
  const reward=Math.round((mutation?baseReward*mutation.bonus:baseReward*guardianReward)*rankRewardMultiplier);
  const baseEssence=tierIndex===0?
   Math.round((boss?2+biome*3+Math.floor(level/10):Math.floor(level/9))*Math.sqrt(oldMultiplier)):
   Math.round((65+tierLevel*.04+(boss?20+tierLevel*.05:0))*Math.pow(1.8,tierIndex-1));
  const guardianEssence=tierIndex>0&&boss&&!mutation?(finalGuardian?HIGH_TIER_GUARDIAN_TUNING.finalEssence:HIGH_TIER_GUARDIAN_TUNING.guardianEssence):1;
  const essence=Math.round((mutation?baseEssence*mutation.bonus:baseEssence*guardianEssence)*rankRewardMultiplier);
  const baseShards=boss?(tierIndex===0?Math.floor((global-1)/200)+1:Math.round(4*Math.pow(1.55,tierIndex-1))):0;
  const shards=Math.round((mutation?Math.max(baseShards+1,Math.round(baseShards*mutation.bonus)):baseShards)*rankRewardMultiplier);
  const firstClear={bones:boss?Math.round(reward*(finalGuardian?.9:.35)):0,
   essence:boss?Math.round((tierIndex===0?(Math.floor((global-1)/200)+1)*(finalGuardian?3:1):tier.id*(finalGuardian?4:2))*rankRewardMultiplier):0,
   shards:boss?(tierIndex===0?(Math.floor((global-1)/200)+1)*(finalGuardian?4:2):Math.round(shards*(finalGuardian?4:2))):0};
  return {id:tierIndex===0?b.id+"-"+String(level).padStart(2,"0"):
     b.id+"-tier-"+tier.id+"-"+String(level).padStart(2,"0"),
   biome,global,level,tierLevel,boss,finalGuardian,milestone,tier:tier.id,
   name:mutation?.name||(finalGuardian?b.elites[4]:boss?"Guardian Gate "+level/10:b.name.split(" ")[0]+" "+places[Math.floor(i/5)%10]+" "+(i%5+1)),
   enemy,creature,power,reward,essence,shards,firstClear,...(mutation?{mutation}:{} )};
 })));

export const speciesForDino=d=>species.find(s=>s.id===(d?.speciesId||d?.id));
export const money=n=>Math.floor(n).toLocaleString("en-AU");
export const recruitCost=s=>Math.round(340+s.unlock*35+({Common:0,Rare:160,Epic:390,Legendary:850}[s.rarity]));
export function newSave(now=Date.now()){return {version:SAVE_FORMAT_VERSION,primeAscent:freshAscentSession(),packBonds:freshPackBonds(),equipmentBuilds:freshEquipmentBuilds(),fieldOpportunities:freshFieldOpportunities(),regionalResearch:freshRegionalResearch(),regionalConditions:freshRegionalConditions(),trophyHall:freshTrophyHall(),companionChronicle:freshChronicle(),ancientHunts:freshAncientHunts(),challengeExpeditions:freshChallengeExpeditions(),facilities:freshFacilities(),missions:freshMissions(),operations:{nextId:1,active:null,history:[],primeTerritoryAncientTrailClears:0},researchArchive:{},packPresets:freshPackPresets(),journey:freshJourney(),weekly:freshWeekly(now),loginRewards:freshLoginRewards(),stage:1,bones:450,essence:0,shards:0,wins:0,dinos:species.map(s=>({id:s.id,level:1,primeGrowth:0,atk:s.atk,hp:s.hp,prime:false,mutations:[],talents:{ferocity:0,fortitude:0,instinct:0},owned:["rex","tri","raptor"].includes(s.id)})),active:["rex","tri","raptor"],formation:["rex","tri","raptor"],claimed:[],idle:{job:"fossils",last:now,herbs:0,stones:0,claws:0,guard:0},campSkills:freshCampSkills(),workshop:freshWorkshop(),stamina:staminaFresh(now),recovery:normalizeRecovery(null),genetics:normalizeGenetics(null),primeTrials:freshPrimeTrials(now),primeFrontier:0,autoAdvance:true,autoMode:"cautious",daily:newDaily(now),dungeons:freshDungeons(),inventory:inventoryFresh(),mastery:normalizeMastery(null,biomes.map(x=>x.id)),titans:normalizeTitans(null,biomes.map(x=>x.id)),hatchery:freshHatchery(),quests:freshQuests(),vip:null};}
export function restore(raw,now=Date.now()){raw=decodeSave(raw);const format=getSaveFormatVersion(raw);if(raw?.operations?.exploration!==undefined&&(format===null||format<33))throw Error("Exploration data requires save format 33.");readExploration(raw?.operations?.exploration);if(raw?.operations?.seasonChallenges!==undefined&&(format===null||format<34))throw Error("Season challenges require save format 34.");readSeasonChallenges(raw?.operations?.seasonChallenges,raw?.operations?.exploration,format);if(raw?.operations?.seasonRewards!==undefined&&(format===null||format<35))throw Error("Season titles require save format 35. No progress changed.");readSeasonRewards(raw?.operations?.seasonRewards,raw?.operations?.exploration);if(raw&&typeof raw==="object")validateRecessiveSave(raw);const fresh=newSave(now);if(!raw||typeof raw!=="object")return fresh;validateBreedingPairs(raw);validateRetirementState(raw);validateSpecialisations(raw,speciesForDino);const ascent=readAscentSession(raw.primeAscent);if(!ascent.ok)throw Error(ascent.reason);const normalizedPrimeTrials=normalizePrimeTrials(raw.primeTrials,now),primeGrowthCap=unlockedPrimeGrowthCap({primeTrials:normalizedPrimeTrials,stage:Math.max(1,Math.min(encounters.length+1,Number(raw.stage)||1))},now);const map=new Map(Array.isArray(raw.dinos)?raw.dinos.map(d=>[d.id,d]):[]);const dinos=species.map(s=>{const d=map.get(s.id)||{},level=Math.max(1,Math.min(100,Number(d.level)||1)),prime=!!d.prime;return {id:s.id,...savedRecessiveGenome(d),...savedBehaviour(d),...savedRetirement(d),...(validCompanionName(d.name)?{name:d.name}:{}),level,primeGrowth:prime&&level===100?Math.max(0,Math.min(primeGrowthCap,Math.floor(Number(d.primeGrowth)||0))):0,atk:Math.max(s.atk,Number(d.atk)||s.atk),hp:Math.max(s.hp,Number(d.hp)||s.hp),prime,...(d.legacyPrime===true&&raw.flootMigration?{legacyPrime:true}:{}),
mutations:Array.isArray(d.mutations)?[...new Set(d.mutations.filter(id=>typeof id==="string"&&MUTATIONS.some(m=>m.id===id&&(m.diet==="Any"||m.diet===s.diet))))].slice(0,MUTATION_LIMIT):[],
talents:normalizeTalents(d.talents,Math.floor(Math.max(1,Math.min(100,Number(d.level)||1))/10)),
owned:!!d.owned||["rex","tri","raptor"].includes(s.id)}});
const children=normalizeOffspring(raw.dinos,species,MUTATIONS.map(m=>m.id),primeGrowthCap).map(d=>{
  const archetype=speciesForDino(d);
  return {...d,talents:normalizeTalents(d.talents,Math.floor(d.level/10)),
    mutations:d.mutations.filter(id=>MUTATIONS.some(m=>m.id===id&&(m.diet==="Any"||m.diet===archetype.diet))).slice(0,MUTATION_LIMIT)};
 });
 dinos.push(...children);
if((raw.dinos||[]).some(d=>d.retired===true&&!dinos.some(n=>n.id===d.id&&n.retired)))throw Error('A retired companion is unavailable. The original save was kept.');
const owned=new Set(dinos.filter(d=>d.owned).map(d=>d.id));const active=Array.isArray(raw.active)?raw.active.filter(id=>owned.has(id)).slice(0,3):["rex","tri","raptor"],activePack=active.length?active:["rex","tri","raptor"],formation=Array.isArray(raw.formation)?[...new Set(raw.formation.filter(id=>activePack.includes(id)))]:dinos.filter(d=>d.owned&&activePack.includes(d.id)).map(d=>d.id);
for(const d of dinos)if(d.owned&&activePack.includes(d.id)&&!formation.includes(d.id))formation.push(d.id);
validateRetirementState({...raw,dinos,active:activePack});validateSpecialisations(raw,speciesForDino,dinos);validateSpecialisations({...raw,dinos},speciesForDino);
const idle=raw.idle&&typeof raw.idle==="object"?{...fresh.idle,...raw.idle}:fresh.idle;
const ancientRift=readAncientRift(raw.ancientRift);
const offline=raw.offlineJourney;
const offlineJourney=Number.isSafeInteger(offline?.at)&&offline.at>=0&&offline.at<8e15&&Number.isInteger(offline.key)&&offline.key>=0&&offline.key<=0xffffffff?{at:offline.at,key:offline.key,stamina:settleStamina(offline.stamina,offline.at)}:null;
const journeyLoadout=normalizeJourneyLoadout(raw.journeyLoadout);
const trainingProject=normalizeTrainingProject(raw.trainingProject,dinos);
const breedingProject=normalizeBreedingProject(raw.breedingProject,species);
const habitatDecorations=normalizeHabitatDecorations(raw.habitatDecorations);
const sanctuaryHabitats=normalizeHabitats(raw.sanctuaryHabitats,dinos);
const speciesMastery=normalizeSpeciesMastery(raw.speciesMastery,species);
return {...fresh,...savedProgressionPerks(raw,species),...(raw.difficultyLadder!==undefined?{difficultyLadder:readDifficultyLadder(raw.difficultyLadder,Math.max(1,Math.min(encounters.length+1,Number(raw.stage)||1)))}:{}),...restoreFlootRecord(raw),...normalizeJourneyLimits(raw),primeAscent:ascent.state,...(ancientRift?{ancientRift}:{}),...(offlineJourney?{offlineJourney}:{}),...(journeyLoadout?{journeyLoadout}:{}),...(Number.isInteger(raw.healthStop)&&raw.healthStop>0&&raw.healthStop<=100?{healthStop:raw.healthStop}:{}),...(trainingProject?{trainingProject}:{}),...(breedingProject?{breedingProject}:{}),...(habitatDecorations.length?{habitatDecorations}:{}),...(Object.keys(sanctuaryHabitats).length?{sanctuaryHabitats}:{}),...(Object.keys(speciesMastery).length?{speciesMastery}:{}),packBonds:normalizePackBonds(raw.packBonds,dinos),equipmentBuilds:normalizeEquipmentBuilds(raw.equipmentBuilds),fieldOpportunities:normalizeFieldOpportunities(raw.fieldOpportunities),regionalResearch:normalizeRegionalResearch(raw.regionalResearch),regionalConditions:normalizeRegionalConditions(raw.regionalConditions),trophyHall:normalizeTrophyHall(raw.trophyHall),companionChronicle:normalizeChronicle(raw.companionChronicle,dinos),ancientHunts:normalizeAncientHunts(raw.ancientHunts),challengeExpeditions:normalizeChallengeExpeditions(raw.challengeExpeditions),sound:raw.sound!==false,facilities:normalizeFacilities(raw.facilities),missions:restoreMissions(raw.missions,dinos,activePack),operations:migrateSeasonRewards(raw.operations?.active?.nodeStarted?{...raw.operations,active:{...raw.operations.active,status:"interrupted",nodeStarted:false}}:raw.operations||fresh.operations,format),researchArchive:raw.researchArchive||fresh.researchArchive,packPresets:normalizePackPresets(raw.packPresets),journey:normalizeJourney(raw.journey),quests:normalizeQuests(raw.quests),weekly:normalizeWeekly(raw.weekly,now,raw.stage),loginRewards:normalizeLoginRewards(raw.loginRewards),campSkills:normalizeCampSkills(raw.campSkills),...(raw.skillWorks&&{skillWorks:raw.skillWorks}),...(raw.world&&{world:raw.world}),workshop:normalizeWorkshop(raw.workshop),stage:Math.max(1,Math.min(encounters.length+1,Number(raw.stage)||1)),bones:Math.max(0,Number(raw.bones)||0),essence:Math.max(0,Number(raw.essence)||0),shards:Math.max(0,Math.floor(Number(raw.shards)||0)),wins:Math.max(0,Number(raw.wins)||0),dinos,active:activePack,formation:formation.slice(0,3),claimed:Array.isArray(raw.claimed)?raw.claimed:[],idle:{job:["fossils","forage","stone"].includes(idle.job)?idle.job:"fossils",last:Math.max(0,Number(idle.last)||Date.now()),herbs:Math.max(0,Number(idle.herbs)||0),stones:Math.max(0,Number(idle.stones)||0),claws:Math.max(0,Number(idle.claws)||0),guard:Math.max(0,Number(idle.guard)||0)},stamina:settleStamina(raw.stamina),recovery:normalizeRecovery(raw.recovery),genetics:normalizeGenetics(raw.genetics),primeTrials:normalizedPrimeTrials,primeFrontier:Math.max(0,raw.primeFrontier|0)&31,autoAdvance:raw.autoAdvance!==false,...(raw.guardianStop===true&&{guardianStop:true}),...(raw.tierStop===true&&{tierStop:true}),...(Number.isInteger(raw.staminaStop)&&raw.staminaStop>0&&raw.staminaStop<=100&&{staminaStop:raw.staminaStop}),...(raw.storageStop===true&&{storageStop:true}),...(raw.journeyEquip===true&&{journeyEquip:true}),...(Number.isSafeInteger(raw.journeyGrowthReserve)&&raw.journeyGrowthReserve>0&&{journeyGrowthReserve:raw.journeyGrowthReserve}),autoMode:raw.autoMode==="continuous"?"continuous":"cautious",daily:dailyForNow(raw.daily),dungeons:normalizeDungeons(raw.dungeons),inventory:normalizeInventory(raw.inventory,[...owned],inventoryCapacity(raw)),mastery:normalizeMastery(raw.mastery,biomes.map(x=>x.id)),titans:normalizeTitans(raw.titans,biomes.map(x=>x.id)),hatchery:normalizeHatchery(raw.hatchery,owned),vip:null};}
export function idleYield(idle,now=Date.now()){const elapsed=Math.min(OFFLINE_CAP_MS,Math.max(0,now-idle.last));const minutes=Math.floor(elapsed/60000);return {minutes,bones:idle.job==="fossils"?minutes*10:0,herbs:idle.job==="forage"?minutes:0,stones:idle.job==="stone"?Math.floor(minutes/2):0,capReached:now-idle.last>=OFFLINE_CAP_MS};}
export function abilityEffect(skill,turn,enemyFraction){const round=turn+1;switch(skill){
 case "twin-jaws":return {bonus:round%3===0?.52:.08,dot:round%3===0?14:0};
 case "camouflage":return {bonus:round%4===1?.31:0,guard:round%4===1?.4:.06};
 case "venom-flood":return {dot:round%3===0?42:18,guard:.08};
 case "iron-carapace":return {dot:round%4===0?19:8,guard:round%3===0?.36:.19};
 case "predator-frenzy":return {bonus:enemyFraction<.4?.72:enemyFraction<.7?.38:.12};
 case "frost-howl":return {stun:round%4===2,bonus:round%4===2?.31:0};

 case "burst":return {bonus:round%5===1?.3:0};
 case "ambush":return {bonus:round%4===3?.55:0};
 case "crit":return {bonus:round%3===0?.4:0};
 case "execute":return {bonus:enemyFraction<.35?.45:0};
 case "armorBreak":return {bonus:.14};
 case "bleed":return {dot:8};
 case "venom":return {dot:11,guard:.08};
 case "guard":return {guard:.13};
 case "dodge":return {guard:.1};
 case "stun":return {stun:round%5===4};
 case "heal":return {heal:round%3===0?18:0};
 case "regen":return {heal:9};
 case "thorns":return {dot:5,guard:.04};
 case "rally":return {bonus:.12};
 case "splash":return {bonus:.2};
 case "haste":return {bonus:.16,guard:.02};
 default:return {};
}};
