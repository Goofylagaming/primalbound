import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';
import {freshAscentSession,readAscentSession} from '../src/primeAscentSessionState.js';
import {prepareAscentStart,applyAscentStart} from '../src/primeAscentSession.js';
const activeSession=async()=>{const save={...newSave(1),primeFrontier:31},state=freshAscentSession(),review=await prepareAscentStart(save,state,'frontier-crown-of-ash','initiate',123,encounters);assert.equal(review.ok,true);return applyAscentStart(save,state,review.token).state;};
test('missing legacy Ascent data restores empty and valid active data roundtrips detached',async()=>{
 assert.deepEqual(readAscentSession(undefined),{ok:true,state:freshAscentSession()});const state=await activeSession(),loaded=readAscentSession(JSON.parse(JSON.stringify(state)));assert.equal(loaded.ok,true);assert.deepEqual(loaded.state,state);loaded.state.active.battle.units[0].hp=0;assert.notEqual(state.active.battle.units[0].hp,0);
});
test('session restoration rejects orphaned, mismatched and unsupported data without changing it',async()=>{
 const state=await activeSession();
 for(const mutate of [s=>s.version=2,s=>s.nextId=1,s=>s.active=null,s=>s.origin=null,s=>s.origin.battle.turn=1,s=>s.origin.battle.heroHP--,s=>s.origin.id='ascent-other',s=>s.active.rank='veteran',s=>s.extra=true]){
  const raw=structuredClone(state);mutate(raw);const before=structuredClone(raw);assert.equal(readAscentSession(raw).ok,false);assert.deepEqual(raw,before);
 }
 for(const raw of [null,[],{}, {...freshAscentSession(),records:{version:2,clears:{}}}])assert.equal(readAscentSession(raw).ok,false);
});
