import test from 'node:test';import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';import {requestAscentAction} from '../src/primeAscentController.js';
const family='frontier-crown-of-ash';
function harness(){let save={...newSave(1),primeFrontier:31},blocked=false;return {read:()=>save,write:s=>save=s,block:()=>blocked=true,call:action=>requestAscentAction({action,readSave:()=>save,readContext:()=>({battleActive:blocked}),randomSeed:()=>123,commit:(before,state)=>{if(JSON.stringify(save)!==before)return false;save={...save,primeAscent:state};return true;}})};}
test('controller completes review, start, winning turn and claim through the campaign owner',async()=>{
 const h=harness();h.read().dinos.filter(d=>d.owned).forEach(d=>{d.atk=1e12;d.hp=1e12;});const bones=h.read().bones;
 const review=await h.call({type:'review',family,rank:'initiate'});assert.equal(review.ok,true);assert.equal(h.read().primeAscent.active,null);
 assert.equal((await h.call({type:'start',token:review.token})).ok,true);assert.equal((await h.call({type:'step'})).ok,true);assert.equal(h.read().primeAscent.active.battle.victory,true);
 assert.equal((await h.call({type:'claim'})).ok,true);assert.equal(h.read().primeAscent.records.clears[`${family}/initiate`].count,1);assert.equal(h.read().bones,bones);assert.equal((await h.call({type:'claim'})).ok,false);
});
test('controller rejects stale reviews and battle conflicts without changing campaign',async()=>{
 const h=harness(),review=await h.call({type:'review',family,rank:'initiate'});h.read().bones++;const before=structuredClone(h.read());assert.equal((await h.call({type:'start',token:review.token})).ok,false);assert.deepEqual(h.read(),before);
 h.block();assert.equal((await h.call({type:'review',family,rank:'initiate'})).ok,false);assert.deepEqual(h.read(),before);
});
