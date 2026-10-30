import test from 'node:test';
import assert from 'node:assert/strict';
import {runEarnedProgressionSession} from '../scripts/lib/earned-progression.mjs';
import {continueEarnedEndgameSession,continueEarnedEndgame} from '../scripts/lib/earned-endgame.mjs';
import {earnedCalibrationCohorts,simulateAscentCandidate} from '../scripts/lib/prime-ascent-calibration.mjs';
import {PRIME_FRONTIER_HUNTS} from '../src/primeFrontier.js';

const campaign=runEarnedProgressionSession({target:10000,maxBattles:25000,seed:3041712678}),earned=continueEarnedEndgameSession(campaign,{policy:'proof-only',seed:1});

test('calibration cohorts pay actual earned upgrades without granting items or mutating their source',()=>{
 assert.deepEqual(earned.report,continueEarnedEndgame(campaign,{policy:'proof-only',seed:1}));
 const before=JSON.stringify(earned.save),cohorts=earnedCalibrationCohorts(earned),originalIds=earned.save.inventory.items.map(i=>i.uid).sort();
 assert.equal(JSON.stringify(earned.save),before);assert.deepEqual(cohorts[0].save,earned.save);
 for(const cohort of cohorts){
  assert.deepEqual(cohort.save.inventory.items.map(i=>i.uid).sort(),originalIds);
  assert.ok(!('save'in cohort.summary));for(const key of Object.keys(cohort.summary.initial))assert.equal(cohort.summary.final[key],cohort.summary.initial[key]+cohort.summary.actions.reduce((sum,a)=>sum+(a.delta[key]||0),0));
  if(cohort.id!=='proof-125'){const growth=cohort.id==='trained-150'?150:cohort.id==='trained-175'?175:200;assert.ok(cohort.summary.members.every(m=>m.prime&&m.totalGrowth===growth));assert.equal(cohort.summary.final.essence,cohort.summary.initial.essence-10);}
 }
 assert.ok(cohorts.find(c=>c.id==='equipped-200').summary.members.every(m=>m.gear.length===3&&m.gear.every(i=>i.level===10)));
 assert.throws(()=>earnedCalibrationCohorts({report:{stop:'campaign-incomplete'}}),/Complete/);
});

test('prototype simulations expose warnings and signature strikes, retain losses/timeouts and change no content',()=>{
 const before=JSON.stringify(earned.save),catalog=JSON.stringify(PRIME_FRONTIER_HUNTS),id=PRIME_FRONTIER_HUNTS[0].id;
 const fight=simulateAscentCandidate(earned.save,id,{healthFactor:128,attackFactor:1},{seeds:3});
 assert.ok(fight.warnings>0);assert.ok(fight.signatureStrikes>0);assert.ok(fight.warnedSignatures>0);assert.ok(fight.enemyActionRounds>0);
 const timeout=simulateAscentCandidate(earned.save,id,{healthFactor:1000,attackFactor:1},{seeds:3,roundLimit:1});assert.equal(timeout.timeouts,3);assert.equal(timeout.wins,0);
 const defeat=simulateAscentCandidate(earned.save,id,{healthFactor:1000,attackFactor:10000},{seeds:3});assert.equal(defeat.wins,0);assert.equal(defeat.timeouts,0);assert.equal(defeat.minSurvivors,0);
 assert.equal(JSON.stringify(earned.save),before);assert.equal(JSON.stringify(PRIME_FRONTIER_HUNTS),catalog);
 assert.throws(()=>simulateAscentCandidate(earned.save,id,{healthFactor:NaN,attackFactor:1}),/Invalid/);
});
