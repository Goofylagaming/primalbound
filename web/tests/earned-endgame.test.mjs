import test from 'node:test';
import assert from 'node:assert/strict';
import {runEarnedProgression,runEarnedProgressionSession} from '../scripts/lib/earned-progression.mjs';
import {continueEarnedEndgame,EARNED_ENDGAME_POLICIES} from '../scripts/lib/earned-endgame.mjs';

test('campaign report stays compatible while generated state remains in memory',()=>{
 const options={target:20,maxBattles:100,seed:42},session=runEarnedProgressionSession(options);
 assert.deepEqual(session.report,runEarnedProgression(options));
 assert.equal(session.save.stage,session.report.cleared+1);
 assert.equal(session.save.bones,session.report.balances.bones);
 assert.ok(!('save'in session.report));
 const before=JSON.stringify(session.save),result=continueEarnedEndgame(session);
 assert.equal(result.stop,'campaign-incomplete');assert.deepEqual(result.initial,result.final);assert.deepEqual(result.actions,[]);assert.equal(JSON.stringify(session.save),before);
 assert.throws(()=>continueEarnedEndgame(session,{policy:'grant-everything'}),/Invalid/);
});

test('earned campaign team reaches real trials and proof gates without invented resources',()=>{
 const session=runEarnedProgressionSession({target:10000,maxBattles:25000,seed:3041712678}),before=JSON.stringify(session.save);
 assert.equal(session.report.stop,'target-cleared');
 assert.equal(session.report.balances.herbs,0,'Exercise the earned-supplies path rather than assuming the required herb exists');
 const rows=EARNED_ENDGAME_POLICIES.map(policy=>continueEarnedEndgame(session,{policy,seed:1}));
 assert.equal(JSON.stringify(session.save),before,'Comparison policies must not mutate their shared earned campaign');
 for(const row of rows){assert.equal(row.trialClears,5);assert.ok(row.battles.every(b=>b.victory));for(const key of['bones','essence','shards'])assert.equal(row.final[key],row.initial[key]+row.ledger[key]);assert.ok(!('save'in row));}
 const[natural,proof,maximum]=rows;
 assert.equal(natural.purchases.length,0);assert.equal(natural.frontierClears,1);assert.match(natural.stop,/125%/);assert.ok(natural.battles.every(b=>b.maxTotalGrowth===100));
 assert.equal(proof.frontierClears,5);assert.equal(proof.stop,'frontier-cleared');assert.equal(proof.purchases.reduce((sum,p)=>sum+p.to-p.from,0),25);assert.ok(proof.actions.some(a=>a.kind==='equip-earned-set'));assert.ok(proof.battles.every(b=>b.maxTotalGrowth<=125));
 assert.equal(maximum.frontierClears,5);assert.equal(maximum.stop,'frontier-cleared');assert.equal(maximum.purchases.reduce((sum,p)=>sum+p.to-p.from,0),300);assert.ok(maximum.battles.every(b=>b.maxTotalGrowth<=200));
 for(const row of[proof,maximum]){
  assert.equal(row.acquisition.hybrid.id,'hybrid-apex-chimera');assert.equal(row.acquisition.hybrid.cost.dna,8);assert.equal(row.acquisition.hybrid.naturalGrowthCost,544500);assert.equal(row.acquisition.researchInsightSpent,26);assert.equal(row.acquisition.primeTerritoryNodes,5);assert.ok(row.acquisition.surveys>0);
  assert.ok(session.save.genetics.dna['apex-chimera']>=8,'Actual campaign rewards already earned the required guardian DNA');assert.equal(row.actions.filter(a=>a.kind==='resolve-route-node'&&a.primeTerritory).length,5);assert.ok(row.actions.filter(a=>a.kind==='extract-route').reduce((sum,a)=>sum+a.insight,0)>=26);
  assert.ok(row.actions.some(a=>a.kind==='gather-route-supplies'&&(a.delta.herbs||0)>0));
  for(const key of Object.keys(row.ledger))assert.equal(row.ledger[key],row.actions.reduce((sum,a)=>sum+(a.delta?.[key]||0),0));
 }
});
