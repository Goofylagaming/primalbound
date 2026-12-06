import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters} from '../src/game.js';
import {ANCIENT_RELICS,ANCIENT_RELIC_RECIPES} from '../src/ancientRelics.js';
import {RECIPES,craftingQuote,startCrafting,collectCrafting,cancelCrafting} from '../src/crafting.js';
import {craftingPlan,recipeBook} from '../src/workshopPlanner.js';
import {xpForLevel} from '../src/campSkills.js';
import {gearDefinition,equipmentStats,rollEncounterLoot,rollDungeonLoot} from '../src/equipment.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {ANCIENT_HUNTS} from '../src/ancientHuntCatalog.js';
import {ancientAction} from '../src/ancientHuntController.js';
const now=Date.now();
function rich(){const save=newSave(now);save.stage=10001;save.bones=10000000;save.idle.herbs=10000;save.idle.stones=10000;save.campSkills.skills.crafting.xp=xpForLevel(50);save.researchArchive={insight:1000,projects:{biology:1}};for(const record of Object.values(save.ancientHunts.records))record.clears=1;return save;}
function isolatedRelic(effect,turn=0){const s=newSave(now);s.active=['rex'];s.formation=['rex'];s.inventory={items:[{uid:'relic',baseId:'ancient-'+effect+'-relic',level:1}],equipped:{rex:{relic:'relic'}}};const e={...encounters[9],power:200},initial=createBattle(e,[s.dinos.find(d=>d.id==='rex')],s),unit={...initial.units[0],hp:300,max:1000,attack:100,skill:'',positionBonus:null};return {e,b:{...initial,units:[unit],heroHP:300,heroMax:1000,enemyHP:1e9,enemyMax:1e9,enemyPower:200,turn,synergies:[],formationSynergy:null},control:{...initial,units:[{...unit,ancientRelic:undefined}],heroHP:300,heroMax:1000,enemyHP:1e9,enemyMax:1e9,enemyPower:200,turn,synergies:[],formationSynergy:null}};}
test('all five relic blueprints are gated by collected Ancient clears and cleared campaign stages',()=>{
 assert.equal(ANCIENT_RELICS.length,5);assert.equal(RECIPES.length,27);
 for(const r of ANCIENT_RELIC_RECIPES){const s=rich();s.ancientHunts.records[r.ancientId].clears=0;assert.equal(craftingQuote(s,r.id,1,now).ok,false);assert.equal(recipeBook(s).find(row=>row.recipe.id===r.id).unlocked,false);s.ancientHunts.records[r.ancientId].clears=1;s.stage=r.stage;assert.equal(craftingQuote(s,r.id,1,now).ok,false);s.stage=r.stage+1;assert.equal(craftingQuote(s,r.id,1,now).ok,true,r.id);assert.equal(gearDefinition(r.gear).setId,undefined);}
});
test('every new batch reserves and refunds Insight with all other materials exactly once',()=>{
 for(const recipe of RECIPES.filter(r=>r.cost.insight))for(const quantity of [1,5,10]){
  const s=rich(),start=startCrafting(s,recipe.id,quantity,now);assert.equal(start.ok,true,start.reason);assert.equal(start.save.researchArchive.insight,s.researchArchive.insight-recipe.cost.insight*quantity);
  const refunded=cancelCrafting(start.save,start.job.id,now+1);assert.equal(refunded.ok,true);assert.equal(refunded.save.researchArchive.insight,s.researchArchive.insight);assert.equal(refunded.save.bones,s.bones);assert.deepEqual(refunded.save.idle,s.idle);assert.equal(cancelCrafting(refunded.save,start.job.id,now+1).ok,false);
  const loaded=restore(structuredClone(start.save),now),collected=collectCrafting(loaded,start.job.id,start.job.readyAt);assert.equal(collected.ok,true,collected.reason);assert.equal(collected.save.researchArchive.insight,start.save.researchArchive.insight);assert.equal(collectCrafting(collected.save,start.job.id,start.job.readyAt).ok,false);
  if(recipe.gear)assert.equal(collected.save.inventory.items.filter(item=>item.baseId===recipe.gear).length,quantity);else assert.equal(collected.save.workshop.tonics,quantity);
 }
});
test('missing Insight and overflowing refunds preserve resources and queued jobs',()=>{
 const s=rich();s.researchArchive.insight=0;const before=JSON.stringify(s);assert.equal(startCrafting(s,'archive-tonic',1,now).ok,false);assert.equal(JSON.stringify(s),before);
 const start=startCrafting(rich(),'archive-tonic',1,now),full={...start.save,researchArchive:{...start.save.researchArchive,insight:999999}},snapshot=JSON.stringify(full);assert.equal(cancelCrafting(full,start.job.id).ok,false);assert.equal(JSON.stringify(full),snapshot);
 const plan=craftingPlan(s,'archive-tonic',1,now);const insight=plan.materials.find(m=>m.id==='insight');assert.equal(insight.missing,2);assert.equal(insight.source,null);assert.equal(plan.materialReady,false);
});
test('blueprint relics are excluded from ordinary campaign and dungeon loot',()=>{
 const e={...encounters[9999],boss:true,mutation:undefined};for(let i=0;i<100;i++){for(const item of rollEncounterLoot(e,1,()=>i/100,now))assert.equal(Boolean(gearDefinition(item.baseId).ancientId),false);for(const item of rollDungeonLoot({minStage:10000,tier:10},true,()=>i/100,now,10000))assert.equal(Boolean(gearDefinition(item.baseId).ancientId),false);}
});
test('relic metadata appears only when actually equipped and does not alter other equipment slots',()=>{
 const s=rich();assert.equal(equipmentStats('rex',s.inventory).ancientRelic,undefined);s.inventory.items.push({uid:'moss',baseId:'ancient-moss-relic',level:1});assert.equal(equipmentStats('rex',s.inventory).ancientRelic,undefined);s.inventory.equipped.rex.relic='moss';assert.equal(equipmentStats('rex',s.inventory).ancientRelic,'moss');
});
test('Moss heals only living wounded units; Ash and Rift damage windows affect real combat',()=>{
 const moss=isolatedRelic('moss',3);const healed=advanceBattle(moss.b,moss.e,()=>.5),plain=advanceBattle(moss.control,moss.e,()=>.5);assert.equal(healed.last.heal-plain.last.heal,25);
 for(const effect of ['ash','rift']){const run=isolatedRelic(effect);run.b.telegraph=run.control.telegraph=true;run.b.bossPhase=run.control.bossPhase='ENRAGED';assert.ok(advanceBattle(run.b,run.e,()=>.5).last.damage>advanceBattle(run.control,run.e,()=>.5).last.damage);}
});
test('Tidal survival and Storm warning timing affect the live battle engine',()=>{
 const tide=isolatedRelic('tidal');assert.ok(advanceBattle(tide.b,tide.e,()=>.5).last.reply<advanceBattle(tide.control,tide.e,()=>.5).last.reply);
 const storm=isolatedRelic('storm',1);storm.e={...storm.e,milestone:{id:'mini-boss'}};assert.equal(advanceBattle(storm.b,storm.e,()=>.5).telegraph,true);assert.equal(advanceBattle(storm.control,storm.e,()=>.5).telegraph,false);
});
test('a stale hunt cannot launch combat after asynchronous engine loading',async()=>{
 const state={ancientHunts:{active:{id:'ancient-1',status:'prepared'}}};let current=state,locked={current:false},preparing=false,combat=null,message='';
 await ancientAction({action:{type:'fight',id:'ancient-1'},readSave:()=>current,combat:null,battleStartLock:locked,setBattlePreparing:v=>{preparing=v;},setSave:()=>assert.fail('A stale hunt cannot alter the save'),setCombat:v=>{combat=v;},setPaused:()=>{},loadCombatEngine:async()=>{current={ancientHunts:{active:null}};},showMessage:v=>{message=v;}});
 assert.equal(combat,null);assert.equal(locked.current,false);assert.equal(preparing,false);assert.match(message,/not ready/);
});
