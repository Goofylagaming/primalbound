import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from "node:test";
import assert from "node:assert/strict";
import {spawnSync} from "node:child_process";
import {newSave,restore} from "../src/game.js";
import {DUNGEONS,dungeonOf} from "../src/dungeonCatalog.js";
import {DUNGEON_IDS} from "../src/dungeonIds.js";
import {reviewDungeonRun,beginDungeonRun,startDungeonFloor,createDungeonBattle,resolveDungeonFloor,collectDungeonRun,dungeonEncounters} from "../src/dungeonRuns.js";
import {EQUIPMENT,inventoryCapacity,gearDefinition,rollDungeonLoot} from "../src/equipment.js";
import {advanceBattle} from "../src/combatV2.js";
import {validateCloudSave} from "../../server/account-core.mjs";
import {startDungeonEncounter} from "../src/dungeonController.js";

const now=1793000000000,id=DUNGEONS[0].id;
function trained(stage=10){
 const save=newSave(now);save.stage=stage;save.formation=["tri","rex","raptor"];
 save.dinos=save.dinos.map(d=>({...d,level:100,atk:d.atk+594,hp:d.hp+3465}));return save;
}
function enter(save,dungeonId=id){const planned=reviewDungeonRun(save,dungeonId,now,()=>.5);assert.equal(planned.ok,true,planned.reason);const result=beginDungeonRun(save,planned,now);assert.equal(result.ok,true,result.reason);return result.save;}
function clear(save,health=null){
 const run=save.dungeons.active,started=startDungeonFloor(save,run.id);assert.equal(started.ok,true);
 const initial=createDungeonBattle(run),units=initial.units.map((u,i)=>({...u,hp:health?health[i]:u.hp}));
 const result=resolveDungeonFloor(started.save,run.id,run.cleared,{...initial,units,ended:true,victory:true,enemyHP:0});assert.equal(result.ok,true,result.reason);return result.save;
}
function ready(save){let next=enter(save);for(let i=0;i<5;i++)next=clear(next);return next;}

test("all thirty routes have five fixed, species-backed fights and guardian mechanics",()=>{
 assert.deepEqual(DUNGEON_IDS,DUNGEONS.map(d=>d.id));
 for(const dungeon of DUNGEONS){const route=dungeonEncounters(dungeon);assert.equal(route.length,5);assert.deepEqual(route.map(e=>e.boss),[false,false,true,false,true]);assert.ok(route.every(e=>e.creature&&e.power>0&&e.reward===0&&e.essence===0&&e.shards===0));assert.deepEqual(route,dungeonEncounters(dungeon));}
 const stalker=dungeonEncounters(dungeonOf("veilstalker-warrens")).at(-1);assert.equal(stalker.creature,"hybrid-apex-chimera");assert.equal(stalker.mutation.special,"camouflage");
});

test("format 14 migration preserves historical clears, resources and best floors",()=>{
 const old={...trained(5601),version:14,bones:731,shards:89,dungeons:{runs:2000006,clears:{[id]:2000002,unknown:9},best:{[id]:4,unknown:5}}},loaded=restore(old,now);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.equal(loaded.stage,5601);assert.equal(loaded.bones,731);assert.equal(loaded.shards,89);assert.equal(loaded.dungeons.runs,2000006);assert.equal(loaded.dungeons.clears[id],2000002);assert.equal(loaded.dungeons.best[id],4);assert.equal(loaded.dungeons.clears.unknown,undefined);assert.equal(loaded.dungeons.active,null);assert.equal(validateCloudSave(loaded),null);
});

test("entry rejects locks, away or duplicate crew, low stamina, stale equipment and duplicate dispatch",()=>{
 assert.equal(reviewDungeonRun(newSave(now),id,now).ok,false);
 const save=trained();assert.equal(reviewDungeonRun({...save,stamina:{value:1,updatedAt:now}},id,now).ok,false);
 assert.equal(reviewDungeonRun({...save,formation:["rex","rex"]},id,now).ok,false);
 assert.equal(reviewDungeonRun({...save,missions:{active:[{id:"mission-1",edition:1,missionId:"fernwood-foraging",members:["rex"],startedAt:now,readyAt:now+15*60000,bonus:0}]}},id,now).ok,false);
 const planned=reviewDungeonRun(save,id,now),changed={...save,inventory:{...save.inventory,equipped:{rex:{fang:save.inventory.items[0].uid}}}};
 assert.equal(beginDungeonRun(changed,planned,now).ok,false);
 const sent=beginDungeonRun(save,planned,now);assert.equal(sent.save.stamina.value,97);assert.equal(sent.save.dungeons.runs,1);assert.equal(sent.save.bones,save.bones);assert.equal(beginDungeonRun(sent.save,planned,now).ok,false);
});

test("frozen crew, gear, rewards and route survive later roster changes",()=>{
 const save=enter(trained()),run=save.dungeons.active,before=JSON.stringify(run);
 const changed={...save,stage:10001,formation:["raptor"],dinos:save.dinos.map(d=>({...d,atk:d.atk*100})),inventory:{items:[],equipped:{}}};
 assert.equal(JSON.stringify(changed.dungeons.active),before);assert.deepEqual(createDungeonBattle(changed.dungeons.active).units.map(u=>u.id),["tri","rex","raptor"]);
 assert.equal(createDungeonBattle(run).units[0].attack,createDungeonBattle(changed.dungeons.active).units[0].attack);
});

test("a frozen crew member sent on a mission later cannot fight until returning",()=>{
 const save=enter(trained()),mission={id:"mission-1",edition:1,missionId:"fernwood-foraging",members:["rex"],startedAt:now,readyAt:now+15*60000,bonus:0};
 const away={...save,active:["tri","raptor"],formation:["tri","raptor"],missions:{active:[mission]}};
 const result=startDungeonFloor(away,save.dungeons.active.id);assert.equal(result.ok,false);assert.match(result.reason,/Sanctuary Mission/);assert.equal(away.stamina.value,97);assert.equal(away.dungeons.active.floorStarted,false);
 assert.equal(startDungeonFloor({...away,missions:{active:[]}},save.dungeons.active.id).ok,true);
});

test("Health carries between floors, survivors rest by 20%, and downed roles stay down",()=>{
 const entered=enter(trained()),initial=createDungeonBattle(entered.dungeons.active),max=initial.units.map(u=>u.max);
 const advanced=clear(entered,[max[0]/2,0,max[2]]),run=advanced.dungeons.active;
 assert.equal(run.health[0].hp,Math.min(max[0],max[0]/2+Math.ceil(max[0]*.2)));assert.equal(run.health[1].hp,0);assert.equal(run.health[2].hp,max[2]);
 const next=createDungeonBattle(run);assert.equal(next.units[0].hp,run.health[0].hp);assert.equal(next.units[1].hp,0);assert.equal(next.synergies.some(s=>s.id==="pack"),false);
 assert.equal(advanced.stamina.value,97);assert.equal(advanced.bones,entered.bones);
});

test("duplicate and stale floor results cannot advance a run twice or mint rewards",()=>{
 const save=enter(trained()),run=save.dungeons.active,started=startDungeonFloor(save,run.id),battle=createDungeonBattle(run),won={...battle,ended:true,victory:true,enemyHP:0};
 assert.equal(startDungeonFloor(started.save,run.id).ok,false);assert.equal(resolveDungeonFloor(started.save,run.id,1,won).ok,false);assert.equal(resolveDungeonFloor(started.save,run.id,0,battle).ok,false);
 const first=resolveDungeonFloor(started.save,run.id,0,won);assert.equal(first.ok,true);assert.equal(resolveDungeonFloor(first.save,run.id,0,won).ok,false);assert.equal(first.save.stage,save.stage);assert.equal(first.save.wins,save.wins);assert.equal(first.save.bones,save.bones);assert.equal(first.save.dungeons.best[id],1);
});

test("retreat and defeat award consolation Bones only and never refund stamina",()=>{
 const save=clear(clear(enter(trained()))),run=save.dungeons.active,started=startDungeonFloor(save,run.id),battle=createDungeonBattle(run);
 const failed=resolveDungeonFloor(started.save,run.id,2,{...battle,units:battle.units.map(u=>({...u,hp:0})),ended:true,victory:false}).save;
 const result=collectDungeonRun(failed,run.id,now);assert.equal(result.report.victory,false);assert.deepEqual(result.report.reward,{bones:150,essence:0,shards:0});assert.deepEqual(result.report.loot,[]);assert.equal(result.save.stamina.value,97);assert.equal(result.save.dungeons.clears[id],0);assert.equal(collectDungeonRun(result.save,run.id,now).ok,false);
});

test("complete rewards and frozen gear collect once, with the first-clear shard bonus once",()=>{
 const source=trained(),runSave=ready(source),run=runSave.dungeons.active;
 assert.equal(runSave.bones,source.bones);assert.equal(runSave.shards,source.shards);assert.equal(runSave.dungeons.clears[id]||0,0);
 const result=collectDungeonRun(runSave,run.id,now);assert.equal(result.report.reward.shards,8);assert.equal(result.save.inventory.items.length,source.inventory.items.length+1);assert.equal(result.save.dungeons.clears[id],1);assert.equal(collectDungeonRun(result.save,run.id,now).ok,false);
 const replay=ready(result.save),second=collectDungeonRun(replay,replay.dungeons.active.id,now);assert.equal(second.report.reward.shards,3);assert.equal(second.save.dungeons.clears[id],2);assert.equal(second.save.stamina.value,94);
});

test("full storage and overflowing balances keep all cargo pending without a partial payout",()=>{
 const save=ready(trained()),run=save.dungeons.active,full={...save,inventory:{...save.inventory,items:Array.from({length:inventoryCapacity(save)},(_,i)=>({uid:"filled-"+i,baseId:"flint-fangs",level:1}))}};
 const before=JSON.stringify(full);assert.equal(collectDungeonRun(full,run.id,now).ok,false);assert.equal(JSON.stringify(full),before);
 const overflow={...save,bones:Number.MAX_SAFE_INTEGER};assert.equal(collectDungeonRun(overflow,run.id,now).ok,false);assert.equal(overflow.dungeons.active.id,run.id);
 assert.equal(collectDungeonRun({...full,inventory:{...full.inventory,items:full.inventory.items.slice(1)}},run.id,now).ok,true);
});

test("checkpoints resume after a separate-process reload; an unfinished fight becomes retreat-only",()=>{
 const checkpoint=clear(enter(trained())),json=JSON.stringify(checkpoint),moduleUrl=new URL('../src/game.js',import.meta.url).href;
 const script=`import{restore}from ${JSON.stringify(moduleUrl)};let raw='';for await(const chunk of process.stdin)raw+=chunk;console.log(JSON.stringify(restore(JSON.parse(raw),${now})));`;
 const child=spawnSync(process.execPath,['--input-type=module','-e',script],{input:json,encoding:'utf8'});assert.equal(child.status,0,child.stderr);const loaded=JSON.parse(child.stdout);
 assert.equal(loaded.dungeons.active.status,"active");assert.equal(loaded.dungeons.active.cleared,1);assert.deepEqual(loaded.dungeons.active.health,checkpoint.dungeons.active.health);assert.equal(startDungeonFloor(loaded,loaded.dungeons.active.id).ok,true);
 const started=startDungeonFloor(checkpoint,checkpoint.dungeons.active.id).save,interrupted=restore(JSON.parse(JSON.stringify(started)),now);
 assert.equal(interrupted.dungeons.active.status,"interrupted");assert.equal(startDungeonFloor(interrupted,interrupted.dungeons.active.id).ok,false);assert.equal(collectDungeonRun(interrupted,interrupted.dungeons.active.id,now).report.reward.bones,75);
 const final=ready(trained()),reloaded=restore(JSON.parse(JSON.stringify(final)),now);assert.equal(reloaded.dungeons.active.status,"ready");assert.equal(collectDungeonRun(reloaded,reloaded.dungeons.active.id,now).ok,true);
});

test("higher-tier dungeon gear matches its route and never exceeds cleared-stage gates",()=>{
 for(const dungeon of DUNGEONS){const loot=rollDungeonLoot(dungeon,true,()=>.5,now,dungeon.minStage-1);assert.equal(loot.length,1);const def=gearDefinition(loot[0].baseId);assert.ok(def.unlock<=dungeon.minStage-1);if(dungeon.tier>=2){assert.equal(def.expeditionTier,dungeon.tier);assert.equal(def.rarity,"Legendary");}}
});

test("loading combat cannot start a floor from a save that has since changed",async()=>{
 const save=enter(trained()),id=save.dungeons.active.id;let current=save,combat=null,message="",preparing=false;const lock={current:false};
 await startDungeonEncounter({id,save,readSave:()=>current,combat:null,battleStartLock:lock,setBattlePreparing:value=>{preparing=value;},setSave:()=>assert.fail("A stale launch must not change the save"),setCombat:value=>{combat=value;},setPaused:()=>{},loadCombatEngine:async()=>{current={...save,dungeons:{...save.dungeons,active:null}};},showMessage:value=>{message=value;}});
 assert.equal(combat,null);assert.equal(lock.current,false);assert.equal(preparing,false);assert.match(message,/changed/);
});

test("all thirty five-floor routes can be completed in actual combat within the existing growth cap",()=>{
 for(const dungeon of DUNGEONS){
  const save=newSave(now);save.stage=dungeon.minStage;const level=Math.min(100,Math.max(10,Math.ceil(dungeon.minStage/5)));
  save.formation=dungeon.minStage>=120?["tri","rex","spino"]:["tri","rex","raptor"];
  save.dinos=save.dinos.map(d=>({...d,owned:save.formation.includes(d.id)||d.owned,level,atk:d.atk+(level-1)*6,hp:d.hp+(level-1)*35,prime:level===100,primeGrowth:0}));
  for(const dinoId of save.formation){save.inventory.equipped[dinoId]={};for(const slot of ["fang","hide","relic"]){const eligible=EQUIPMENT.filter(g=>!g.setId&&!g.ancientId&&g.slot===slot&&g.unlock<=save.stage-1),gear=eligible.sort((a,b)=>(b.attack+b.hp*.1)-(a.attack+a.hp*.1))[0];const uid=dinoId+"-"+slot;save.inventory.items.push({uid,baseId:gear.id,level:dungeon.tier>=2?5:3});save.inventory.equipped[dinoId][slot]=uid;}}
  for(let seed=1;seed<=10;seed++){
   let current=enter(save,dungeon.id),randomSeed=seed;
   for(let floor=0;floor<5;floor++){const run=current.dungeons.active,started=startDungeonFloor(current,run.id);let battle=createDungeonBattle(run);while(!battle.ended&&battle.turn<80)battle=advanceBattle(battle,run.encounters[floor],()=>{randomSeed=(Math.imul(randomSeed,1664525)+1013904223)>>>0;return randomSeed/4294967296;});assert.equal(battle.victory,true,`${dungeon.name}, floor ${floor+1}, seed ${seed} must be beatable with prepared gear and no extra growth`);current=resolveDungeonFloor(started.save,run.id,floor,battle).save;}
   assert.equal(current.dungeons.active.status,"ready");
  }
 }
});

// New entry prices never reprice or replay an already-paid frozen expedition.
test("all 30 dungeon entries cost half the previous stamina, rounded up, without changing pending runs",()=>{
 const originalClock=Date.now;Date.now=()=>now;try{
 const previous=[5,8,10,12,15,18,...Array.from({length:24},(_,i)=>18+Math.floor(i*7/23))];
 assert.equal(DUNGEONS.length,30);
 for(const [index,dungeon] of DUNGEONS.entries()){
  assert.equal(dungeon.stamina,Math.ceil(previous[index]/2));
  const save={...trained(dungeon.minStage),stamina:{value:dungeon.stamina,updatedAt:now}};
  const planned=reviewDungeonRun(save,dungeon.id,now,()=>.5);assert.equal(planned.ok,true,planned.reason);
  const sent=beginDungeonRun(save,planned,now);assert.equal(sent.ok,true,sent.reason);assert.equal(sent.save.stamina.value,0);
  assert.equal(beginDungeonRun(sent.save,planned,now).ok,false);
  const loaded=restore(JSON.parse(JSON.stringify(sent.save)),now);
  assert.deepEqual(loaded.dungeons.active,sent.save.dungeons.active);assert.equal(loaded.stamina.value,0);
  assert.equal(reviewDungeonRun({...save,stamina:{value:dungeon.stamina-1,updatedAt:now}},dungeon.id,now).ok,false);
 }
 }finally{Date.now=originalClock;}
});
