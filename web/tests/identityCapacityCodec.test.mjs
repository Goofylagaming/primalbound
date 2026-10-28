import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {packChronicle,unpackChronicle,packArchive,unpackArchive} from '../scripts/lib/chronicle-capacity-codec.mjs';
import {newSave} from '../src/game.js';
import {DEED_KINDS,DEED_CAP,ACCOLADES} from '../src/companionChronicle.js';
import {identityCapacityFixture} from '../scripts/lib/identity-capacity.mjs';
const pack=s=>packArchive(packChronicle(s)),unpack=s=>unpackChronicle(unpackArchive(s));
test('capacity prototype preserves the expanded original fixture exactly and never mutates it',()=>{
 const {loaded}=identityCapacityFixture(),before=JSON.stringify(loaded),encoded=pack(loaded);assert.equal(Buffer.byteLength(before),232884);assert.deepEqual(unpack(encoded),loaded);assert.equal(JSON.stringify(loaded),before);assert.deepEqual(encoded.dinos,loaded.dinos);assert.deepEqual(encoded.inventory,loaded.inventory);assert.deepEqual(encoded.equipmentBuilds,loaded.equipmentBuilds);assert.ok(Buffer.byteLength(JSON.stringify(encoded))<210000);
});
test('counter positions, zero/absent metadata, clocks and names survive diverse exact round trips',()=>{
 for(let i=0;i<1000;i++){const s=newSave(1793133000000),r={builds:[{slot:0,name:'龍'.repeat(24),ranks:[1,2,3]}]};for(let j=0;j<DEED_KINDS.length;j++){const n=(i*7907+j*104729)%(DEED_CAP+1);if(n)r[DEED_KINDS[j]]=n;}if(i%3)r.since=i%2?0:253402300799999;if(i%2)r.title=ACCOLADES[i%ACCOLADES.length].id;s.companionChronicle.records.rex=r;s.researchArchive={fossils:{rex:{skull:0,limb:Number.MAX_SAFE_INTEGER}}};assert.deepEqual(unpack(pack(s)),s);}
});
test('unsupported versions and ambiguous counter/metadata fields reject the prototype as a whole',()=>{
 const {loaded}=identityCapacityFixture(),base=pack(loaded);for(const edit of [s=>s.companionChronicle.capacityCodec=2,s=>s.companionChronicle.records.rex.campaign=1,s=>s.companionChronicle.records.rex.since=1,s=>s.companionChronicle.records.rex.deedTotals='bad',s=>s.companionChronicle.records.rex.deedTotals='zzzz'.repeat(10)+':0:0',s=>s.companionChronicle.records.rex.deedTotals='0000'.repeat(10)+':01:0',s=>s.companionChronicle.records.rex.deedTotals='0000'.repeat(10)+':0:zz']){const s=structuredClone(base);edit(s);const before=JSON.stringify(s);assert.throws(()=>unpack(s));assert.equal(JSON.stringify(s),before);}
});
test('fossil tuples preserve absent and zero separately and reject malformed lengths and counts',()=>{
 const s=newSave(1793133000000);s.researchArchive={fossils:{rex:{skull:0,limb:99},tri:{}}};assert.deepEqual(unpack(pack(s)),s);for(const row of [[1,2,3],[1,2,3,4,5],[NaN,0,0,0],[-1,0,0,0],['1',0,0,0]]){const encoded=pack(s);encoded.researchArchive.fossils.rex=row;assert.throws(()=>unpack(encoded));}
});
test('unsupported source counters, archive fields and double packing fail without source edits',()=>{
 const {loaded}=identityCapacityFixture();for(const edit of [s=>s.companionChronicle.records.rex.campaign=DEED_CAP+1,s=>s.companionChronicle.records.rex.title='unknown',s=>s.researchArchive.fossils.rex.extra=1,s=>s.researchArchive.fossils.rex.skull=-1]){const s=structuredClone(loaded);edit(s);const before=JSON.stringify(s);assert.throws(()=>pack(s));assert.equal(JSON.stringify(s),before);}assert.throws(()=>pack(pack(loaded)));
});
test('actual held-job APIs and a full pair table fit production encoding without pruning the original',()=>{
 const result=spawnSync(process.execPath,[fileURLToPath(new URL('../scripts/pack-bonds-capacity.mjs',import.meta.url))],{encoding:'utf8'});assert.equal(result.status,0,result.stderr);const report=JSON.parse(result.stdout),largest=report.rows.at(-1);assert.equal(report.rows.length,5);assert.ok(largest.plain>report.limit);assert.ok(report.rows.every(row=>row.encoded<report.limit&&row.individuals===192&&row.pairs===18336));assert.equal(report.productionCodecImplemented,true);assert.equal(report.bondsImplemented,true);assert.equal(report.acquisitionProof,false);
});
