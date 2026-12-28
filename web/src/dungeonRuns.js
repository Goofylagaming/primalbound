import {creditFloor} from './worldCredits.js';
import {snapshotProgression} from './progressionPerkState.js';
import {recordCompanionDeed} from "./companionChronicle.js";
import {encounters as campaignEncounters} from "./game.js";
import {dungeonOf,dungeonFloors} from "./dungeonCatalog.js";
import {freshDungeons} from "./dungeonRunState.js";
import {missionPartyConflict,missionAwayIds} from "./missionState.js";
import {settleStamina,spendStamina} from "./progressionState.js";
import {rollDungeonLoot,awardGear,inventoryCapacity,gearDefinition} from "./equipment.js";
import {createBattle,packSynergies,formationSynergyFor} from "./combatV2.js";
import {EXPEDITION_MILESTONES,REGULAR_ENCOUNTER} from "./encounterMilestones.js";

export const DUNGEON_RECOVERY=.2;
const clone=value=>JSON.parse(JSON.stringify(value));
const hash=value=>{let h=2166136261;for(const c of value){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);};

export function dungeonCrewSnapshot(save){
 const crew=save.formation||save.active||[],party=crew.map(id=>save.dinos?.find(d=>d.id===id&&d.owned&&!d.retired));
 if(crew.length<1||crew.length>3||new Set(crew).size!==crew.length||party.some(d=>!d))return null;
 const equipped=Object.fromEntries(crew.map(id=>[id,save.inventory?.equipped?.[id]||{}]));
 const uids=new Set(Object.values(equipped).flatMap(slots=>Object.values(slots)));
 return clone({crew,party,save:{...snapshotProgression(save,crew),stage:save.stage,active:crew,formation:crew,inventory:{items:(save.inventory?.items||[]).filter(item=>uids.has(item.uid)),equipped},titans:save.titans,idle:{claws:save.idle?.claws||0,guard:save.idle?.guard||0},missions:{active:[]}}});
}
function reviewToken(save,id,snapshot){
 return hash(JSON.stringify({id,snapshot,stamina:save.stamina,nextId:save.dungeons?.nextId||1,clears:save.dungeons?.clears?.[id]||0}));
}

/** Fixed species and guardian mechanics; these encounters never award campaign loot. */
export function dungeonEncounters(dungeon,catalog=campaignEncounters){
 if(!dungeon)return [];
 return dungeonFloors(dungeon).map((floor,index)=>{
  const source=catalog[Math.max(0,dungeon.minStage-5+index)],boss=index===2||index===4;
  const rank=index===4?(dungeon.tier>=10?"tier-apex":dungeon.tier>=7?"biome-guardian":dungeon.tier>=4?"major-boss":"elite"):"elite";
  const milestone=boss?EXPEDITION_MILESTONES.find(x=>x.id===rank):REGULAR_ENCOUNTER;
  const veilstalker=index===4&&dungeon.id==="veilstalker-warrens";
  return {...source,power:Math.max(1,Math.round(floor.threat*.42)),boss,finalGuardian:index===4,milestone,
   name:`${dungeon.name} · Floor ${index+1}`,enemy:index===4?(veilstalker?"Veilstalker":"Guardian of "+dungeon.name):source.enemy,
   creature:veilstalker?"hybrid-apex-chimera":source.creature,
   mutation:veilstalker?{id:"dungeon-veilstalker",kind:"DUNGEON GUARDIAN",name:"Veilstalker",special:"camouflage",attackName:"Phantom Pounce"}:index===4?source.mutation:undefined,
   dungeon:{id:dungeon.id,floor:index+1},reward:0,essence:0,shards:0,firstClear:{bones:0,essence:0,shards:0}};
 });
}

export function reviewDungeonRun(save,id,now=Date.now(),random=Math.random){
 const dungeon=dungeonOf(id);if(!dungeon)return {ok:false,reason:"Unknown dungeon."};
 if(save.dungeons?.active)return {ok:false,reason:"Finish or retreat from your current dungeon first."};
 if(save.stage<dungeon.minStage)return {ok:false,reason:"Reach campaign stage "+dungeon.minStage+" to unlock."};
 if(missionPartyConflict(save))return {ok:false,reason:"An active companion must return from its Sanctuary Mission first."};
 const snapshot=dungeonCrewSnapshot(save);if(!snapshot)return {ok:false,reason:"Choose one to three owned companions in formation order."};
 if(snapshot.crew.some(id=>missionAwayIds(save).has(id)))return {ok:false,reason:"A selected companion must return from its Sanctuary Mission first."};
 if(settleStamina(save.stamina,now).value<dungeon.stamina)return {ok:false,reason:"Not enough stamina (requires "+dungeon.stamina+")."};
 const reward={bones:dungeon.bones,essence:dungeon.essence,shards:dungeon.shards+((save.dungeons?.clears?.[id]||0)>0?0:dungeon.firstClearShards)};
 return {ok:true,review:{dungeonId:id,token:reviewToken(save,id,snapshot),snapshot,encounters:dungeonEncounters(dungeon),reward,
  loot:rollDungeonLoot(dungeon,true,random,now,Math.max(0,save.stage-1))}};
}

/** Review is revalidated after loading actions; all random gear is already frozen. */
export function beginDungeonRun(save,planned,now=Date.now()){
 if(!planned?.ok||!planned.review)return {ok:false,reason:"Review the dungeon before entering."};
 const r=planned.review,dungeon=dungeonOf(r.dungeonId),snapshot=dungeonCrewSnapshot(save);
 if(!dungeon||!snapshot||r.token!==reviewToken(save,r.dungeonId,snapshot))return {ok:false,reason:"Your crew or save changed. Review the dungeon again."};
 if(save.dungeons?.active)return {ok:false,reason:"Finish or retreat from your current dungeon first."};
 if(missionPartyConflict(save)||snapshot.crew.some(id=>missionAwayIds(save).has(id)))return {ok:false,reason:"A selected companion must return from its Sanctuary Mission first."};
 const stamina=spendStamina(save.stamina,dungeon.stamina,now);if(!stamina)return {ok:false,reason:"Not enough stamina. Nothing changed."};
 const state={...freshDungeons(),...save.dungeons},serial=state.nextId;
 const run={id:`dungeon-${serial.toString(36)}-${Math.floor(now).toString(36)}-${r.token}`,dungeonId:dungeon.id,dungeonName:dungeon.name,
  crew:[...snapshot.crew],snapshot:clone(r.snapshot),encounters:clone(r.encounters),reward:{...r.reward},loot:clone(r.loot),
  health:null,cleared:0,status:"active",floorStarted:false,startedAt:now};
 return {ok:true,run,save:{...save,stamina,dungeons:{...state,runs:state.runs+1,nextId:serial+1,active:run,lastResult:null}}};
}

export function startDungeonFloor(save,id){
 const run=save.dungeons?.active;
 if(!run||run.id!==id||run.status!=="active"||run.floorStarted||run.cleared>=5)return {ok:false,reason:"This dungeon floor is not ready."};
 if(run.crew.some(member=>missionAwayIds(save).has(member)))return {ok:false,reason:"A dungeon crew member is away on a Sanctuary Mission. Collect or recall that mission before continuing."};
 return {ok:true,run,save:{...save,dungeons:{...save.dungeons,active:{...run,floorStarted:true}}}};
}

export function createDungeonBattle(run){
 const encounter=run.encounters[run.cleared],initial=createBattle(encounter,run.snapshot.party,run.snapshot.save);
 const units=initial.units.map(unit=>{const stored=run.health?.find(h=>h.id===unit.id);return {...unit,hp:stored?Math.max(0,Math.min(unit.max,stored.hp)):unit.hp};});
 const living=units.filter(u=>u.hp>0);if(!living.length)throw Error("No living dungeon crew remains. Retreat to collect cleared cargo.");
 return {...initial,units,heroHP:units.reduce((n,u)=>n+u.hp,0),synergies:packSynergies(living),formationSynergy:formationSynergyFor(living),
  dungeonRunId:run.id,dungeonFloor:run.cleared,dungeonEncounter:encounter,dungeonParty:run.snapshot.party,autoNext:null};
}

export function resolveDungeonFloor(save,id,floorIndex,battle){
 const run=save.dungeons?.active;
 if(!run||run.id!==id||!run.floorStarted||floorIndex!==run.cleared||!battle?.ended)return {ok:false,reason:"This dungeon result is stale. No progress changed."};
 if(!Array.isArray(battle.units)||battle.units.length!==run.crew.length||battle.units.some((u,i)=>u.id!==run.crew[i]||!Number.isFinite(u.hp)||!Number.isFinite(u.max)||u.max<=0))return {ok:false,reason:"Invalid dungeon crew result."};
 const won=battle.victory===true&&battle.enemyHP===0,cleared=run.cleared+(won?1:0),status=won?(cleared===5?"ready":"active"):"failed";
 const health=battle.units.map(u=>({id:u.id,max:u.max,hp:Math.max(0,Math.min(u.max,u.hp+(won&&cleared<5&&u.hp>0?Math.ceil(u.max*DUNGEON_RECOVERY):0)))}));
 return {ok:true,won,save:{...(won?creditFloor(save,run.dungeonId,cleared):save),dungeons:{...save.dungeons,best:{...save.dungeons.best,[run.dungeonId]:Math.max(cleared,save.dungeons.best?.[run.dungeonId]||0)},active:{...run,health,cleared,status,floorStarted:false}}}};
}

/** Full reward and frozen gear are collected atomically. Retreat grants Bones only. */
export function collectDungeonRun(save,id,now=Date.now()){
 const run=save.dungeons?.active;
 if(!run||run.id!==id||run.floorStarted)return {ok:false,reason:"Finish the current floor before collecting dungeon cargo."};
 const victory=run.status==="ready"&&run.cleared===5,loot=victory?run.loot:[];
 if(loot.some(item=>!gearDefinition(item.baseId)||(save.inventory?.items||[]).some(i=>i.uid===item.uid)))return {ok:false,reason:"Dungeon gear could not be collected safely. Keep this run and reload your save."};
 if((save.inventory?.items?.length||0)+loot.length>inventoryCapacity(save))return {ok:false,reason:`Free ${loot.length} gear slot before collecting this dungeon. Your rewards are still held.`};
 const reward=victory?{...run.reward}:{bones:Math.floor(run.reward.bones*(run.cleared/5)*.5),essence:0,shards:0};
 if(Object.entries(reward).some(([key,amount])=>!Number.isSafeInteger(save[key]??0)||(save[key]??0)<0||!Number.isSafeInteger((save[key]??0)+amount)))return {ok:false,reason:"Dungeon rewards cannot fit safely in your resource balances. Your run is still held."};
 const report={runId:id,dungeonId:run.dungeonId,dungeonName:run.dungeonName,victory,cleared:run.cleared,reward,loot:clone(loot),finishedAt:now};
 const next={...save,bones:save.bones+reward.bones,essence:save.essence+reward.essence,shards:(save.shards||0)+reward.shards,
  dungeons:{...save.dungeons,active:null,lastResult:report,clears:{...save.dungeons.clears,[run.dungeonId]:(save.dungeons.clears?.[run.dungeonId]||0)+(victory?1:0)}}};
 return {ok:true,report,save:recordCompanionDeed(awardGear(next,loot),{kind:victory?'dungeons':null,bonded:true,sourceId:run.id,target:run.dungeonName,crew:run.crew,at:now})};
}
