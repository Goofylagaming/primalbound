import test from 'node:test';
import assert from 'node:assert/strict';
import {campaignGearPlan,campaignSweepFixture,runCampaignSweep} from '../scripts/lib/campaign-sweep.mjs';
import {EQUIPMENT} from '../src/equipment.js';
test('campaign sweep respects every ordinary unlock boundary and granted stage-one equipment',()=>{
 for(const stage of [1,2,10,11,55,56,80,81,100,101,125,126,155,156,190,191,220,221,1001,1002,1010,1011,1021,1031,9001,9002,10000]){const r=campaignSweepFixture(stage);assert.ok(r.gear.every(item=>stage===1||item.unlock<stage));assert.ok(r.gear.every(item=>item.sourceStage<stage));assert.ok(r.gear.every(item=>item.level<=10));assert.equal(r.save.dinos.some(d=>d.primeGrowth>0),false);if(stage===1)assert.ok(r.gear.every(item=>['flint-fangs','bark-plating','old-amber'].includes(item.id)));}
 assert.equal(campaignSweepFixture(1002).gear.some(item=>item.id.startsWith('tier-2-')),false);
});
test('once-only reward quantities cannot be cloned across the party before a repeatable source exists',()=>{
 const definitions=EQUIPMENT.filter(item=>['bone-claws','stone-shell','old-amber','tier-2-fang'].includes(item.id)),records=new Map(definitions.map(item=>[item.id,{repeatableFrom:item.id==='tier-2-fang'?Infinity:1,guaranteedStages:item.id==='tier-2-fang'?[1001]:[]}])),model={definitions,records};
 assert.equal(campaignGearPlan(1001,model).filter(item=>item.id==='tier-2-fang').length,0);assert.equal(campaignGearPlan(1002,model).filter(item=>item.id==='tier-2-fang').length,1);
 records.get('tier-2-fang').guaranteedStages.push(1002);assert.equal(campaignGearPlan(1003,model).filter(item=>item.id==='tier-2-fang').length,2);records.get('tier-2-fang').repeatableFrom=1003;assert.equal(campaignGearPlan(1004,model).filter(item=>item.id==='tier-2-fang').length,3);
});
test('campaign sweep counts all selected stages and seeds, preserves comparisons and is deterministic',()=>{
 const options={fromStage:995,toStage:1005,seeds:2},r=runCampaignSweep(options);assert.equal(r.stages,11);assert.equal(r.runs,22);assert.deepEqual(r.rows.map(row=>row.stage),Array.from({length:11},(_,i)=>995+i));assert.equal(r.tiers.reduce((n,t)=>n+t.runs,0),22);assert.equal(r.passed,r.preparedWins===22);assert.ok(r.rows.every(row=>Number.isInteger(row.comparisonWins)));assert.equal(r.fullCampaign,false);assert.deepEqual(runCampaignSweep(options),r);
});
test('campaign preparation and comparison caches do not contaminate earlier or later results',()=>{
 const full=runCampaignSweep({fromStage:998,toStage:1003,seeds:2}),single=runCampaignSweep({fromStage:1002,toStage:1002,seeds:2});assert.deepEqual(full.rows.find(row=>row.stage===1002),single.rows[0]);assert.equal(full.fixtureBands.some(b=>b.prepared===true),true);assert.equal(full.fixtureBands.some(b=>b.prepared===false),true);
 const solo=runCampaignSweep({fromStage:1,toStage:2,seeds:1,includeComparison:false});assert.equal(solo.rows[0].comparisonWins,undefined);assert.equal(solo.runs,2);
});
test('invalid sweep ranges and seeds cannot silently narrow or skip campaign coverage',()=>{
 for(const options of [{seeds:0},{seeds:101},{seeds:1.5},{fromStage:0},{toStage:10001},{fromStage:2,toStage:1},{fromStage:NaN},{includeComparison:'false'}])assert.throws(()=>runCampaignSweep(options));
});
test('the prepared lawful formation clears every campaign encounter across three deterministic seeds',()=>{
 const report=runCampaignSweep({seeds:3});assert.equal(report.fullCampaign,true);assert.equal(report.stages,10000);assert.equal(report.runs,30000);assert.equal(report.preparedWins,30000,JSON.stringify(report.rows.filter(row=>row.preparedWins<3)));assert.equal(report.tiers.length,10);assert.ok(report.tiers.every(t=>t.stages===1000&&t.runs===3000));assert.ok(report.rows.some(row=>row.comparisonWins<3),'Keep the deliberately stripped comparison and its losses visible.');
});
