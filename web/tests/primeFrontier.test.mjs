import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore,encounters} from "../src/game.js";
import {PRIME_TRIALS,freshPrimeTrials} from "../src/primeTrials.js";
import {PRIME_FRONTIER_HUNTS,beginPrimeFrontier,completePrimeFrontier,preparePrimeFrontier,primeFrontierBoard,primeFrontierEncounter,launchPrimeFrontierHunt} from "../src/primeFrontier.js";
import {normalizeOperations} from "../src/operationState.js";
import {createBattle,advanceBattle} from "../src/combatV2.js";
import {SET_EQUIPMENT} from "../src/equipmentSets.js";
import {HYBRID_SPECIES} from "../src/genetics.js";

const now=Date.UTC(2026,9,22,1);
const clearedTrials=()=>({ ...freshPrimeTrials(now),clears:Object.fromEntries(PRIME_TRIALS.map(trial=>[trial.id,1])) });
function frontierSave(){
 const save={...newSave(now),stage:encounters.length+1,primeTrials:clearedTrials()};
 const rex=save.dinos.find(d=>d.id==="rex");Object.assign(rex,{owned:true,level:100,prime:true,primeGrowth:0});
 return save;
}
function equipSet(save){
 const pieces=SET_EQUIPMENT.filter(item=>item.setId==="twinfang"&&item.expeditionTier===10);
 for(const [index,item] of pieces.entries())save.inventory.items.push({uid:"frontier-set-"+index,baseId:item.id,level:1,obtainedAt:now});
 save.inventory.equipped.rex={fang:"frontier-set-0",hide:"frontier-set-1",relic:"frontier-set-2"};
}
function addActiveHybrid(save){
 const hybrid=HYBRID_SPECIES[1],dino=save.dinos.find(d=>d.id===hybrid.id);
 Object.assign(dino,{owned:true,level:100});save.active=["rex","tri",hybrid.id];save.formation=["rex","tri",hybrid.id];
}
function routeReady(save){save.operations.primeTerritoryAncientTrailClears=1;}

test("format 12 migration preserves campaign and Prime Trials while initializing Frontier records",()=>{
 const old={...frontierSave(),version:12,bones:765432};delete old.primeFrontier;delete old.operations.primeTerritoryAncientTrailClears;
 const loaded=restore(old,now);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.equal(loaded.stage,encounters.length+1);assert.equal(loaded.bones,765432);
 assert.equal(loaded.primeTrials.clears[PRIME_TRIALS[4].id],1);
 assert.equal(loaded.primeFrontier,0);
 assert.equal(normalizeOperations(loaded.operations).primeTerritoryAncientTrailClears,0);
 assert.deepEqual(old.primeFrontier,undefined);
});

test("the Frontier stays locked before campaign clear and all five Prime Trial ranks",()=>{
 const save={...newSave(now),stage:encounters.length+1},locked=primeFrontierBoard(save,encounters,now);
 assert.equal(locked.available,false);assert.ok(locked.hunts.every(hunt=>!hunt.unlocked));
 assert.match(preparePrimeFrontier(save,PRIME_FRONTIER_HUNTS[0].id,encounters,now).reason,/all five Prime Trial ranks/i);
 save.stage=encounters.length;
 assert.match(primeFrontierBoard(save,encounters,now).hunts[0].reason,/stage 10,000/i);
});

test("Hunt entry proofs cover Prime Growth, a complete set, any hybrid and Prime Territory",()=>{
 const save=frontierSave();
 let board=primeFrontierBoard(save,encounters,now);
 assert.equal(board.hunts[0].unlocked,true);
 assert.equal(board.hunts[1].proofMet,false);
 assert.equal(board.hunts[2].proofMet,false);
 assert.equal(board.hunts[3].proofMet,false);
 assert.equal(board.hunts[4].proofMet,false);
 save.dinos.find(d=>d.id==="rex").primeGrowth=25;
 assert.equal(primeFrontierBoard(save,encounters,now).hunts[1].proofMet,true);
 equipSet(save);assert.equal(primeFrontierBoard(save,encounters,now).hunts[2].proofMet,true);
 addActiveHybrid(save);assert.equal(primeFrontierBoard(save,encounters,now).hunts[3].proofMet,true);
 routeReady(save);assert.equal(primeFrontierBoard(save,encounters,now).hunts[4].proofMet,true);
});

test("starting a Hunt spends only its stamina and blocked entries change nothing",()=>{
 const save=frontierSave(),locked=beginPrimeFrontier(save,PRIME_FRONTIER_HUNTS[1].id,encounters,now);
 assert.equal(locked.ok,false);assert.equal(locked.save,undefined);assert.equal(save.stamina.value,100);
 const started=beginPrimeFrontier(save,PRIME_FRONTIER_HUNTS[0].id,encounters,now);
 assert.equal(started.ok,true);assert.equal(started.save.stamina.value,100-PRIME_FRONTIER_HUNTS[0].stamina);
 assert.equal(save.stamina.value,100);assert.equal(started.save.stage,save.stage);
});

test("Frontier encounters use distinct advanced Guardian mechanics without Prime Trial rewards",()=>{
 const save=frontierSave(),hunt=PRIME_FRONTIER_HUNTS[0],encounter=primeFrontierEncounter(hunt.id,encounters);
 assert.equal(encounter.primeFrontier.id,hunt.id);assert.equal(encounter.primeTrial,undefined);
 const battle=createBattle(encounter,save.dinos.filter(d=>save.active.includes(d.id)),save);
 assert.equal(battle.primeFrontierId,hunt.id);assert.equal(battle.primeTrialId,null);
 assert.equal(battle.mechanic.name,hunt.mechanic.name);
 const round=advanceBattle({...battle,turn:hunt.mechanic.period-1,enemyHP:battle.enemyMax*100},encounter,()=>.5);
 assert.ok(round.feed.some(line=>line.includes(hunt.mechanic.name)));
});

test("five Frontier trophies pay once; replay clears cannot duplicate DNA or other rewards",()=>{
 const save=frontierSave();
 save.dinos.find(d=>d.id==="rex").primeGrowth=25;equipSet(save);addActiveHybrid(save);routeReady(save);
 const dnaBefore={...save.genetics.dna};let current=save;
 for(const hunt of PRIME_FRONTIER_HUNTS){
  const result=completePrimeFrontier(current,hunt.id,encounters,now);
  assert.equal(result.ok,true);assert.equal(result.firstClear,true);assert.deepEqual(result.reward,hunt.firstReward);current=result.save;
 }
 assert.equal(primeFrontierBoard(current,encounters,now).cleared,PRIME_FRONTIER_HUNTS.length);
 const replay=completePrimeFrontier(current,PRIME_FRONTIER_HUNTS[0].id,encounters,now);
 assert.equal(replay.ok,true);assert.equal(replay.firstClear,false);assert.deepEqual(replay.reward,{bones:0,essence:0,shards:0});
 assert.deepEqual(replay.save.genetics.dna,dnaBefore);
 assert.equal(replay.save.bones,current.bones);assert.equal(replay.save.essence,current.essence);assert.equal(replay.save.shards,current.shards);
});

test("Frontier first-fight launch warms the shared engine before combat and locks duplicate starts",async()=>{
 const original=frontierSave(),lock={current:false};let current=original,battle,preparing=false,loads=0,ready=false,release;
 const engine=new Promise(resolve=>release=resolve),messages=[];
 const options={id:PRIME_FRONTIER_HUNTS[0].id,save:original,encounters,party:original.dinos.filter(d=>original.active.includes(d.id)),lock,
  setBattlePreparing:value=>preparing=value,setSave:update=>current=update(current),setCombat:value=>{assert.equal(ready,true);battle=value;},setPaused:value=>assert.equal(value,false),showMessage:value=>messages.push(value),
  loadCombatEngine:()=>{loads++;return engine.then(value=>{ready=true;return value;});}};
 const pending=launchPrimeFrontierHunt(options);assert.equal(lock.current,true);assert.equal(preparing,true);
 await launchPrimeFrontierHunt(options);assert.equal(loads,1);assert.equal(current,original);assert.equal(battle,undefined);
 release({createBattle});await pending;
 assert.equal(current.stamina.value,100-PRIME_FRONTIER_HUNTS[0].stamina);assert.equal(battle.primeFrontierId,PRIME_FRONTIER_HUNTS[0].id);
 assert.equal(advanceBattle(battle,battle.primeFrontierEncounter,()=>.5).turn,1);assert.equal(lock.current,false);assert.equal(preparing,false);assert.deepEqual(messages,[]);
});
test("Frontier shared engine loading failure spends nothing and releases the start lock",async()=>{
 const original=frontierSave(),lock={current:false};let preparing=false,message;
 await launchPrimeFrontierHunt({id:PRIME_FRONTIER_HUNTS[0].id,save:original,encounters,party:original.dinos.filter(d=>original.active.includes(d.id)),lock,
  setBattlePreparing:value=>preparing=value,setSave:()=>assert.fail('No stamina or save write on loader failure'),setCombat:()=>assert.fail('No battle without engine'),setPaused:()=>assert.fail('No pause change'),showMessage:value=>message=value,
  loadCombatEngine:async()=>{throw Error('Engine temporarily unavailable');}});
 assert.equal(message,'Engine temporarily unavailable');assert.equal(lock.current,false);assert.equal(preparing,false);assert.equal(original.stamina.value,100);
});
