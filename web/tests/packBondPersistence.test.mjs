import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {creditPackBonds} from '../src/packBondState.js';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {inspectSaveImport} from '../src/saveTransfer.js';
import {validateCloudSaveVersionTransition} from '../../server/account-core.mjs';
const now=1793070000000,key='primalbound-web-save';
class Storage {data=new Map();getItem(k){return this.data.get(k)??null;}setItem(k,v){this.data.set(k,String(v));}removeItem(k){this.data.delete(k);}}
test('schema-23 upgrade preserves exact original bytes alongside older recovery copies, once',async()=>{
 const store=new Storage(),old=newSave(now);old.version=23;delete old.packBonds;const raw=JSON.stringify(old),older='older schema original';store.setItem(key,raw);store.setItem(key+'-format-backup',older);
 const restored=restore(old,now),modern=creditPackBonds(restored,restored.active),guard=createDeviceSaveGuard(store,key);assert.equal((await guard.write(modern)).ok,true);assert.equal(store.getItem(key+'-format-backup'),older);assert.equal(store.getItem(key+'-format-backup-2'),raw);assert.equal(guard.acceptSave(modern),true);assert.equal((await guard.write(modern)).ok,true);assert.equal(store.getItem(key+'-format-backup-3'),null);assert.deepEqual(loadDeviceSave(store,key,now).save.packBonds,modern.packBonds);assert.ok(validateCloudSaveVersionTransition(modern,old));
});
test('a failed schema-23 original-copy write holds the original active save unchanged',async()=>{
 const store=new Storage(),old={...newSave(now),version:23};delete old.packBonds;const raw=JSON.stringify(old);store.setItem(key,raw);const set=store.setItem.bind(store);store.setItem=(k,v)=>{if(k.includes('format-backup'))throw Error('quota');set(k,v);};assert.equal((await createDeviceSaveGuard(store,key).write(restore(old,now))).ok,false);assert.equal(store.getItem(key),raw);
});
test('invalid pair dimensions are quarantined and imports reject them without replacing active progress',()=>{
 const store=new Storage(),bad=creditPackBonds(newSave(now),['rex','tri']);bad.packBonds.pairs+='A';const raw=JSON.stringify(bad);store.setItem(key,raw);const loaded=loadDeviceSave(store,key,now);assert.equal(loaded.recovery.raw,raw);assert.equal(store.getItem(key),raw);assert.equal(store.getItem(loaded.recovery.backupKey),raw);assert.throws(()=>inspectSaveImport(bad,raw,now),/Invalid Pack Bonds/);
});
