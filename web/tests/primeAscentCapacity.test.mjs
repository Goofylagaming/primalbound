import test from 'node:test';
import assert from 'node:assert/strict';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {ASCENT_FAMILIES,ASCENT_RANKS} from '../src/primeAscentRecords.js';
import {encounters} from '../src/game.js';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {freshAscentSession,prepareAscentStart,applyAscentStart} from '../src/primeAscentSession.js';
import {advanceAscentCheckpoint} from '../src/primeAscentCheckpoint.js';
import {MAX_SAVE_BYTES,validateCloudSave} from '../../server/account-core.mjs';

test('crowded identities, bonds and held jobs retain both Ascent snapshots within cloud capacity',async t=>{
 const rows=[],oversized=[];
 for(const [scope,source] of Object.entries(heldIdentityCapacityCases())) for(const family of ASCENT_FAMILIES) for(const rank of ASCENT_RANKS) for(const seed of [0,123,2654435761,1013904226,4294967295]){
  const save=structuredClone(source),members=save.dinos.filter(d=>d.owned).map(d=>d.id);
  save.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};
  save.primeFrontier=31;
  const state=freshAscentSession();state.nextId=16;for(const f of ASCENT_FAMILIES)for(const r of ASCENT_RANKS)state.records.clears[`${f}/${r}`]={count:1000000,bestRounds:600,bestSurvivors:3};const review=await prepareAscentStart(save,state,family,rank,seed,encounters);
  assert.equal(review.ok,true,review.reason);save.primeAscent=applyAscentStart(save,state,review.token).state;
  const frozenOrigin=structuredClone(save.primeAscent.origin);let largest=0,rounds=0;
  for(let i=0;i<=600;i++){
   const before=JSON.stringify(save),encoded=encodeSave(save),size=Buffer.byteLength(JSON.stringify(encoded));
   assert.deepEqual(decodeSave(encoded),save);assert.equal(JSON.stringify(save),before);const cloudError=validateCloudSave(encoded);if(size>=MAX_SAVE_BYTES){oversized.push({scope,family,rank,round:save.primeAscent.active.battle.turn,size});assert.equal(cloudError,'Cloud save exceeds 250 KB.');}else assert.equal(cloudError,null);
   assert.deepEqual(save.primeAscent.origin,frozenOrigin);largest=Math.max(largest,size);rounds=save.primeAscent.active.battle.turn;
   if(save.primeAscent.active.battle.ended||rounds===600)break;
   const advanced=await advanceAscentCheckpoint(save.primeAscent.active);assert.equal(advanced.ok,true,advanced.reason);save.primeAscent.active=advanced.checkpoint;
  }
  rows.push({scope,family,rank,seed,individuals:members.length,pairs:save.packBonds.pairs.length,rounds,largest,remaining:MAX_SAVE_BYTES-largest});
 }
 t.diagnostic(JSON.stringify({limit:MAX_SAVE_BYTES,syntheticCapacityFixture:true,cases:rows.length,largest:Math.max(...rows.map(r=>r.largest)),oversized:oversized.slice(0,5)}));
 assert.equal(oversized.length,0,`${oversized.length} snapshots exceed cloud capacity`);
});

