import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {reviewEquipmentBuild,applyEquipmentBuild} from '../src/equipmentBuilds.js';
import {compareCombatBuilds} from '../src/combatBuildProfile.js';
import {equipmentBuildComparison} from '../src/equipmentBuildComparison.js';
const now=1794175200000,crew=['tri','raptor','rex'];
function fixture(){const s=newSave(now),r=applyEquipmentBuild(s,reviewEquipmentBuild(s,{kind:'save',slot:0,name:'Comparison build',crew}));assert.equal(r.ok,true,r.reason);return {...r.save,active:['rex'],formation:['rex'],inventory:{...r.save.inventory,equipped:{rex:{},tri:{},raptor:{}}}};}
const plan=s=>reviewEquipmentBuild(s,{kind:'activate',slot:0});
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;};
test('review preview equals the actual canonical switch and mutates neither save nor plan',()=>{
 const s=freeze(fixture()),p=freeze(plan(s)),before=JSON.stringify([s,p]);
 const result=equipmentBuildComparison(s,p),applied=applyEquipmentBuild(s,p);
 assert.equal(result.ok,true,result.reason);assert.deepEqual(result,compareCombatBuilds(s,applied.save));
 assert.deepEqual(result.before.formation,['rex']);assert.deepEqual(result.after.formation,crew);
 assert.equal(JSON.stringify([s,p]),before);assert.equal(Object.hasOwn(result,'save'),false);
});
for(const kind of ['save','apply','remove'])test('metadata and gear-only '+kind+' do not pretend to switch the battle party',()=>{
 const s=fixture(),p=reviewEquipmentBuild(s,{kind,slot:0,name:'Test build',crew});assert.equal(equipmentBuildComparison(s,p).ok,false);
});
for(const [name,edit] of [
 ['formation',s=>s.formation=['tri']],['items',s=>s.inventory.items.pop()],
 ['saved record',s=>s.equipmentBuilds.builds[0].name='Other build'],
 ['retired crew',s=>s.dinos.find(d=>d.id==='tri').retired=true],
 ['Offline Journey',s=>s.offlineJourney={at:now}],
 ['Rift crew',s=>s.ancientRift={active:{snapshot:{crew:['rex']}}}]
])test('changed '+name+' rejects the preview rather than displaying a stale result',()=>{
 const s=fixture(),p=plan(s);edit(s);const before=JSON.stringify(s),r=equipmentBuildComparison(s,p);
 assert.equal(r.ok,false);assert.equal(Object.hasOwn(r,'after'),false);assert.equal(JSON.stringify(s),before);
});
test('new battle and preparation context block the preview',()=>{
 const s=fixture(),p=plan(s);for(const context of [{battleActive:true},{battlePreparing:true}])assert.equal(equipmentBuildComparison(s,p,context).ok,false);
});
test('forged proposed formation cannot influence the displayed combat values',()=>{
 const s=fixture(),p=plan(s);p.review.activation.after=['tri'];assert.equal(equipmentBuildComparison(s,p).ok,false);
});
test('wallet ticks retain the same preview and are never overwritten',()=>{
 const s=fixture(),p=plan(s),r=equipmentBuildComparison(s,p);s.bones+=123;s.idle.herbs+=10;
 const before=structuredClone(s);assert.deepEqual(equipmentBuildComparison(s,p),r);assert.deepEqual(s,before);
});
test('fresh and restored W61 presets generate identical read-only comparisons',()=>{
 const s=fixture(),restored=restore(JSON.parse(JSON.stringify(s)),now);
 assert.deepEqual(equipmentBuildComparison(s,plan(s)),equipmentBuildComparison(restored,plan(restored)));
});
test('profile reflects current companion level changes instead of cached loading-time values',()=>{
 const s=fixture(),p=plan(s),first=equipmentBuildComparison(s,p);s.dinos.find(d=>d.id==='rex').level+=10;
 const latest=equipmentBuildComparison(s,p);assert.equal(latest.ok,true,latest.reason);
 assert.notEqual(latest.before.startingAttack,first.before.startingAttack);
 assert.deepEqual(latest,compareCombatBuilds(s,applyEquipmentBuild(s,p).save));
});
