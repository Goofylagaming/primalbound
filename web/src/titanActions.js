import {retiredPartyConflict} from './retirementState.js';
import {recordCompanionDeed} from './companionChronicle.js';
import {missionPartyConflict} from './missionState.js';
import {spendStamina,todayKey} from './progressionState.js';
import {normalizeTitans,titanThreat,titanStaminaCost} from './legacySystems.js';
/** One personal titan victory per biome per AEST calendar day, not a multiplayer raid. */
export function challengeTitan(save,biomeIndex,packPower,biomes,encounters,now=Date.now()){
 if(retiredPartyConflict(save))return {ok:false,reason:'Return retired companions before starting this activity.'};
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
