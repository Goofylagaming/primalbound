import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {newSave,restore,encounters} from '../src/game.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {GEAR_SAVE_IDS} from '../src/gearSaveEncoding.js';
import {EQUIPMENT} from '../src/equipmentCatalog.js';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {freshAscentSession,prepareAscentStart,applyAscentStart} from '../src/primeAscentSession.js';
import {validateCloudSave,validateCloudSaveVersionTransition,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {denseGearBase,encodedGearBytes,gearCapacityReport,withGearCount,GEAR_CLOUD_LIMIT,GEAR_HEADROOM_BYTES} from '../scripts/lib/dense-gear-capacity.mjs';
const now=1793070000000;
class Memory{data=new Map();get length(){return this.data.size;}key(i){return [...this.data.keys()][i]??null;}getItem(k){return this.data.has(k)?this.data.get(k):null;}setItem(k,v){this.data.set(k,String(v));}removeItem(k){this.data.delete(k);}}
const gearOf=save=>({
 items:save.inventory.items.map(item=>({uid:item.uid,baseId:item.baseId,level:item.level,obtainedAt:item.obtainedAt,locked:item.locked??null})),
 equipped:save.inventory.equipped,
 builds:save.equipmentBuilds
});
function richSave(){
 const save=newSave(now);
 const largest=EQUIPMENT.reduce((best,item)=>item.id.length>best.id.length?item:best);
 save.inventory.items=[
  {uid:'00000000-0000-4000-8000-000000000001',baseId:largest.id,level:10,obtainedAt:now,locked:true},
  {uid:'00000000-0000-4000-8000-000000000002',baseId:'flint-fangs',level:1,obtainedAt:0,locked:false},
  {uid:'starter-weapon',baseId:'custom-keepsake',level:4,obtainedAt:Number.MAX_SAFE_INTEGER},
  {uid:'龍'.repeat(20),baseId:'bone-claws',level:10,obtainedAt:36},
  {uid:'dup-uid',baseId:'bark-plating',level:2,obtainedAt:5,locked:true},
  {uid:'dup-uid',baseId:'bark-plating',level:3,obtainedAt:6}
 ];
 save.inventory.equipped={rex:{fang:save.inventory.items[0].uid},tri:{hide:'not-in-bag'},raptor:{relic:save.inventory.items[3].uid}};
 save.equipmentBuilds={version:1,builds:[
  {slot:0,name:'Hunt',crew:['rex'],gear:[{fang:save.inventory.items[0].uid,hide:'plain-ref'}]},
  {slot:1,name:'Keep',crew:['rex'],gear:[{fang:'龍'.repeat(98)+'00'}]}
 ]};
 return save;
}
test('the gear dictionary is append-only and names every current catalog id once',()=>{
 assert.equal(createHash('sha256').update(GEAR_SAVE_IDS.slice(0,158).join('\n')).digest('hex'),'aa9b8a5bd4b66aabbb491b0e1aa86599dc1140cc0714bf6a90e9e57baa096bcd');
 assert.equal(new Set(GEAR_SAVE_IDS).size,GEAR_SAVE_IDS.length);
 assert.deepEqual([...GEAR_SAVE_IDS].sort(),EQUIPMENT.map(item=>item.id).sort());
});
test('format 36 keeps every gear field, lock, level and id reference',()=>{
 const save=richSave(),before=JSON.stringify(save),encoded=encodeSave(save);
 assert.equal(encoded.saveEncoding,4);assert.equal(encoded.inventory.items[0],'g1');assert.equal(JSON.stringify(save),before);
 assert.deepEqual(decodeSave(JSON.parse(JSON.stringify(encoded))),save);
 assert.equal(serializeAgain(encoded),JSON.stringify(encoded));
});
function serializeAgain(encoded){return JSON.stringify(encodeSave(encoded));}
test('format 34 and 35 plain and compact saves upgrade without dropping gear',()=>{
 for(const version of [34,35]){
  const save=richSave();save.version=version;const before=JSON.stringify(save),encoded=encodeSave(save);
  assert.notEqual(encoded.saveEncoding,4);assert.equal(JSON.stringify(save),before);
  const loaded=restore(JSON.parse(JSON.stringify(encoded)),now);
  assert.equal(loaded.version,SAVE_FORMAT_VERSION);
  assert.deepEqual(gearOf(loaded),gearOf(restore(JSON.parse(before),now)));
 }
});
test('format 35 ascent tuples still expand and then upgrade losslessly',async()=>{
 const save={...richSave(),primeFrontier:31,version:35},state=freshAscentSession();
 const review=await prepareAscentStart(save,state,'frontier-crown-of-ash','initiate',123,encounters);
 assert.equal(review.ok,true,review.reason);save.primeAscent=applyAscentStart(save,state,review.token).state;
 const encoded=encodeSave(save);
 assert.equal(encoded.saveEncoding,3);assert.ok(encoded.inventory.items.some(row=>Array.isArray(row)&&row[0]===save.inventory.items[0].uid));
 assert.deepEqual(decodeSave(JSON.parse(JSON.stringify(encoded))).inventory,save.inventory);
 const loaded=restore(JSON.parse(JSON.stringify(encoded)),now);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);
 assert.deepEqual(gearOf(loaded),gearOf(restore(JSON.parse(JSON.stringify(save)),now)));
});
test('malformed gear tables and old versions are rejected without touching the original',()=>{
 const encoded=encodeSave(richSave());
 for(const edit of [save=>{save.inventory.items[1].n=0;},save=>{save.inventory.items[1].u=save.inventory.items[1].u.slice(0,-1);},save=>{save.inventory.items[1].extra=true;},save=>{save.version=35;}]){
  const bad=structuredClone(encoded);edit(bad);const raw=JSON.stringify(bad);
  assert.throws(()=>decodeSave(bad),/compact data/);assert.equal(JSON.stringify(bad),raw);assert.match(validateCloudSave(bad),/invalid compact data/);
 }
});
test('a format 35 device save is archived before the format 36 gear write',async()=>{
 const storage=new Memory(),key='campaign',old=richSave();old.version=35;const raw=JSON.stringify(old);
 storage.setItem(key,raw);const modern=restore(JSON.parse(raw),now);assert.equal(modern.version,SAVE_FORMAT_VERSION);
 assert.equal((await createDeviceSaveGuard(storage,key).write(modern)).ok,true);
 assert.equal(storage.getItem(key+'-format-backup'),raw);
 const stored=JSON.parse(storage.getItem(key));
 assert.equal(stored.version,SAVE_FORMAT_VERSION);assert.equal(stored.saveEncoding,4);
 assert.deepEqual(gearOf(decodeSave(stored)),gearOf(modern));
});
test('cloud sync accepts format 36 and rejects a gear-format downgrade',()=>{
 const older=richSave();older.version=35;const modern=encodeSave(restore(JSON.parse(JSON.stringify(older)),now));
 assert.equal(modern.version,SAVE_FORMAT_VERSION);assert.equal(validateCloudSave(modern),null);assert.equal(validateCloudSave(older),null);
 assert.equal(validateCloudSaveVersionTransition(older,modern),null);
 assert.match(validateCloudSaveVersionTransition(modern,{...decodeSave(modern),version:35}),/newer game version/);
 assert.equal(MAX_SAVE_BYTES,250_000);
});
test('the dense legal save keeps a much larger bag under the unchanged cloud cap',()=>{
 const report=gearCapacityReport();
 assert.deepEqual(report.rows,[
  {count:180,current:256537,next:215908,currentEncoding:2,nextEncoding:4},
  {count:500,current:301197,next:223815,currentEncoding:2,nextEncoding:4},
  {count:1000,current:368197,next:234483,currentEncoding:2,nextEncoding:4},
  {count:2000,current:502197,next:255816,currentEncoding:2,nextEncoding:4}
 ]);
 assert.equal(report.perStoredItem.current,134);assert.equal(report.perStoredItem.next,22);
 assert.equal(report.perEquippedItem.current,187);assert.equal(report.perEquippedItem.next,97);
 assert.equal(report.maxWithHeadroom,1258);assert.equal(report.maxBytes,239987);
 assert.equal(GEAR_CLOUD_LIMIT,250000);assert.equal(GEAR_HEADROOM_BYTES,10000);
 assert.ok(report.rows.find(row=>row.count===1000).next<GEAR_CLOUD_LIMIT);
 assert.ok(report.rows.find(row=>row.count===2000).next>GEAR_CLOUD_LIMIT);
 const base=denseGearBase();
 for(const count of [180,500,1258]){
  const save=withGearCount(base,count);save.version=SAVE_FORMAT_VERSION;const before=JSON.stringify(save),encoded=encodeSave(save);
  assert.equal(encoded.saveEncoding,4);assert.equal(JSON.stringify(save),before);
  assert.deepEqual(decodeSave(JSON.parse(JSON.stringify(encoded))),save);
  assert.ok(Buffer.byteLength(JSON.stringify(encoded))<=GEAR_CLOUD_LIMIT-GEAR_HEADROOM_BYTES);
 }
 assert.ok(encodedGearBytes(withGearCount(base,1259),SAVE_FORMAT_VERSION).bytes>GEAR_CLOUD_LIMIT-GEAR_HEADROOM_BYTES);
 assert.equal(encodedGearBytes(withGearCount(base,180),35).encoding,2);
});
