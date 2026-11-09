import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {reviewEquipmentBuild,applyEquipmentBuild,equipmentBuildAction} from '../src/equipmentBuilds.js';
import {reviewBuildActivation} from '../src/equipmentBuildActivation.js';
import {armOfflineJourney,settleOfflineJourney} from '../src/offlineJourney.js';
const now=1794175200000,crew=['tri','raptor','rex'];
const plan=(s,kind='activate')=>reviewEquipmentBuild(s,{kind,slot:0,name:'Field build',crew});
function recorded(){const s=newSave(now),r=applyEquipmentBuild(s,plan(s,'save'));assert.equal(r.ok,true,r.reason);return {...r.save,active:['rex'],formation:['rex']};}
for(const kind of ['apply','activate'])test(kind+' preserves a prepared Offline Journey and blocks setup changes',()=>{
 const s=recorded();s.autoAdvance=true;const armed=armOfflineJourney(s,now);assert.equal(armed.ok,true,armed.reason);
 const held=armed.save,before=structuredClone(held);assert.match(reviewEquipmentBuild(held,{kind,slot:0}).reason,/Offline Journey/);
 assert.deepEqual(held,before);assert.equal(settleOfflineJourney(held,now+60000).ok,true);
 for(const metadataKind of ['save','remove']){const r=applyEquipmentBuild(held,plan(held,metadataKind));assert.equal(r.ok,true,r.reason);assert.deepEqual(r.save.offlineJourney,held.offlineJourney);}
});
for(const id of ['rex','stego'])test('Rift assignment blocks incoming or outgoing crew '+id,()=>{
 const s=recorded();if(id==='stego'){s.active=['stego'];s.formation=['stego'];}
 s.ancientRift={active:{snapshot:{crew:[id]}}};const before=structuredClone(s);
 assert.match(plan(s).reason,/Ancient Rift/);assert.deepEqual(s,before);
});
test('an unrelated Rift snapshot does not block or change',()=>{
 const s=recorded();s.ancientRift={active:{snapshot:{crew:['stego']}}};const r=applyEquipmentBuild(s,plan(s));assert.equal(r.ok,true,r.reason);assert.deepEqual(r.save.ancientRift,s.ancientRift);
});
test('controller returns commit-time failure rather than a false success for a stale save',()=>{
 const s=recorded(),p=plan(s),changed=structuredClone(s);changed.formation=['raptor'];let committed;
 const result=equipmentBuildAction({planned:p,readSave:()=>s,setSave:fn=>{committed=fn(changed);}});
 assert.equal(result.ok,false);assert.equal(committed,changed);
});
test('controller returns the battle lock that appeared at commit time',()=>{
 const s=recorded(),p=plan(s);let context={},committed;
 const result=equipmentBuildAction({planned:p,readSave:()=>s,readContext:()=>context,setSave:fn=>{context={battlePreparing:true};committed=fn(s);}});
 assert.equal(result.ok,false);assert.match(result.reason,/battle/);assert.equal(committed,s);
});
test('controller returns the exact committed save, preserving newer currency',()=>{
 const s=recorded(),p=plan(s),changed={...s,bones:s.bones+73};let committed;
 const result=equipmentBuildAction({planned:p,readSave:()=>s,setSave:fn=>{committed=fn(changed);}});
 assert.equal(result.ok,true,result.reason);assert.equal(result.save,committed);assert.equal(committed.bones,changed.bones);assert.deepEqual(committed.active,crew);
});
test('controller never claims a change when its updater was not executed',()=>{
 const s=recorded();assert.equal(equipmentBuildAction({planned:plan(s),readSave:()=>s,setSave:()=>{}}).ok,false);
});
test('older save without formation still restores existing equipment records',()=>{
 const s=recorded();delete s.formation;const loaded=restore(JSON.parse(JSON.stringify(s)),now),p=plan(loaded),r=applyEquipmentBuild(loaded,p);
 assert.equal(r.ok,true,r.reason);assert.deepEqual(r.save.formation,crew);assert.deepEqual(r.save.equipmentBuilds,s.equipmentBuilds);
});
test('late Offline Journey preparation rejects a previously reviewed activation',()=>{
 const s=recorded(),p=plan(s);s.autoAdvance=true;const armed=armOfflineJourney(s,now);assert.equal(armed.ok,true,armed.reason);
 const before=structuredClone(armed.save),r=applyEquipmentBuild(armed.save,p);assert.equal(r.ok,false);assert.deepEqual(armed.save,before);
});
