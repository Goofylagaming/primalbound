import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {reviewBehaviour,applyBehaviour} from '../src/companionBehaviours.js';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {inspectSaveImport,createDeviceBackup} from '../src/saveTransfer.js';
import {saveLocalAccountCopy} from '../src/cloudRecovery.js';
import {validateCloudSaveVersionTransition} from '../../server/account-core.mjs';
const now=1793070000000,key='primalbound-web-save';
class Storage{data=new Map();getItem(k){return this.data.get(k)??null;}setItem(k,v){this.data.set(k,String(v));}removeItem(k){this.data.delete(k);}}
test('format-24 migration retains its exact original alongside prior copies and prevents cloud downgrades',async()=>{
 const storage=new Storage(),old={...newSave(now),version:24},raw=JSON.stringify(old);storage.setItem(key,raw);storage.setItem(key+'-format-backup','earlier format original');let modern=restore(old,now);modern=applyBehaviour(modern,reviewBehaviour(modern,'rex','bold')).save;const guard=createDeviceSaveGuard(storage,key);assert.equal((await guard.write(modern)).ok,true);assert.equal(storage.getItem(key+'-format-backup'), 'earlier format original');assert.equal(storage.getItem(key+'-format-backup-2'),raw);assert.equal(loadDeviceSave(storage,key,now).save.dinos[0].behaviour,'bold');assert.ok(validateCloudSaveVersionTransition(modern,old));
});
test('invalid behaviours quarantine original bytes and cannot be imported over valid progress',()=>{
 const storage=new Storage(),bad=newSave(now);bad.dinos[0].behaviour='unknown';const raw=JSON.stringify(bad);storage.setItem(key,raw);const result=loadDeviceSave(storage,key,now);assert.equal(result.recovery.raw,raw);assert.equal(storage.getItem(key),raw);assert.equal(storage.getItem(result.recovery.backupKey),raw);assert.throws(()=>inspectSaveImport(bad,raw,now),/Invalid companion behaviour/);
});
test('device downloads and local account recovery preserve individual choices and all other progress',()=>{
 const original=newSave(now),s=applyBehaviour(original,reviewBehaviour(original,'rex','nurturing')).save,backup=createDeviceBackup(s,new Date(now).toISOString());assert.equal(inspectSaveImport(JSON.parse(backup.contents),backup.contents,now).restored.dinos[0].behaviour,'nurturing');const storage=new Storage();assert.equal(saveLocalAccountCopy(storage,'user-1',s,now),true);const raw=storage.getItem('primalbound-cloud-local-user-1'),loaded=inspectSaveImport(JSON.parse(raw),raw,now).restored;assert.equal(loaded.dinos[0].behaviour,'nurturing');assert.deepEqual(loaded.packBonds,original.packBonds);assert.deepEqual(loaded.inventory,original.inventory);
});
