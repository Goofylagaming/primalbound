import {SAVE_FORMAT_VERSION as EXPECTED_CURRENT_FORMAT} from '../src/saveVersion.js';
import {reviewRetirement,applyRetirement} from '../src/companionRetirement.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {encodeSave,decodeSave,serializeSave} from '../src/saveEncoding.js';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {inspectSaveImport,createDeviceBackup} from '../src/saveTransfer.js';
import {validateCloudSave,validateCloudSaveVersionTransition} from '../../server/account-core.mjs';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
const now=1793070000000,key='primalbound-web-save';
class Storage{data=new Map();getItem(k){return this.data.get(k)??null;}setItem(k,v){this.data.set(k,String(v));}removeItem(k){this.data.delete(k);}}
test('v2 finite behaviour values stay attached to exact records through reorder and lossless round trips',()=>{
 const s=newSave(now);s.active=['tri'];s.formation=['tri'];s.dinos.push({...s.dinos[0],id:'bred-retire-one',speciesId:'rex',name:'Twin',behaviour:'nurturing',retired:true},{...s.dinos[0],id:'bred-retire-two',speciesId:'rex',name:'Twin',behaviour:'watchful'});s.dinos.forEach((d,i)=>{if(i%5)d.behaviour=['instinctive','bold','watchful','nurturing'][(i-1)%4];});const before=JSON.stringify(s),encoded=encodeSave(s);assert.equal(encoded.saveEncoding,4);assert.deepEqual(encoded.dinos.slice(1,5).map(d=>d.behaviour),[0,1,2,3]);assert.ok(encoded.dinos.some(d=>typeof d.behaviour==='number'));assert.deepEqual(decodeSave(encoded),s);assert.equal(JSON.stringify(s),before);assert.equal(serializeSave(encoded),serializeSave(s));
 const reversed=structuredClone(encoded);reversed.dinos.reverse();assert.deepEqual(decodeSave(reversed).dinos,[...s.dinos].reverse());const loaded=restore(reversed,now);assert.equal(loaded.dinos.find(d=>d.id==='bred-retire-one').retired,true);assert.equal(loaded.dinos.find(d=>d.id==='bred-retire-two').retired,undefined);
});
test('unknown raw numeric behaviour cannot gain meaning from a new compact envelope',()=>{
 for(const raw of [0,1,2,3,4,-1,null,'future']){const s=newSave(now);s.dinos[0].behaviour=raw;s.dinos[1].behaviour='nurturing';const encoded=encodeSave(s);if(typeof raw==='number')assert.notEqual(encoded.saveEncoding,2);assert.deepEqual(decodeSave(encoded),s);assert.ok(validateCloudSave(encoded));assert.throws(()=>restore(encoded,now));}
});
test('v1 remains supported and invalid v2 versions, record types and codes preserve original bytes',()=>{
 const old=newSave(now);old.version=25;old.dinos[0].behaviour='bold';assert.notEqual(encodeSave(old).saveEncoding,2);assert.deepEqual(decodeSave(encodeSave(old)),old);
 const s=newSave(now);s.dinos[0].behaviour='bold';s.dinos[1].behaviour='nurturing';s.dinos[2].behaviour='watchful';const encoded=encodeSave(s);for(const change of [x=>x.version=25,x=>x.dinos[0].behaviour=99,x=>x.dinos[0].behaviour=-1,x=>x.dinos[0].behaviour=.5,x=>x.dinos[0]=null]){const bad=structuredClone(encoded);change(bad);const raw=JSON.stringify(bad),storage=new Storage();storage.setItem(key,raw);assert.throws(()=>decodeSave(bad));assert.equal(JSON.stringify(bad),raw);assert.ok(validateCloudSave(bad));const loaded=loadDeviceSave(storage,key,now);assert.equal(loaded.recovery.raw,raw);assert.equal(storage.getItem(key),raw);assert.equal(storage.getItem(loaded.recovery.backupKey),raw);}
 const stripped=structuredClone(encoded);stripped.dinos.forEach(d=>{if(typeof d.behaviour==='number')d.behaviour='bold';});assert.deepEqual(decodeSave(stripped).dinos.map(d=>d?.behaviour),stripped.dinos.map(d=>d?.behaviour));
});
test('schema-25 migration retains the original beside earlier backups and refuses cloud downgrades',async t=>{
 t.mock.timers.enable({apis:['Date'],now});
 const old=newSave(now);old.version=25;old.dinos[0].behaviour='bold';old.dinos[1].behaviour='nurturing';old.dinos[2].behaviour='watchful';const storage=new Storage(),raw=JSON.stringify(old);storage.setItem(key,raw);storage.setItem(key+'-format-backup','older copy');const modern=restore(old,now);assert.equal(modern.version,EXPECTED_CURRENT_FORMAT);assert.equal((await createDeviceSaveGuard(storage,key).write(modern)).ok,true);assert.equal(storage.getItem(key+'-format-backup'),'older copy');assert.equal(storage.getItem(key+'-format-backup-2'),raw);assert.equal(JSON.parse(storage.getItem(key)).saveEncoding,4);assert.ok(validateCloudSaveVersionTransition(modern,old));const backup=createDeviceBackup(modern);assert.deepEqual(inspectSaveImport(JSON.parse(backup.contents),backup.contents,now).restored,modern);
});
test('full dense retired roster, twelve favourites and simultaneous jobs fit without pruning',()=>{
 let s=heldIdentityCapacityCases().stacked;const members=s.dinos.filter(d=>d.owned).map(d=>d.id);s.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};s.dinos.forEach(d=>d.behaviour='nurturing');for(const v of [s.operations.active.snapshot,s.dungeons.active.snapshot,s.ancientHunts.active.snapshot])v.party.forEach(d=>d.behaviour='nurturing');s.hatchery.favorites=[...members].sort((a,b)=>b.length-a.length).slice(0,12);const held=new Set([...s.active,...s.missions.active.flatMap(j=>j.members),...s.operations.active.crew,...s.dungeons.active.crew,...s.ancientHunts.active.snapshot.crew]);for(const d of s.dinos.filter(d=>!held.has(d.id))){const time=1793133000000,r=applyRetirement(s,reviewRetirement(s,d.id,true,{},time),{},time);assert.equal(r.ok,true,r.reason);s=r.save;}assert.equal(s.dinos.filter(d=>d.retired).length,183);const encoded=encodeSave(s);assert.equal(encoded.saveEncoding,4);assert.ok(Buffer.byteLength(JSON.stringify(encoded))<250000);assert.deepEqual(decodeSave(encoded),s);assert.equal(validateCloudSave(encoded),null);assert.deepEqual(restore(encoded,now).dinos.filter(d=>d.retired).map(d=>d.id),s.dinos.filter(d=>d.retired).map(d=>d.id));
});

test('invalid retirement flags quarantine exact original device bytes without replacing the active save',()=>{
 for(const flag of ['yes',null,1]){const bad=newSave(now);bad.dinos[0].retired=flag;const raw=JSON.stringify(bad),storage=new Storage();storage.setItem(key,raw);const loaded=loadDeviceSave(storage,key,now);assert.equal(loaded.recovery.raw,raw);assert.equal(storage.getItem(key),raw);assert.equal(storage.getItem(loaded.recovery.backupKey),raw);assert.throws(()=>inspectSaveImport(bad,raw,now));}
});
