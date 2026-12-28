const LEGACY_DUNGEONS=[
 {id:"fangwood-depths",name:"Rootbound Catacombs",subtitle:"Old burial halls under Mosswatch, held shut by living roots.",icon:"🌲",minStage:10,stamina:3,baseThreat:145,bones:750,essence:3,shards:3,firstClearShards:5,gradient:"forest"},
 {id:"sunken-catacombs",name:"The Embervault",subtitle:"A sealed forge vault below Cinderrest, with a warden still inside.",icon:"🌊",minStage:55,stamina:4,baseThreat:540,bones:2100,essence:8,shards:6,firstClearShards:10,gradient:"delta"},
 {id:"obsidian-trials",name:"The Sunken Archive",subtitle:"Flooded reading rooms where every book is still in its place.",icon:"👑",minStage:120,stamina:5,baseThreat:1170,bones:5600,essence:20,shards:12,firstClearShards:20},
 {id:"crystal-labyrinth",name:"Crystal Labyrinth",subtitle:"Fight echoes of yourself beneath crystalline caverns.",icon:"💎",minStage:260,stamina:6,baseThreat:2300,bones:10500,essence:30,shards:18,firstClearShards:30},
 {id:"stormscar-gauntlet",name:"Stormscar Gauntlet",subtitle:"Survive five punishing challenges against the lightning.",icon:"⛈️",minStage:420,stamina:8,baseThreat:3900,bones:18000,essence:45,shards:25,firstClearShards:45},
 {id:"eternal-prime-trial",name:"Eternal Prime Trial",subtitle:"Challenge the last five guardian forms of the ancient world.",icon:"🌀",minStage:620,stamina:9,baseThreat:5700,bones:30000,essence:75,shards:40,firstClearShards:70}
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
 return Object.freeze({...route,tier,stamina:Math.ceil((18+Math.floor((progression-1)*7/23))/2),baseThreat:Math.max(1,Math.round(dungeonCampaignPower(route.minStage)*.86)),bones,essence,shards,firstClearShards:Math.round(shards*1.75)});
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
