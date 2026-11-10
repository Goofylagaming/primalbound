import test from 'node:test';
import assert from 'node:assert/strict';
import {biomes,encounters} from '../src/game.js';
import {BIOME_HAZARDS,BIOME_HAZARD_IDS} from '../src/biomeAdaptation.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {startOperationEncounter} from '../src/operationsController.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {preparedBalanceSave,campaignPreparation} from '../scripts/lib/endgame-balance.mjs';
const now=1794264000000;
function dispatched(biomeId=biomes[0].id){
 // Existing synthetic funded preparation, never a real player or natural-grind claim.
 const save=campaignPreparation(preparedBalanceSave({stage:1001,gearLevel:10}));
 save.idle.herbs=save.idle.stones=100;
 const review=operationReview(save,{typeId:'explore',modifierId:'biome-adaptation',biomeId,crew:save.formation,supply:'none'},{biomes,encounters,now});
 const result=dispatchOperation(save,review,now);assert.equal(result.ok,true,result.reason);return result.save;
}
for(const hazard of BIOME_HAZARDS)test(hazard.name+' uses its real frozen battle threat and settles only won cargo',()=>{
 const biomeId=Object.keys(BIOME_HAZARD_IDS).find(id=>BIOME_HAZARD_IDS[id]===hazard.id);
 let save=dispatched(biomeId);const op=structuredClone(save.operations.active),initialBones=save.bones;
 for(let i=0;i<op.nodes.length;i++){
  const started=startOperationNode(save,op.id);assert.equal(started.ok,true,started.reason);
  let battle=createBattle(started.encounter,started.snapshot.party,started.snapshot.save);
  assert.equal(battle.enemyPower,Math.max(1,Math.round(started.encounter.power*battle.difficulty.attackMultiplier)));
  while(!battle.ended&&battle.turn<120)battle=advanceBattle(battle,started.encounter,()=>.5);
  assert.equal(battle.ended,true);assert.equal(battle.victory,true);
  const resolved=resolveOperationNode(started.save,op.id,battle.victory,i,op.token);assert.equal(resolved.ok,true,resolved.reason);
  save=resolved.save;assert.equal(save.bones,initialBones);assert.equal(save.operations.active.cargo.length,i+1);
 }
 const result=extractOperation(save,op.id);assert.equal(result.ok,true,result.reason);
 assert.equal(result.rewards.bones,op.nodes.reduce((n,node)=>n+node.bones,0));
 assert.equal(result.save.bones,initialBones+result.rewards.bones);assert.equal(extractOperation(result.save,op.id).ok,false);
});
async function runController(change){
 const initial=dispatched();let current=initial,combat=null,message='',writes=0;const lock={current:false},preparing=[];
 await startOperationEncounter({id:initial.operations.active.id,save:initial,readSave:()=>current,combat:null,readCombat:()=>combat,
  battleStartLock:lock,setBattlePreparing:value=>preparing.push(value),setSave:update=>{writes++;current=update(current);},setCombat:value=>{combat=value;},setPaused:()=>{},showMessage:text=>{message=text;},
  loadCombatEngine:async()=>{const result=change(structuredClone(current));current=result.save;combat=result.combat||null;return {createBattle};}});
 assert.equal(lock.current,false);assert.deepEqual(preparing,[true,false]);return {initial,current,combat,message,writes};
}
test('biome receipt changes during lazy combat loading cannot start a stale battle',async()=>{
 const r=await runController(save=>{save.operations.active.biomeAdaptation.kitCounter=true;return {save};});
 assert.equal(r.writes,0);assert.equal(r.combat,null);assert.match(r.message,/changed/);assert.equal(r.current.operations.active.nodeStarted,false);
});
test('unrelated wallet accrual during lazy loading survives a valid frozen battle start',async()=>{
 const r=await runController(save=>{save.bones+=17;return {save};});
 assert.equal(r.writes,1);assert.equal(r.current.bones,r.initial.bones+17);assert.equal(r.current.operations.active.nodeStarted,true);
 assert.equal(r.combat.operationId,r.initial.operations.active.id);assert.equal(r.combat.enemyPower,Math.max(1,Math.round(r.initial.operations.active.nodes[0].encounter.power*r.combat.difficulty.attackMultiplier)));
});
test('another active battle during lazy loading prevents a second biome encounter',async()=>{
 const other={operationId:'another-run'};const r=await runController(save=>({save,combat:other}));
 assert.equal(r.writes,0);assert.equal(r.combat,other);assert.match(r.message,/changed/);assert.equal(r.current.operations.active.nodeStarted,false);
});
