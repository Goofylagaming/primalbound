import test from 'node:test';
import assert from 'node:assert/strict';
import {restore} from '../src/game.js';
import {encodeSave} from '../src/saveEncoding.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {SEASON_DURATION,explorationCalendar} from '../src/explorationCatalog.js';
import {seasonChallengePeriod} from '../src/seasonChallengeState.js';
import {reviewExploration,applyExploration} from '../src/explorationActions.js';
import {normalizeOperations} from '../src/operationState.js';
import {validateCloudSave,validateCloudSaveVersionTransition} from '../../server/account-core.mjs';
import {explorationTransitionProblem} from '../../server/exploration-transition.mjs';
import {SEASON_START as START,completed} from './helpers/season-challenge-fixtures.mjs';

const choice=index=>({kind:'season',index});
const challenge=time=>({kind:'challenge',cadence:'daily',period:seasonChallengePeriod('daily',time)});

test('three real milestone claims pay the existing rewards once and never auto-equip',()=>{
 let save=completed(18);
 const resources={bones:save.bones,essence:save.essence,shards:save.shards};
 assert.equal(save.operations.seasonRewards,undefined);
 assert.equal(save.operations.exploration.season.points,18);
 assert.equal(save.operations.exploration.season.claims,0);
 const expected=[['trail-seeker'],['trail-seeker','discovery-keeper'],['trail-seeker','discovery-keeper','season-zero-pathfinder']];
 const payouts=[{bones:200,essence:0,shards:1},{bones:600,essence:2,shards:2},{bones:1500,essence:5,shards:3}];
 for(let index=0;index<3;index++){
  const preview=reviewExploration(save,choice(index));
  assert.equal(preview.ok,true,preview.reason);
  const untouched=JSON.stringify(save);
  save={...save,bones:save.bones+11};
  const result=applyExploration(save,preview);
  assert.equal(result.ok,true,result.reason);
  assert.equal(JSON.stringify(JSON.parse(untouched)),untouched);
  assert.equal(result.save.bones,save.bones+payouts[index].bones);
  assert.equal(result.save.essence,save.essence+payouts[index].essence);
  assert.equal(result.save.shards,save.shards+payouts[index].shards);
  assert.deepEqual(result.save.operations.seasonRewards.earned,expected[index]);
  assert.equal(result.save.operations.seasonRewards.equipped,null);
  assert.equal(applyExploration(result.save,preview).ok,false);
  assert.deepEqual(save.operations.seasonRewards??null,JSON.parse(untouched).operations.seasonRewards??null);
  save=result.save;
 }
 assert.equal(save.bones,resources.bones+11*3+200+600+1500);
 assert.equal(save.essence,resources.essence+0+2+5);
 assert.equal(save.shards,resources.shards+1+2+3);
 const reloaded=restore(encodeSave(save),START+SEASON_DURATION+1);
 assert.equal(reloaded.version,SAVE_FORMAT_VERSION);
 assert.deepEqual(reloaded.operations.seasonRewards,save.operations.seasonRewards);
 assert.equal(reloaded.bones,save.bones);
 assert.equal(validateCloudSave(encodeSave(reloaded)),null);
 assert.deepEqual(normalizeOperations(reloaded.operations).seasonRewards,reloaded.operations.seasonRewards);
});

test('daily challenge rewards do not create season titles',()=>{
 const save=completed(3),result=applyExploration(save,reviewExploration(save,challenge(START)));
 assert.equal(result.ok,true,result.reason);
 assert.equal(result.save.operations.seasonRewards,undefined);
 assert.equal(result.save.bones,save.bones+300);
 assert.equal(result.save.operations.exploration.season.claims,0);
});

test('a format-34 claimed milestone upgrades without a second payout or auto-equip',()=>{
 let save=completed(9);
 const first=applyExploration(save,reviewExploration(save,choice(0)));
 const second=applyExploration(first.save,reviewExploration(first.save,choice(1)));
 const old=structuredClone(second.save);
 old.version=34;delete old.operations.seasonRewards;
 const before=JSON.stringify(old),loaded=restore(structuredClone(old),START);
 assert.equal(JSON.stringify(old),before);
 assert.equal(loaded.bones,old.bones);assert.equal(loaded.essence,old.essence);assert.equal(loaded.shards,old.shards);
 assert.deepEqual(loaded.operations.seasonRewards,{version:1,start:START,earned:['trail-seeker','discovery-keeper'],equipped:null});
 assert.equal(explorationTransitionProblem(old,loaded,START),null);
 assert.ok(validateCloudSaveVersionTransition(loaded,old));
 assert.equal(validateCloudSave(loaded),null);
 const closed=explorationCalendar(START+SEASON_DURATION+1000,START);
 assert.equal(reviewExploration(loaded,choice(0),closed).ok,false);
 assert.deepEqual(restore(loaded,closed.now).operations.seasonRewards,loaded.operations.seasonRewards);
});
