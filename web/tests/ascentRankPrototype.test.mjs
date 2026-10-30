import test from 'node:test';import assert from 'node:assert/strict';
import {encounters,newSave} from '../src/game.js';
import {PRIME_FRONTIER_HUNTS,primeFrontierEncounter,completePrimeFrontier} from '../src/primeFrontier.js';
import {ascentRankPrototype} from '../scripts/ascentRankPrototype.mjs';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {ascentRandom} from '../src/primeAscentCheckpoint.js';
test('fifteen research ranks preserve family targeting and cannot claim Frontier rewards',()=>{
 const ids=new Set();for(const family of PRIME_FRONTIER_HUNTS){
  const before=primeFrontierEncounter(family.id,encounters),ranks=['initiate','veteran','apex'].map(rank=>ascentRankPrototype(family.id,rank,encounters));
  assert.equal(ranks[0].mutation,undefined);assert.deepEqual(ranks[1].mutation,before.mutation);assert.deepEqual(ranks[2].mutation,before.mutation);
  assert.equal(ranks[0].primeFrontier.mechanic.period,before.primeFrontier.mechanic.period);assert.equal(ranks[2].primeFrontier.mechanic.period,Math.max(2,before.primeFrontier.mechanic.period-1));
  for(const encounter of ranks){ids.add(encounter.primeFrontier.id);assert.equal(encounter.primeFrontier.mechanic.pattern,before.primeFrontier.mechanic.pattern);assert.equal(completePrimeFrontier(newSave(1),encounter.primeFrontier.id,encounters,1).ok,false);}
  assert.deepEqual(primeFrontierEncounter(family.id,encounters),before);
 }assert.equal(ids.size,15);assert.equal(ascentRankPrototype('missing','initiate',encounters),null);
});
test('each research rank produces its signature under the real engine',()=>{
 for(const family of PRIME_FRONTIER_HUNTS)for(const rank of ['initiate','veteran','apex']){
  const save=newSave(1),encounter=ascentRankPrototype(family.id,rank,encounters);let battle=createBattle(encounter,save.dinos.filter(d=>d.owned),save),seen=false;
  // Durable synthetic units check execution only, not earned difficulty.
  battle.units.forEach(u=>{u.hp=1000000;u.max=1000000;u.attack=50;});Object.assign(battle,{heroHP:3000000,heroMax:3000000,enemyHP:10000000,enemyMax:10000000,enemyPower:100});const rng=ascentRandom(123);
  for(let n=0;n<12&&!battle.ended;n++){battle=advanceBattle(battle,encounter,()=>rng.next());if(battle.last?.mechanicEvent)seen=true;}
  assert.equal(seen,true,`${family.id}/${rank}`);
 }
});
