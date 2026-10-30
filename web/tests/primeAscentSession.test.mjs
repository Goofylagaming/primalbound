import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';import {freshAscentSession,prepareAscentStart,applyAscentStart} from '../src/primeAscentSession.js';
const family='frontier-crown-of-ash',save=()=>({...newSave(1),primeFrontier:31});
test('reviewed Ascent start freezes party and spends nothing, then applies only once',async()=>{
 const s=save(),state=freshAscentSession(),before=structuredClone(s),review=await prepareAscentStart(s,state,family,'initiate',123,encounters);
 assert.equal(review.ok,true,review.reason);assert.equal(review.entryCost,0);assert.deepEqual(s,before);assert.equal(state.active,null);
 const started=applyAscentStart(s,state,review.token);assert.equal(started.ok,true);assert.equal(started.state.nextId,2);assert.equal(started.state.active.battle.primeAscentId,`${family}/initiate`);assert.deepEqual(started.state.active.battle.units.map(u=>u.id),s.formation);
 assert.equal(applyAscentStart(s,state,review.token).ok,false);assert.deepEqual(s,before);
 assert.equal((await prepareAscentStart(s,started.state,family,'initiate',1,encounters)).ok,false);
});
test('start rejects locked ranks, duplicate crew, bad randomness and stale reviews',async()=>{
 for(const [s,rank,seed] of [[{...save(),primeFrontier:0},'initiate',1],[save(),'apex',1],[{...save(),formation:['rex','rex']},'initiate',1],[save(),'initiate',-1]])assert.equal((await prepareAscentStart(s,freshAscentSession(),family,rank,seed,encounters)).ok,false);
 for(const mutate of [s=>s.bones++,s=>s.formation.reverse(),s=>s.dinos[0].level++]){
  const s=save(),state=freshAscentSession(),review=await prepareAscentStart(s,state,family,'initiate',1,encounters);assert.equal(review.ok,true);mutate(s);const before=structuredClone(s);assert.equal(applyAscentStart(s,state,review.token).ok,false);assert.deepEqual(s,before);assert.equal(state.active,null);
 }
});
test('save changes during asynchronous preparation invalidate start',async()=>{
 const s=save(),state=freshAscentSession(),pending=prepareAscentStart(s,state,family,'initiate',1,encounters);s.bones++;
 const review=await pending;assert.equal(review.ok,true);assert.equal(applyAscentStart(s,state,review.token).ok,false);assert.equal(state.active,null);
});

test('verified victory claims a trophy once; fabricated results and stale claims fail',async()=>{
 const {advanceAscentCheckpoint}=await import('../src/primeAscentCheckpoint.js');const {prepareAscentClaim,applyAscentClaim}=await import('../src/primeAscentSession.js');
 // Synthetic strong companions isolate transaction semantics, not balance.
 const s=save();s.dinos.filter(d=>d.owned).forEach(d=>{d.atk=1e12;d.hp=1e12;});const empty=freshAscentSession(),review=await prepareAscentStart(s,empty,family,'initiate',1,encounters);
 assert.equal(review.ok,true,review.reason);let state=applyAscentStart(s,empty,review.token).state;
 assert.equal((await prepareAscentClaim(state,encounters)).ok,false);
 state={...state,active:(await advanceAscentCheckpoint(state.active)).checkpoint};assert.equal(state.active.battle.victory,true);
 const bad=structuredClone(state);bad.active.rng=(bad.active.rng+1)>>>0;assert.equal((await prepareAscentClaim(bad,encounters)).ok,false);
 const claim=await prepareAscentClaim(state,encounters),race=await prepareAscentClaim(state,encounters);assert.equal(claim.ok,true,claim.reason);
 const done=applyAscentClaim(state,claim.token);assert.equal(done.ok,true);assert.equal(done.state.active,null);assert.equal(done.state.origin,null);assert.equal(done.state.records.clears[`${family}/initiate`].count,1);
 assert.equal(applyAscentClaim(done.state,claim.token).ok,false);assert.equal(applyAscentClaim(done.state,race.token).ok,false);assert.equal((await prepareAscentClaim(done.state,encounters)).ok,false);
 assert.equal((await prepareAscentStart(s,done.state,family,'veteran',2,encounters)).ok,true);
});

test('reviewed exits preserve earned records and award nothing for active, failed or unclaimed runs',async()=>{
 const {prepareAscentExit,applyAscentExit}=await import('../src/primeAscentSession.js');
 const s=save(),initial=freshAscentSession();initial.records.clears[`${family}/initiate`]={count:2,bestRounds:8,bestSurvivors:2};
 const start=await prepareAscentStart(s,initial,family,'veteran',123,encounters);assert.equal(start.ok,true);
 const active=applyAscentStart(s,initial,start.token).state;
 for(const outcome of ['active','defeat','timeout','victory']){
  // Exit intentionally discards the current run; it never treats flags as proof of rewards.
  const state=structuredClone(active);if(outcome==='defeat'){state.active.battle.ended=true;state.active.battle.victory=false;}if(outcome==='timeout')state.active.battle.turn=600;if(outcome==='victory'){state.active.battle.ended=true;state.active.battle.victory=true;}
  const before=structuredClone(state),review=prepareAscentExit(state);assert.equal(review.ok,true);assert.equal(review.unclaimedVictory,outcome==='victory');assert.deepEqual(state,before);
  const result=applyAscentExit(state,review.token);assert.equal(result.ok,true);assert.equal(result.state.active,null);assert.equal(result.state.origin,null);assert.deepEqual(result.state.records,initial.records);assert.equal(result.state.nextId,active.nextId);
  assert.equal(applyAscentExit(result.state,review.token).ok,false);assert.equal(prepareAscentExit(result.state).ok,false);
  assert.equal((await prepareAscentStart(s,result.state,family,'veteran',456,encounters)).ok,true);
 }
 const review=prepareAscentExit(active),changed=structuredClone(active);changed.active.rng++;assert.equal(applyAscentExit(changed,review.token).ok,false);assert.notEqual(changed.active,null);
});
