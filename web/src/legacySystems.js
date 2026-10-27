import {recordCompanionDeed} from "./companionChronicle.js";
import {missionAwayIds,missionPartyConflict} from "./sanctuaryMissions.js";
/**
 * Single-player endgame progression. No network, Floot or paid-currency dependency.
 * Saved achievements are browser-local, not authoritative for multiplayer.
 */
import {growthPercent} from "./growth.js";
import {spendStamina,todayKey} from "./progression.js";

export const TALENT_BRANCHES=[
 {id:"ferocity",name:"Ferocity",icon:"⚔️",perRank:"+6% attack",description:"Train lethal strikes and relentless hunting",maxRank:5},
 {id:"fortitude",name:"Fortitude",icon:"🛡️",perRank:"+8% health",description:"Protect your pack with rugged endurance",maxRank:5},
 {id:"instinct",name:"Survival Instinct",icon:"✨",perRank:"+3% attack & health; periodic recovery",description:"Adapt, outlast and regenerate every four rounds",maxRank:5}
];
export const MASTERY_TIERS=[
 {kills:5,bones:650,essence:1,shards:1,label:"Trail Scout"},
 {kills:15,bones:1850,essence:2,shards:3,label:"Wildlands Veteran"},
 {kills:30,bones:4200,essence:4,shards:5,label:"Biome Protector"},
 {kills:60,bones:8500,essence:8,shards:10,label:"Apex Pathfinder"},
 {kills:100,bones:20000,essence:15,shards:20,label:"Eternal Conqueror"}
];
const LEGACY_MASTERY_THRESHOLDS=[10,25,50,100,250];
const safeInt=(n,max=1_000_000)=>Math.min(max,Math.max(0,Math.floor(Number(n)||0)));
export function normalizeTalents(raw,maxPoints=10){
 const entries=raw&&typeof raw==="object"?raw:{};
 let remaining=safeInt(maxPoints,10);
 const result={};
 for(const branch of TALENT_BRANCHES){
  const rank=Math.min(safeInt(entries[branch.id],branch.maxRank),remaining);
  result[branch.id]=rank;
  remaining-=rank;
 }
 return result;
}
export function earnedTalentPoints(dino){return Math.floor(growthPercent(dino)/10);}
export function spentTalentPoints(dino){return Object.values(normalizeTalents(dino?.talents)).reduce((a,b)=>a+b,0);}
export function availableTalentPoints(dino){return Math.max(0,earnedTalentPoints(dino)-spentTalentPoints(dino));}
export function talentBonuses(dino){
 const {ferocity,fortitude,instinct}=normalizeTalents(dino?.talents);
 return {attack:1+ferocity*.06+instinct*.03,hp:1+fortitude*.08+instinct*.03,regen:instinct*5};
}
export function talentRegen(dino,turn){return (Number(turn)+1)%4===0?talentBonuses(dino).regen:0;}
export function assignTalent(save,dinoId,branchId){
 const branch=TALENT_BRANCHES.find(x=>x.id===branchId);
 const dino=save?.dinos?.find(x=>x.id===dinoId);
 if(!branch)return {ok:false,reason:"Unknown talent."};
 if(!dino?.owned)return {ok:false,reason:"Recruit this dinosaur first."};
 const current=normalizeTalents(dino.talents);
 if(current[branchId]>=branch.maxRank)return {ok:false,reason:branch.name+" is already at rank "+branch.maxRank+"."};
 if(availableTalentPoints(dino)<1)return {ok:false,reason:"Grow 10% more to earn another talent point."};
 return {ok:true,branch,save:{...save,dinos:save.dinos.map(x=>x.id===dinoId?{...x,talents:{...current,[branchId]:current[branchId]+1}}:x)}};
}
export function normalizeMastery(raw,biomeIds){
 const source=raw&&typeof raw==="object"?raw:{};
 return Object.fromEntries(biomeIds.map(id=>{
  const record=source[id]&&typeof source[id]==="object"?source[id]:{};
  const claimedRaw=Array.isArray(record.claimed)?record.claimed:[];
  const claimed=record.version===2?
   [...new Set(claimedRaw.filter(value=>MASTERY_TIERS.some(t=>t.kills===value)))]:
   [...new Set(claimedRaw.flatMap(value=>{
    const legacyIndex=LEGACY_MASTERY_THRESHOLDS.indexOf(value);
    return legacyIndex>=0?[MASTERY_TIERS[legacyIndex].kills]:[];
   }))];
  return [id,{version:2,wins:safeInt(record.wins),claimed}];
 }));
}
export function recordMastery(save,biomeId,amount=1){
 if(typeof biomeId!=="string"||!save.mastery||!(biomeId in save.mastery)||!Number.isInteger(amount)||amount<1||amount>10)return save;
 const previous=save.mastery[biomeId];
 return {...save,mastery:{...save.mastery,[biomeId]:{...previous,wins:safeInt(previous.wins+amount)}}};
}
export function claimMastery(save,biomeId,threshold){
 const entry=save.mastery?.[biomeId],tier=MASTERY_TIERS.find(x=>x.kills===threshold);
 if(!entry||!tier)return {ok:false,reason:"Unknown biome mastery reward."};
 if(entry.wins<tier.kills)return {ok:false,reason:"Not enough victories in this biome yet."};
 if(entry.claimed.includes(tier.kills))return {ok:false,reason:"Mastery reward already claimed."};
 return {ok:true,reward:tier,save:{...save,bones:save.bones+tier.bones,essence:save.essence+tier.essence,shards:(save.shards||0)+tier.shards,mastery:{...save.mastery,[biomeId]:{...entry,claimed:[...entry.claimed,tier.kills]}}}};
}
export function normalizeTitans(raw,biomeIds){
 const source=raw&&typeof raw==="object"?raw:{},daily=source.lastWinDay&&typeof source.lastWinDay==="object"?source.lastWinDay:{};
 const clears=source.clears&&typeof source.clears==="object"?source.clears:{};
 return {attempts:safeInt(source.attempts),clears:Object.fromEntries(biomeIds.map(id=>[id,safeInt(clears[id])])),
  lastWinDay:Object.fromEntries(biomeIds.filter(id=>/^\d{4}-\d{2}-\d{2}$/.test(daily[id]||"")).map(id=>[id,daily[id]]))};
}
export function titanPowerBonus(titans){
 const defeated=Object.values(titans?.clears||{}).filter(x=>x>0).length;
 return 1+Math.min(15,defeated)*.01;
}
export function titanThreat(biomeIndex,encounters){
 const boss=encounters[biomeIndex*50+49];
 if(!boss)return 0;
 return Math.round(boss.power*1.1);
}
export const titanStaminaCost=biomeIndex=>12+Math.floor(Math.max(0,biomeIndex)/4)*3;
/** One personal titan victory per biome per AEST calendar day, not a multiplayer raid. */
export function challengeTitan(save,biomeIndex,packPower,biomes,encounters,now=Date.now()){
 if(missionPartyConflict(save))return {ok:false,reason:"A companion is away on a Sanctuary Mission. Collect or recall its team first."};
 if(!Number.isInteger(biomeIndex)||biomeIndex<0||biomeIndex>=biomes.length)return {ok:false,reason:"Unknown biome."};
 const biome=biomes[biomeIndex],endLevel=(biomeIndex+1)*50;
 if(save.stage<=endLevel)return {ok:false,reason:"Clear stage "+endLevel+" first."};
 const state=normalizeTitans(save.titans,biomes.map(x=>x.id));
 if(state.lastWinDay[biome.id]===todayKey(now))return {ok:false,reason:"Titan defeated today. Return after 00:00 AEST."};
 const cost=titanStaminaCost(biomeIndex);
 const stamina=spendStamina(save.stamina,cost,now);
 if(!stamina)return {ok:false,reason:"Requires "+cost+" stamina."};
 const threat=titanThreat(biomeIndex,encounters);
 const phases=[.75,1,1.15].map((m,i)=>({phase:i+1,threat:Math.round(threat*m)}));
 let cleared=0;
 for(const phase of phases){if(packPower<phase.threat)break;cleared++;}
 const victory=cleared===phases.length;
 const wasFirst=state.clears[biome.id]===0;
 const bones=victory?2500*(biomeIndex+1):Math.floor(400*(biomeIndex+1)*cleared/3);
 const essence=victory?3+biomeIndex*2:0;
 const shards=victory?4+biomeIndex+(wasFirst?8:0):0;
 const next={...save,stamina,bones:save.bones+bones,essence:save.essence+essence,shards:(save.shards||0)+shards,
  titans:{attempts:state.attempts+1,clears:{...state.clears,[biome.id]:state.clears[biome.id]+(victory?1:0)},
   lastWinDay:victory?{...state.lastWinDay,[biome.id]:todayKey(now)}:state.lastWinDay}};
 return {ok:true,victory,firstClear:victory&&wasFirst,phases,cleared,threat,cost,biome,reward:{bones,essence,shards},save:recordCompanionDeed(next,{kind:victory?'titans':null,sourceId:biome.id+':'+todayKey(now),target:biome.name,crew:save.formation||save.active,at:now})};
}
