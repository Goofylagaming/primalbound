import assert from 'node:assert/strict';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {normalizePackBonds} from '../src/packBondState.js';
import {operationReview,dispatchOperation} from '../src/expeditionOperations.js';
import {biomes,encounters} from '../src/game.js';
import {heldIdentityCapacityCases} from './lib/held-identity-capacity.mjs';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
const bytes=value=>Buffer.byteLength(JSON.stringify(value));
const cases=heldIdentityCapacityCases(),rows=[];
for(const [scope,save] of Object.entries(cases)){
 const bonded=structuredClone(save),members=bonded.dinos.filter(d=>d.owned).map(d=>d.id);bonded.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};
 assert.deepEqual(normalizePackBonds(bonded.packBonds,bonded.dinos),bonded.packBonds);
 const encoded=encodeSave(bonded);assert.deepEqual(decodeSave(encoded),bonded);assert.equal(validateCloudSave(encoded),null);assert.ok(bytes(encoded)<MAX_SAVE_BYTES);
 rows.push({scope,individuals:members.length,pairs:bonded.packBonds.pairs.length,plain:bytes(bonded),encoded:bytes(encoded),remaining:MAX_SAVE_BYTES-bytes(encoded)});
 if(scope==='stacked'){
  bonded.operations.active=null;const q=operationReview(bonded,{typeId:'deep-route',modifierId:'none',supply:'field',crew:bonded.active,biomeId:biomes.at(-1).id},{biomes,encounters});assert.equal(q.ok,true,q.reason);
  const sent=dispatchOperation(bonded,q,1793133000000);assert.equal(sent.ok,true,sent.reason);assert.equal(sent.save.operations.active.packBond.rank,3);const stored=encodeSave(sent.save);assert.deepEqual(decodeSave(stored),sent.save);assert.equal(validateCloudSave(stored),null);assert.ok(bytes(stored)<MAX_SAVE_BYTES);
  rows.push({scope:'stacked with a frozen bonded five-node operation',individuals:members.length,pairs:bonded.packBonds.pairs.length,plain:bytes(sent.save),encoded:bytes(stored),remaining:MAX_SAVE_BYTES-bytes(stored)});
 }
}
console.log(JSON.stringify({limit:MAX_SAVE_BYTES,rows,productionCodecImplemented:true,bondsImplemented:true,acquisitionProof:false},null,2));
