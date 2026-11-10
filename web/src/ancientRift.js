import {encounters} from './game.js';
import {formationOrder} from './packPresets.js';
import {dungeonCrewSnapshot} from './dungeonRuns.js';
import {missionAwayIds} from './missionState.js';
import {createBattle,advanceBattle} from './combatV2.js';
import {trainingRandom} from './trainingGrounds.js';
import {weekStart} from './weeklyContractState.js';
import {riftRoutes,riftThreat,riftRouteReward,riftEventPerk,riftGuardian,RIFT_PERKS} from './ancientRiftRoutes.js';

const failure=reason=>({ok:false,reason});
const success=(save,ancientRift,extra={})=>({ok:true,save:{...save,ancientRift},...extra});
export const riftToken=run=>JSON.stringify([run?.id,run?.depth,run?.status,run?.perks]);

export function beginRift(save,now,seed){
 if(save.stage<=encounters.length)return failure('Clear Stage 10,000 to enter Ancient Rift.');
 if(save.ancientRift?.active)return failure('Finish or bank the current Rift run first.');
 if(!Number.isSafeInteger(now)||now<0||now>=8e15||!Number.isInteger(seed)||seed<0||seed>0xffffffff)return failure('The Rift seed or clock is unavailable.');
 const formation=formationOrder(save),away=missionAwayIds(save);
 const snapshot=dungeonCrewSnapshot({...save,formation});
 if(!snapshot||snapshot.crew.length!==3||snapshot.crew.some(id=>away.has(id)))return failure('Choose three available companions to enter the Rift.');
 const state=save.ancientRift??{next:1};
 const run={id:state.next,week:weekStart(now),seed,depth:0,heldBones:0,status:'route',perks:[],snapshot,health:null};
 return success(save,{...state,next:state.next+1,active:run});
}

export function enterRiftRoute(save,route,token){
 const state=save.ancientRift,run=state?.active;
 if(!run||run.status!=='route'||token!==riftToken(run)||!riftRoutes(run.seed,run.depth).includes(route))return failure('Choose a current Rift route.');
 if(run.depth>=1e6)return failure('The Rift record limit is reached. Bank this run.');
 const depth=run.depth+1;
 const next={...run,depth};
 if(route==='rest'){
  next.health=null;
 }else if(route==='fossil'){
  next.heldBones+=riftRouteReward(route,depth);
 }else if(route==='event'){
  next.perks=[...run.perks,riftEventPerk(run.seed,depth)].slice(-24);
 }else{
  const source=encounters[route==='guardian'?9999:9988];
  const guardian=route==='guardian'?riftGuardian(run.seed,depth):null;
  const encounter={...source,...(guardian?{enemy:guardian.name,riftGuardian:guardian}:{}),power:Math.round(source.power*riftThreat(depth,route))};
  try{
   let battle=createBattle(encounter,run.snapshot.party,run.snapshot.save);
   battle.units=battle.units.map((unit,index)=>({...unit,
    hp:Math.min(unit.max,run.health?.[index]??unit.max),
    attack:Math.round(unit.attack*(1+.08*run.perks.filter(perk=>perk==='fury').length)),
    positionBonus:{...unit.positionBonus,incoming:(unit.positionBonus?.incoming??0)+.035*run.perks.filter(perk=>perk==='ward').length},
    talentRegen:(unit.talentRegen??0)+Math.round(unit.max*.02*run.perks.filter(perk=>perk==='renewal').length),
   }));
   battle.heroHP=battle.units.reduce((total,unit)=>total+unit.hp,0);
   const random=trainingRandom((run.seed^Math.imul(depth,0x9e3779b1))>>>0);
   let warning=null,strike=null,strikeCount=0;
   while(!battle.ended&&battle.turn<120){
    battle=advanceBattle(battle,encounter,random);
    if(!guardian)continue;
    if(battle.telegraph)warning='Round '+battle.turn+': '+battle.telegraphLabel+' warned '+battle.telegraphLead+' round(s) ahead.';
    const event=battle.last?.mechanicEvent;
    if(event){
     strikeCount++;
     const damage=event.hits.map(hit=>battle.units.find(unit=>unit.id===hit.targetId)?.name+' '+hit.damage+' damage');
     strike='Round '+event.round+': '+event.name+(damage.length?' · '+damage.join(', '):'')+'.';
    }
   }
   const breakdown=guardian?[guardian.mechanic.name+' · Weak to '+guardian.weakness+' · Resists '+guardian.resistance+'.',warning,strike,strikeCount+' signature strikes.'].filter(Boolean):[];
   next.lastBattle={enemy:encounter.enemy,rounds:battle.turn,victory:battle.victory,feed:[...breakdown,...battle.feed.slice(breakdown.length-6)]
    .map(line=>line==='VICTORY — rewards collected!'?'VICTORY — Rift Bones held.':line)};
   next.health=battle.units.map(unit=>unit.hp);
   next.status=battle.victory?'perk':'defeated';
   if(battle.victory)next.heldBones+=riftRouteReward(route,depth);
   else next.depth=run.depth;
  }catch{return failure('This frozen pack could not fight. No Rift progress changed.');}
 }
 return success(save,{...state,active:next});
}

export function chooseRiftPerk(save,perk,token){
 const state=save.ancientRift,run=state?.active;
 if(!run||run.status!=='perk'||token!==riftToken(run)||!RIFT_PERKS.includes(perk))return failure('Choose a perk from the current Rift victory.');
 return success(save,{...state,active:{...run,status:'route',perks:[...run.perks,perk].slice(-24)}});
}

export function bankRift(save,token){
 const state=save.ancientRift,run=state?.active;
 if(!run||token!==riftToken(run))return failure('This Rift run was already settled or changed.');
 const bones=run.status==='defeated'?Math.floor(run.heldBones/2):run.heldBones;
 if(!Number.isSafeInteger(save.bones+bones))return failure('Your Rift rewards are still held. Make room in Bones first.');
 const weekly=state.weekly;
 const best=!weekly||weekly.week<run.week?{week:run.week,depth:run.depth}:weekly.week===run.week?{...weekly,depth:Math.max(weekly.depth,run.depth)}:weekly;
 return success({...save,bones:save.bones+bones},{...state,active:null,weekly:best,bestDepth:Math.max(state.bestDepth??weekly?.depth??0,run.depth)},{bones});
}
