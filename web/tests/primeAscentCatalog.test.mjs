import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';import {createBattle,advanceBattle} from '../src/combatV2.js';
import {PRIME_FRONTIER_HUNTS} from '../src/primeFrontier.js';import {ascentRandom} from '../src/primeAscentCheckpoint.js';
import {primeAscentEncounter} from '../src/primeAscentCatalog.js';import {ascentRankPrototype} from '../scripts/ascentRankPrototype.mjs';
test('Ascent identity isolates all ranks while preserving the calibrated combat',()=>{
 const save=newSave(1),party=save.dinos.filter(d=>d.owned);
 for(const hunt of PRIME_FRONTIER_HUNTS)for(const rank of ['initiate','veteran','apex']){
  const encounter=primeAscentEncounter(hunt.id,rank,encounters),prototype=ascentRankPrototype(hunt.id,rank,encounters);
  assert.equal(encounter.primeAscent.rank,rank);assert.equal(encounter.primeFrontier,undefined);assert.equal(encounter.primeAscent.id,`${hunt.id}/${rank}`);
  // Names differ for players; align presentation text solely for parity comparison.
  prototype.name=encounter.name;let actual=createBattle(encounter,party,save),expected=createBattle(prototype,party,save);
  assert.equal(actual.primeFrontierId,null);assert.equal(actual.primeAscentId,encounter.primeAscent.id);
  const a=ascentRandom(123),b=ascentRandom(123);
  const compare=()=>{const copy=structuredClone(actual);delete copy.primeAscentId;const ref={...expected,primeFrontierId:null};assert.deepEqual(copy,ref);assert.equal(a.state(),b.state());};compare();
  for(let i=0;i<20&&!actual.ended;i++){actual=advanceBattle(actual,encounter,()=>a.next());expected=advanceBattle(expected,prototype,()=>b.next());compare();}
 }
 assert.equal(primeAscentEncounter('bad','apex',encounters),null);
});

