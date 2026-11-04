import test from 'node:test';import assert from 'node:assert/strict';import{readFileSync}from'node:fs';
import{advanceBattle}from'../src/combatV2.js';import{ascentRandom}from'../src/primeAscentCheckpoint.js';
// Earned campaign 3668339987, paid Tenontosaurus substitution, Territory Apex seed 5, before round 9.
const fixture=JSON.parse(readFileSync(new URL('./fixtures/ascent-stunned-warning.json',import.meta.url)));
test('stunning an Ascent guardian does not hide its next-round signature warning',()=>{
 const rng=ascentRandom(fixture.rng),warn=advanceBattle(fixture.battle,fixture.encounter,()=>rng.next());
 assert.equal(warn.turn,9);assert.equal(warn.last.stunned,true);assert.equal(warn.telegraph,true);assert.equal(warn.telegraphLead,1);
 const strike=advanceBattle(warn,fixture.encounter,()=>rng.next());assert.equal(strike.turn,10);assert.equal(strike.last.mechanicEvent.name,'Firstlight Chorus');
});
test('legacy encounter stun-warning behavior remains unchanged',()=>{
 const encounter=structuredClone(fixture.encounter);delete encounter.primeAscent;const rng=ascentRandom(fixture.rng),round=advanceBattle(fixture.battle,encounter,()=>rng.next());assert.equal(round.last.stunned,true);assert.equal(round.telegraph,false);
});
