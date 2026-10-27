import assert from 'node:assert/strict';
import {packChronicle,unpackChronicle,packArchive,unpackArchive} from './lib/chronicle-capacity-codec.mjs';
import {heldIdentityCapacityCases} from './lib/held-identity-capacity.mjs';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
const bytes=value=>Buffer.byteLength(JSON.stringify(value));
const {loaded,named,held,stacked}=heldIdentityCapacityCases();
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function addDenseBonds(save){const copy=structuredClone(save),members=copy.dinos.filter(d=>d.owned).map(d=>d.id);copy.packBonds={version:1,members,pairs:Array.from({length:members.length*(members.length-1)/2},(_,i)=>alphabet[i%64]).join('')};return copy;}
const rows=[];
for(const [scope,save] of [['ledger/archive/gear',loaded],['maximum Unicode names',named],['names plus actual five-node held route',held],['three reserve missions, three work orders, operation, dungeon and Ancient held together',stacked]]){
 const bonded=addDenseBonds(save),compact=packArchive(packChronicle(bonded));assert.deepEqual(unpackChronicle(unpackArchive(compact)),bonded);assert.deepEqual(compact.dinos,bonded.dinos);assert.deepEqual(compact.operations,bonded.operations);if(bytes(bonded)>MAX_SAVE_BYTES)assert.ok(validateCloudSave(unpackChronicle(unpackArchive(compact))));else assert.equal(validateCloudSave(unpackChronicle(unpackArchive(compact))),null);
 rows.push({scope,current:bytes(save),withDenseBonds:bytes(bonded),compactPrototype:bytes(compact),remaining:MAX_SAVE_BYTES-bytes(compact)});
}
console.log(JSON.stringify({limit:MAX_SAVE_BYTES,rows,productionCodecImplemented:false,bondsImplemented:false},null,2));
