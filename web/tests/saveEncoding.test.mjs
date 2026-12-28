import test,{beforeEach,afterEach} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {newSave,restore} from '../src/game.js';
import {encodeSave,decodeSave,serializeSave} from '../src/saveEncoding.js';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {listDeviceSaveRecoveryCopies} from '../src/deviceSaveArchives.js';
import {saveLocalAccountCopy,preserveDeviceSave,cloudLoadNeedsConfirmation} from '../src/cloudRecovery.js';
import {createCloudRestoreCopy,listCloudRestoreCopies} from '../src/cloudRestoreCopies.js';
import {createDeviceBackup,inspectSaveImport,commitGuestImport} from '../src/saveTransfer.js';
import {createCloudBackup} from '../src/cloudBackup.js';
import {commitLocalAccountBackupRestore} from '../src/localAccountRestore.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
const now=1793133000000,cases=heldIdentityCapacityCases(),key='campaign';
// Restore also normalizes real-time stamina; compare both forms at one exact clock.
beforeEach(t=>t.mock.timers.enable({apis:['Date'],now}));
afterEach(t=>t.mock.timers.reset());
class MemoryStorage{constructor(){this.data=new Map();}get length(){return this.data.size;}key(i){return [...this.data.keys()][i]??null;}getItem(k){return this.data.has(k)?this.data.get(k):null;}setItem(k,v){this.data.set(k,String(v));}removeItem(k){this.data.delete(k);}}
test('production encoding losslessly fits large names, records and all held jobs under the unchanged cloud cap',()=>{
 const raw=JSON.stringify(cases.stacked),encoded=encodeSave(cases.stacked);assert.ok(Buffer.byteLength(raw)>MAX_SAVE_BYTES);assert.ok(Buffer.byteLength(JSON.stringify(encoded))<MAX_SAVE_BYTES);assert.equal(validateCloudSave(encoded),null);assert.deepEqual(decodeSave(encoded),cases.stacked);assert.equal(JSON.stringify(cases.stacked),raw);assert.deepEqual(restore(encoded,now),restore(cases.stacked,now));assert.ok(encoded.dinos.every((d,i)=>d.id===cases.stacked.dinos[i].id));for(const k of ['missions','operations','workshop','dungeons','ancientHunts'])assert.deepEqual(encoded[k],cases.stacked[k]);assert.equal(encoded.inventory.items[0],'g1');assert.deepEqual(decodeSave(encoded).inventory,cases.stacked.inventory);const projected=structuredClone(cases.stacked),members=projected.dinos.filter(d=>d.owned).map(d=>d.id);projected.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};assert.equal(validateCloudSave(encodeSave(projected)),null);assert.deepEqual(decodeSave(encodeSave(projected)),projected);
});
test('unknown and small legacy fields stay lossless, and compact writes are deterministic and idempotent',()=>{
 const s=structuredClone(cases.loaded);s.companionChronicle.records.rex.extra={kept:true};s.researchArchive.fossils.rex.unknown=7;const encoded=encodeSave(s);assert.deepEqual(decodeSave(encoded),s);assert.equal(serializeSave(encoded),serializeSave(s));assert.equal(serializeSave(s),serializeSave(s));const small=newSave(now);assert.equal(encodeSave(small).saveEncoding,4);assert.deepEqual(decodeSave(encodeSave(small)),small);for(const version of [22,SAVE_FORMAT_VERSION+1]){const old={...s,version};assert.equal(encodeSave(old),old);}
});
test('legacy fossil arrays never gain invented discoveries from a new compact envelope',()=>{
 const s=structuredClone(cases.loaded);s.researchArchive.fossils.rex=[99,99,99,99];assert.equal(encodeSave(s),s);assert.equal(Object.hasOwn(JSON.parse(serializeSave(s)),'saveEncoding'),false);assert.deepEqual(restore(s,now).researchArchive.fossils.rex,[99,99,99,99]);
});
test('malformed and unsupported encoded data is rejected without changing input or cloud data',()=>{
 const base=encodeSave(cases.loaded);for(const edit of [s=>s.saveEncoding=2,s=>s.version=22,s=>s.companionChronicle.records.rex=['bad'],s=>s.companionChronicle.records.rex=['zzzz'.repeat(10)+':0:0'],s=>s.companionChronicle.records.rex=['0000'.repeat(10)+':01:0'],s=>s.researchArchive.fossils.rex=[1,2],s=>s.researchArchive.fossils.unknown=[1,2,3,4]]){const s=structuredClone(base);edit(s);const raw=JSON.stringify(s);assert.throws(()=>decodeSave(s));assert.equal(JSON.stringify(s),raw);assert.ok(validateCloudSave(s));assert.throws(()=>inspectSaveImport(s,raw,now));}
});
test('guest migration archives original schema-22 bytes and verifies compact replacement once',async()=>{
 const storage=new MemoryStorage(),legacy={...cases.loaded,version:22},raw=JSON.stringify(legacy);storage.setItem(key,raw);const guard=createDeviceSaveGuard(storage,key);assert.equal((await guard.write(cases.loaded)).ok,true);assert.equal(storage.getItem(key+'-format-backup'),raw);assert.equal(guard.acceptSave(cases.loaded),true);assert.equal((await guard.write(cases.loaded)).ok,true);assert.equal(listDeviceSaveRecoveryCopies(storage,key).filter(x=>x.format).length,1);assert.equal(loadDeviceSave(storage,key,now).recovery,null);assert.deepEqual(decodeSave(JSON.parse(storage.getItem(key))),cases.loaded);
});
test('failed original-copy verification prevents schema migration and leaves the original active',async()=>{
 const storage=new MemoryStorage(),raw=JSON.stringify({...cases.loaded,version:22});storage.setItem(key,raw);const set=storage.setItem.bind(storage);storage.setItem=(k,v)=>{if(k===key+'-format-backup')throw Error('quota');set(k,v);};const guard=createDeviceSaveGuard(storage,key);assert.equal((await guard.write(cases.loaded)).ok,false);assert.equal(storage.getItem(key),raw);
});
test('a competing write during original-copy creation is retained and the migrating tab stops',async()=>{
 const storage=new MemoryStorage();storage.setItem(key,JSON.stringify({...cases.loaded,version:22}));const set=storage.setItem.bind(storage),newer=serializeSave({...cases.loaded,stage:99});storage.setItem=(k,v)=>{set(k,v);if(k===key+'-format-backup')set(key,newer);};const guard=createDeviceSaveGuard(storage,key);assert.deepEqual(await guard.write(cases.loaded),{ok:false,conflict:true});assert.equal(storage.getItem(key),newer);
});
test('compact device guard catches stale tabs with and without storage events',async()=>{
 const storage=new MemoryStorage();storage.setItem(key,serializeSave(cases.loaded));const a=createDeviceSaveGuard(storage,key),b=createDeviceSaveGuard(storage,key);assert.equal((await b.write({...cases.loaded,stage:50})).ok,true);assert.deepEqual(await a.write(cases.loaded),{ok:false,conflict:true});assert.equal(JSON.parse(storage.getItem(key)).stage,50);assert.equal(a.acceptRaw(storage.getItem(key)),true);assert.equal(a.check(),true);
});
test('account copies, pre-cloud-restore copies and both backup download formats restore compact records',()=>{
 const storage=new MemoryStorage();assert.equal(saveLocalAccountCopy(storage,'u1',cases.stacked,now),true);const raw=storage.getItem('primalbound-cloud-local-u1');assert.equal(JSON.parse(raw).saveEncoding,4);assert.deepEqual(inspectSaveImport(JSON.parse(raw),raw,now).restored,restore(cases.stacked,now));const copy=createCloudRestoreCopy(storage,'u1',cases.stacked,now);assert.ok(copy);assert.equal(listCloudRestoreCopies(storage)[0].valid,true);for(const contents of [createDeviceBackup(cases.stacked).contents,createCloudBackup(encodeSave(cases.stacked),3).contents])assert.deepEqual(inspectSaveImport(JSON.parse(contents),contents,now).restored,restore(cases.stacked,now));assert.equal(cloudLoadNeedsConfirmation(cases.stacked,encodeSave(cases.stacked)),false);
});
test('import replacement and local account recovery use the same compact raw guard bytes',async()=>{
 const storage=new MemoryStorage(),original=serializeSave(cases.loaded);storage.setItem(key,original);const replacement={...cases.loaded,stage:20};await commitGuestImport(storage,key,replacement,{expectedCurrentRaw:original});assert.equal(storage.getItem(key+'-backup-before-import'),original);assert.equal(storage.getItem(key),serializeSave(replacement));const account='account-copy',accountRaw=serializeSave(cases.loaded);storage.setItem(account,accountRaw);await commitLocalAccountBackupRestore(storage,key,cases.loaded,replacement,{accountBackupKey:account,expectedAccountRaw:accountRaw,expectedDeviceRaw:storage.getItem(key)});assert.equal(storage.getItem(key),serializeSave(cases.loaded));assert.equal(storage.getItem(key+'-backup-before-import'),serializeSave(replacement));
});
test('invalid compact device saves remain quarantined with their exact original bytes',()=>{
 const storage=new MemoryStorage(),bad=encodeSave(cases.loaded);bad.saveEncoding=9;const raw=JSON.stringify(bad);storage.setItem(key,raw);const result=loadDeviceSave(storage,key,now);assert.ok(result.recovery);assert.equal(result.recovery.raw,raw);assert.equal(storage.getItem(key),raw);assert.equal(storage.getItem(result.recovery.backupKey),raw);
});
test('separate-process forward/backward clock reloads preserve exact compact held terms',()=>{
 for(const offset of [-31536000000,31536000000]){const code=`import{readFileSync}from'node:fs';import{restore}from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};const s=restore(JSON.parse(readFileSync(0,'utf8')),${now+offset});process.stdout.write(JSON.stringify({chronicle:s.companionChronicle,archive:s.researchArchive,operations:s.operations,missions:s.missions,dungeons:s.dungeons,ancients:s.ancientHunts,workshop:s.workshop}));`;const p=spawnSync(process.execPath,['--input-type=module','-e',code],{input:serializeSave(cases.stacked),encoding:'utf8'});assert.equal(p.status,0,p.stderr);const plain=restore(cases.stacked,now+offset);assert.deepEqual(JSON.parse(p.stdout),{chronicle:plain.companionChronicle,archive:plain.researchArchive,operations:plain.operations,missions:plain.missions,dungeons:plain.dungeons,ancients:plain.ancientHunts,workshop:plain.workshop});}
});

test('format 38 creature rows are shorter, read back exactly and older formats stay as they were',()=>{
 const save=structuredClone(newSave(1000));
 save.dinos.forEach((d,i)=>{if(i%3===0)d.talents={ferocity:5,fortitude:i%6,instinct:0};if(i%5===0)Object.assign(d,{owned:true,level:100,prime:true,primeGrowth:i,mutations:['apex-instinct']});if(i%7===0)d.behaviour='bold';});
 const plain=JSON.stringify(save),packed=encodeSave(save);
 assert.equal(JSON.stringify(save),plain,'the running game is not changed');
 assert.ok(packed.dinos.every(d=>typeof d.talents==='string'));
 assert.ok(JSON.stringify(packed.dinos).length<JSON.stringify(save.dinos).length-save.dinos.length*50);
 assert.equal(JSON.stringify(decodeSave(packed).dinos),JSON.stringify(save.dinos));
 assert.equal(JSON.stringify(decodeSave(encodeSave(packed))),JSON.stringify(decodeSave(packed)));
 assert.ok(encodeSave({...structuredClone(save),version:37}).dinos.every(d=>typeof d.talents==='object'));
 // Anything unusual is kept whole instead of being shortened.
 for(const odd of [{talents:{ferocity:10,fortitude:0,instinct:0}},{talents:{instinct:0,ferocity:0,fortitude:0}},{talents:{}},{talents:undefined},{mutations:null},{extra:1,mutations:{length:0}}]){
  const changed=structuredClone(save);Object.assign(changed.dinos[1],odd);
  const stored=JSON.parse(JSON.stringify(encodeSave(changed)));assert.equal(JSON.stringify(decodeSave(stored).dinos),JSON.stringify(changed.dinos));
 }
 for(const talents of ['12','1234','abc']){const bad=structuredClone(packed);bad.dinos[0].talents=talents;assert.throws(()=>decodeSave(bad),{code:'INVALID_SAVE_ENCODING'});}
 const many=structuredClone(packed);while(many.dinos.length<=200)many.dinos.push(structuredClone(many.dinos[0]));assert.throws(()=>decodeSave(many),{code:'INVALID_SAVE_ENCODING'});
});
