import test from 'node:test';
import assert from 'node:assert/strict';
import {balanceScenarios,preparedBalanceSave,campaignPreparation,runBalanceReport} from '../scripts/lib/endgame-balance.mjs';
import {gearDefinition} from '../src/equipment.js';
import {totalGrowthPercent} from '../src/growth.js';
import {unlockedPrimeGrowthCap} from '../src/primeTrialState.js';
test('balance preparations use cleared-stage gear, preserve caps and avoid circular Ancient relic rewards',()=>{
 for(const scenario of balanceScenarios()){
  const save=scenario.make();
  for(const id of save.formation){const dino=save.dinos.find(d=>d.id===id);assert.ok(dino.level<=100&&totalGrowthPercent(dino)<=200);assert.ok(dino.primeGrowth<=unlockedPrimeGrowthCap(save));}
  for(const uid of Object.values(save.inventory.equipped).flatMap(slots=>Object.values(slots))){const item=save.inventory.items.find(i=>i.uid===uid),gear=gearDefinition(item.baseId);assert.ok(gear.unlock<=save.stage-1,scenario.id+' cannot borrow future gear');assert.ok(!gear.ancientId,scenario.id+' cannot borrow an Ancient trophy relic');assert.ok(item.level<=10);}
 }
});
test('campaign preparation actually collects workshop upgrades and spends existing earned talent points',()=>{
 const save=preparedBalanceSave({stage:1000}),before=JSON.stringify(save),prepared=campaignPreparation(save);
 assert.equal(JSON.stringify(save),before);assert.equal(prepared.idle.claws,10);assert.equal(prepared.idle.guard,10);assert.equal(prepared.workshop.queue.length,0);assert.equal(prepared.campSkills.skills.crafting.actions,20);
 for(const id of prepared.active){const dino=prepared.dinos.find(d=>d.id===id);assert.equal(Object.values(dino.talents).reduce((a,b)=>a+b,0),10);assert.equal(totalGrowthPercent(dino),100);}
});
test('all 64 prepared scenarios resolve within existing caps, with baseline campaign comparisons retained',()=>{
 const report=runBalanceReport({seeds:20});assert.equal(report.scenarioCount,64);assert.equal(report.passed,true,JSON.stringify(report.rows.filter(row=>!row.passed)));
 assert.deepEqual(report.summary.map(row=>[row.group,row.scenarios]),[['campaign',19],['dungeon',30],['ancient',5],['trial',5],['frontier',5]]);
 assert.equal(report.campaignComparison.length,19);assert.ok(report.campaignComparison.every(row=>row.wins>=0&&row.wins<=20));assert.ok(report.rows.every(row=>row.maxTotalGrowth<=200&&row.rounds.max>0&&Number.isFinite(row.lowestFinalHealthPercent)));
});
test('balance reports are deterministic and reject unbounded or invalid seed requests',()=>{
 assert.deepEqual(runBalanceReport({seeds:1}),runBalanceReport({seeds:1}));
 for(const seeds of [0,101,NaN,Infinity,1.5,'20'])assert.throws(()=>runBalanceReport({seeds}),/Seed count/);
});
