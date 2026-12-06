import test from 'node:test';
import assert from 'node:assert/strict';
import {equipmentBuildEditReason,reviewBuildActivation} from '../src/equipmentBuildActivation.js';

const fresh=()=>({
 active:['old'],formation:['old'],
 dinos:['old','rex','tri','raptor','other'].map(id=>({id,owned:true})),
 inventory:{items:[],equipped:{}},equipmentBuilds:{version:1,builds:[]},
 bones:123,idle:{stones:45},missions:{active:[]},operations:{active:null},
 dungeons:{active:null},ancientHunts:{active:null}
});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value;};
const jobs=[
 ['mission',(s,id)=>s.missions.active=[{members:[id]}]],
 ['operation',(s,id)=>s.operations.active={crew:[id]}],
 ['dungeon',(s,id)=>s.dungeons.active={crew:[id]}],
 ['ancient hunt',(s,id)=>s.ancientHunts.active={snapshot:{crew:[id]}}]
];

test('activation reviews existing crew order without mutating a deeply frozen save',()=>{
 const s=freeze(fresh()),before=JSON.stringify(s),r=reviewBuildActivation(s,['tri','rex','raptor']);
 assert.equal(r.ok,true,r.reason);
 assert.deepEqual(r.activation,{before:['old'],beforeFormation:['old'],after:['tri','rex','raptor'],afterFormation:['tri','rex','raptor']});
 assert.equal(JSON.stringify(s),before);
});
for(const crew of [[],['rex','rex'],['rex','tri','raptor','old'],null,'rex',[17],['__proto__'],['x'.repeat(101)]]){
 test('rejects invalid formation '+JSON.stringify(crew),()=>{const s=fresh(),before=JSON.stringify(s);assert.equal(reviewBuildActivation(s,crew).ok,false);assert.equal(JSON.stringify(s),before);});
}
for(const crew of [['rex'],['rex','tri'],['tri','rex','raptor']]){
 test('allows '+crew.length+' owned companions in recorded order',()=>assert.deepEqual(reviewBuildActivation(fresh(),crew).activation.afterFormation,crew));
}
test('missing and unowned companions cannot activate',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='tri').owned=false;
 assert.equal(reviewBuildActivation(s,['tri']).ok,false);assert.equal(reviewBuildActivation(s,['missing']).ok,false);
});
test('owned must be a boolean, not a truthy imported value',()=>{const s=fresh();s.dinos.find(d=>d.id==='rex').owned='true';assert.equal(reviewBuildActivation(s,['rex']).ok,false);});
test('retired incoming companions block activation, unrelated retired companions do not',()=>{
 const s=fresh();s.dinos.find(d=>d.id==='rex').retired=true;
 assert.equal(reviewBuildActivation(s,['rex']).ok,false);assert.equal(reviewBuildActivation(s,['tri']).ok,true);
});
for(const context of [{battleActive:true},{battlePreparing:true}]){
 test('blocks live battle context '+JSON.stringify(context),()=>assert.equal(reviewBuildActivation(fresh(),['rex'],context).ok,false));
}
for(const [name,assign] of jobs){
 for(const id of ['rex','old'])test(name+' blocks '+(id==='rex'?'incoming':'outgoing')+' crew',()=>{
  const s=fresh();assign(s,id);const before=JSON.stringify(s);assert.equal(reviewBuildActivation(s,['rex']).ok,false);assert.equal(JSON.stringify(s),before);
 });
 test(name+' for an unrelated reserve is preserved and does not block',()=>{const s=fresh();assign(s,'other');assert.equal(reviewBuildActivation(s,['rex']).ok,true);});
}
test('current formation is included in locks even when its snapshot differs from active',()=>{
 const s=fresh();s.formation=['other'];s.dungeons.active={crew:['other']};assert.equal(reviewBuildActivation(s,['rex']).ok,false);
});
test('older saves without formation use active order without writing a migration',()=>{
 const s=fresh();delete s.formation;assert.deepEqual(reviewBuildActivation(s,['rex']).activation.beforeFormation,['old']);assert.equal(Object.hasOwn(s,'formation'),false);
});
test('returned arrays do not alias the save, requested crew, or each other',()=>{
 const s=fresh(),crew=['rex','tri'],r=reviewBuildActivation(s,crew);r.activation.before.push('bad');r.activation.beforeFormation.push('bad');r.activation.after.push('bad');
 assert.deepEqual(s.active,['old']);assert.deepEqual(s.formation,['old']);assert.deepEqual(crew,['rex','tri']);assert.deepEqual(r.activation.afterFormation,['rex','tri']);
});
test('gear-only guard remains scoped to the crew being equipped',()=>{
 const s=fresh();s.dungeons.active={crew:['old']};assert.equal(equipmentBuildEditReason(s,['rex']),null);assert.equal(reviewBuildActivation(s,['rex']).ok,false);
});
test('resource-only ticks do not change the activation review',()=>{
 const s=fresh(),r=reviewBuildActivation(s,['rex']);s.bones++;s.idle.stones++;assert.deepEqual(reviewBuildActivation(s,['rex']),r);
});
test('party membership and formation changes each change the activation review',()=>{
 const s=fresh(),r=reviewBuildActivation(s,['rex']);s.active=['tri'];assert.notDeepEqual(reviewBuildActivation(s,['rex']),r);
 const t=fresh();t.formation=['tri'];assert.notDeepEqual(reviewBuildActivation(t,['rex']),r);
});
