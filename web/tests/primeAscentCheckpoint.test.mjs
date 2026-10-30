import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';import {createBattle} from '../src/combatV2.js';
import {readAscentCheckpoint,ascentRandom} from '../src/primeAscentCheckpoint.js';
const fixture=()=>{const save=newSave(1),encounter=structuredClone(encounters[49]);return {version:1,id:'ascent-1',family:'frontier-crown-of-ash',rank:'initiate',rng:123,encounter,battle:createBattle(encounter,save.dinos.filter(d=>d.owned),save)};};
test('checkpoint detaches frozen battle and survives JSON roundtrip',()=>{const raw=fixture(),result=readAscentCheckpoint(raw);assert.equal(result.ok,true);assert.deepEqual(result.checkpoint,JSON.parse(JSON.stringify(raw)));result.checkpoint.battle.units[0].hp=0;assert.notEqual(raw.battle.units[0].hp,0);});
test('malformed checkpoints reject without erasing the original',()=>{
 const mutations=[x=>x.version=2,x=>x.rng=-1,x=>x.rng=2**32,x=>x.rank='unknown',x=>x.battle.turn=601,x=>x.battle.enemyHP=NaN,x=>x.battle.enemyHP=x.battle.enemyMax+1,x=>x.battle.units[1].id=x.battle.units[0].id,x=>x.battle.heroHP=0,x=>x.battle.victory=true,x=>x.battle.units[0].position='rear',x=>x.extra=1];
 for(const mutate of mutations){const raw=fixture();mutate(raw);const before=structuredClone(raw);assert.equal(readAscentCheckpoint(raw).ok,false);assert.deepEqual(raw,before);}
 const cyclic=fixture();cyclic.encounter.self=cyclic;assert.equal(readAscentCheckpoint(cyclic).ok,false);
});
test('random stream resumes at the exact next draw and rejects coercion',()=>{for(const seed of [0,1,4294967295]){const first=ascentRandom(seed);for(let i=0;i<17;i++)first.next();const resumed=ascentRandom(first.state());for(let i=0;i<100;i++)assert.equal(resumed.next(),first.next());}for(const seed of ['1',-1,NaN,1.5,2**32])assert.throws(()=>ascentRandom(seed));});
