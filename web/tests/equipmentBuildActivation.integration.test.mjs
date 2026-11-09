import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {reviewEquipmentBuild,applyEquipmentBuild,equipmentBuildAction} from '../src/equipmentBuilds.js';

const now=1794175200000,crew=['tri','raptor','rex'];
const plan=(save,kind='activate',extra={})=>reviewEquipmentBuild(save,{kind,slot:0,name:'Guardian crew',crew,...extra});
function recorded(){
 const s=newSave(now),result=applyEquipmentBuild(s,plan(s,'save'));
 assert.equal(result.ok,true,result.reason);
 return {...result.save,active:['rex'],formation:['rex']};
}
const preserved=save=>{const copy=structuredClone(save);delete copy.active;delete copy.formation;delete copy.inventory.equipped;return copy;};

test('W61 activation changes equipment, party and formation in one immutable save transition',()=>{
 const s=recorded();s.inventory.equipped={rex:{},tri:{},raptor:{}};
 const before=structuredClone(s),p=plan(s),r=applyEquipmentBuild(s,p);
 assert.equal(r.ok,true,r.reason);assert.deepEqual(s,before);
 assert.deepEqual(r.save.active,crew);assert.deepEqual(r.save.formation,crew);
 assert.deepEqual(r.save.inventory.equipped,{rex:{fang:'starter-weapon'},tri:{hide:'starter-armor'},raptor:{relic:'starter-relic'}});
 assert.deepEqual(preserved(r.save),preserved(before));
 assert.notEqual(r.save.active,r.save.formation);
});
test('W60 gear-only apply retains its review shape and never switches party',()=>{
 const s=recorded(),p=plan(s,'apply'),r=applyEquipmentBuild(s,p);
 assert.equal(r.ok,true,r.reason);assert.equal(Object.hasOwn(p.review,'activation'),false);
 assert.deepEqual(r.save.active,s.active);assert.deepEqual(r.save.formation,s.formation);
});
test('existing saved equipment records activate with no new save format or preset fields',()=>{
 const s=recorded(),r=applyEquipmentBuild(s,plan(s));assert.equal(r.ok,true,r.reason);
 assert.equal(r.save.version,s.version);assert.deepEqual(r.save.equipmentBuilds,s.equipmentBuilds);
 assert.deepEqual(Object.keys(r.save).sort(),Object.keys(s).sort());
 const loaded=restore(r.save,now);
 assert.deepEqual(loaded.active,crew);assert.deepEqual(loaded.formation,crew);
 assert.deepEqual(loaded.equipmentBuilds,s.equipmentBuilds);assert.deepEqual(loaded.inventory,r.save.inventory);
});
test('same item identities and empty slots apply without duplication or currency changes',()=>{
 const s=recorded();s.inventory.equipped={rex:{hide:'starter-armor'},tri:{fang:'starter-weapon'},raptor:{relic:'starter-relic'}};
 const r=applyEquipmentBuild(s,plan(s));assert.equal(r.ok,true,r.reason);
 const ids=Object.values(r.save.inventory.equipped).flatMap(Object.values);
 assert.equal(new Set(ids).size,ids.length);assert.equal(r.save.inventory.equipped.rex.hide,undefined);
 assert.deepEqual(r.save.inventory.items,s.inventory.items);assert.equal(r.save.bones,s.bones);assert.deepEqual(r.save.idle,s.idle);
});
for(const [label,edit] of [
 ['missing gear',s=>s.inventory.items.shift()],
 ['outside owner',s=>{s.inventory.equipped.rex={};s.inventory.equipped.stego={fang:'starter-weapon'};}],
 ['missing companion',s=>s.dinos=s.dinos.filter(d=>d.id!=='tri')],
 ['retired companion',s=>s.dinos.find(d=>d.id==='tri').retired=true],
 ['mission',s=>s.missions.active=[{members:['tri']}]],
 ['frozen assignment',s=>s.dungeons.active={crew:['tri']}]
])test('activation blocked by '+label+' leaves every save field unchanged',()=>{
 const s=recorded(),p=plan(s);edit(s);const before=structuredClone(s),r=applyEquipmentBuild(s,p);
 assert.equal(r.ok,false);assert.equal(Object.hasOwn(r,'save'),false);assert.deepEqual(s,before);
});
for(const [label,edit] of [
 ['party',s=>s.active=['raptor']],
 ['formation',s=>s.formation=['raptor']],
 ['gear upgrade',s=>s.inventory.items[0].level++],
 ['saved preset',s=>s.equipmentBuilds.builds[0].name='Changed build']
])test('stale '+label+' requires a fresh activation review',()=>{
 const s=recorded(),p=plan(s);edit(s);const before=structuredClone(s);
 assert.equal(applyEquipmentBuild(s,p).ok,false);assert.deepEqual(s,before);
});
test('caller-supplied formation, gear and activation modes cannot bypass canonical review',()=>{
 const s=recorded(),p=plan(s);
 for(const edit of [p=>p.review.activation.after=['stego'],p=>p.review.activation.afterFormation.reverse(),p=>p.review.build.gear[0].hide='invented',p=>p.review.choice.kind='apply']){
  const forged=structuredClone(p);edit(forged);assert.equal(applyEquipmentBuild(s,forged).ok,false);
 }
});
test('wallet ticks do not invalidate activation or overwrite earned currency',()=>{
 const s=recorded(),p=plan(s);s.bones+=1234;s.idle.stones+=20;
 const r=applyEquipmentBuild(s,p);assert.equal(r.ok,true,r.reason);assert.equal(r.save.bones,s.bones);assert.deepEqual(r.save.idle,s.idle);
});
test('metadata save and remove keep existing battle-safe, non-activating behaviour',()=>{
 const s=recorded();
 for(const kind of ['save','remove']){
  const p=reviewEquipmentBuild(s,{kind,slot:0,name:'Other build',crew},{battleActive:true});
  const r=applyEquipmentBuild(s,p,{battleActive:true});assert.equal(r.ok,true,r.reason);
  assert.deepEqual(r.save.active,s.active);assert.deepEqual(r.save.formation,s.formation);assert.deepEqual(r.save.inventory,s.inventory);
 }
});
test('controller rechecks party and battle state inside the state updater',()=>{
 const s=recorded(),p=plan(s);let committed;
 const changed=structuredClone(s);changed.formation=['raptor'];
 equipmentBuildAction({planned:p,readSave:()=>s,setSave:fn=>committed=fn(changed)});assert.equal(committed,changed);
 let context={};
 equipmentBuildAction({planned:p,readSave:()=>s,readContext:()=>context,setSave:fn=>{context={battlePreparing:true};committed=fn(s);}});assert.equal(committed,s);
});
test('activated save round-trips through JSON without new currency or item identities',()=>{
 const s=recorded(),r=applyEquipmentBuild(s,plan(s));assert.equal(r.ok,true,r.reason);
 const loaded=restore(JSON.parse(JSON.stringify(r.save)),now);
 assert.deepEqual(loaded.active,crew);assert.deepEqual(loaded.formation,crew);assert.deepEqual(loaded.inventory,r.save.inventory);
 assert.deepEqual(loaded.equipmentBuilds,s.equipmentBuilds);assert.equal(loaded.bones,s.bones);
});
