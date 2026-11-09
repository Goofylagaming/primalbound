import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters} from '../src/game.js';
import {createBattle} from '../src/combatV2.js';
import {formationOrder} from '../src/packPresets.js';
import {inspectCombatBuild,compareCombatBuilds,COMBAT_PROFILE_BASIS} from '../src/combatBuildProfile.js';
import {reviewEquipmentBuild,applyEquipmentBuild} from '../src/equipmentBuilds.js';
const now=1794175200000;
const fresh=()=>newSave(now);
const freeze=value=>{if(value&&typeof value==='object'){Object.freeze(value);for(const child of Object.values(value))freeze(child);}return value;};

test('profile values match the real campaign battle constructor, not a parallel rating',()=>{
 const s=fresh(),crew=formationOrder(s),battle=createBattle(encounters[s.stage-1],crew.map(id=>s.dinos.find(d=>d.id===id)),s),r=inspectCombatBuild(s);
 assert.equal(r.ok,true,r.reason);assert.equal(r.profile.basis,COMBAT_PROFILE_BASIS);
 assert.equal(r.profile.startingHealth,battle.heroMax);assert.equal(r.profile.startingAttack,battle.units.reduce((n,u)=>n+u.attack,0));
 assert.deepEqual(r.profile.units.map(u=>[u.id,u.position,u.startingAttack,u.startingHealth]),battle.units.map(u=>[u.id,u.position,u.attack,u.max]));
 assert.deepEqual(r.profile.synergies,battle.synergies);assert.deepEqual(r.profile.formationSynergy,battle.formationSynergy);
 assert.equal(Object.hasOwn(r.profile,'winChance'),false);assert.equal(Object.hasOwn(r.profile,'power'),false);
 assert.match(r.profile.notice,/not predicted damage/);
});
test('inspection works on a deeply frozen save and awards or changes nothing',()=>{
 const s=freeze(fresh()),before=JSON.stringify(s),r=inspectCombatBuild(s);assert.equal(r.ok,true,r.reason);assert.equal(JSON.stringify(s),before);
});
test('requested formation is explicit and does not reorder the active pack',()=>{
 const s=fresh(),before=structuredClone(s),r=inspectCombatBuild(s,['tri','raptor','rex']);assert.equal(r.ok,true,r.reason);
 assert.deepEqual(r.profile.formation,['tri','raptor','rex']);assert.equal(r.profile.units[0].position,'frontline');
 assert.equal(r.profile.units[0].positionBonus.id,'intercept');assert.deepEqual(s,before);
});
test('identical setups have zero deltas',()=>{
 const s=fresh(),r=compareCombatBuilds(s,structuredClone(s));assert.equal(r.ok,true,r.reason);assert.deepEqual(r.delta,{startingAttack:0,startingHealth:0});
});
test('saved-loadout comparison uses the exact atomic equipment and formation result without applying it',()=>{
 const s=fresh(),crew=['tri','raptor','rex'];
 const recorded=applyEquipmentBuild(s,reviewEquipmentBuild(s,{kind:'save',slot:0,name:'Comparison build',crew}));assert.equal(recorded.ok,true,recorded.reason);
 const before={...recorded.save,active:['rex'],formation:['rex'],inventory:{...recorded.save.inventory,equipped:{rex:{},tri:{},raptor:{}}}};
 const raw=JSON.stringify(before),applied=applyEquipmentBuild(before,reviewEquipmentBuild(before,{kind:'activate',slot:0}));assert.equal(applied.ok,true,applied.reason);
 const r=compareCombatBuilds(before,applied.save);assert.equal(r.ok,true,r.reason);assert.deepEqual(r.after.formation,crew);assert.deepEqual(r.before.formation,['rex']);
 assert.equal(r.delta.startingHealth,r.after.startingHealth-r.before.startingHealth);assert.equal(JSON.stringify(before),raw);
});
for(const crew of [[],['rex','rex'],['rex','tri','raptor','stego'],['not-owned'],[17],null])test('invalid crew rejected '+JSON.stringify(crew),()=>{
 const s=fresh(),before=JSON.stringify(s);assert.equal(inspectCombatBuild(s,crew).ok,false);assert.equal(JSON.stringify(s),before);
});
test('retirement and valid mission eligibility are taken from the live combat engine',()=>{
 const assignments=[
  s=>s.dinos.find(d=>d.id==='rex').retired=true,
  s=>{s.active=['tri','raptor'];s.formation=['tri','raptor'];s.missions.active=[{id:'mission-1',edition:1,missionId:'fernwood-foraging',members:['rex'],startedAt:now,readyAt:now+15*60000,bonus:0}];}
 ];
 for(const edit of assignments){
  const s=fresh();edit(s);const before=JSON.stringify(s);assert.equal(inspectCombatBuild(s,['rex']).ok,false);assert.equal(JSON.stringify(s),before);
 }
});
test('returned arrays and effect objects are independent of the input and other inspections',()=>{
 const s=fresh(),r=inspectCombatBuild(s,['tri','rex']),again=inspectCombatBuild(s,['tri','rex']);assert.equal(r.ok,true,r.reason);
 r.profile.formation.push('invented');r.profile.units[0].positionBonus.incoming=99;r.profile.synergies.length=0;
 assert.deepEqual(inspectCombatBuild(s,['tri','rex']),again);
});
test('current growth and equipped item upgrades are reflected without cached or fabricated bonuses',()=>{
 const s=fresh(),changed=structuredClone(s);changed.inventory.items.forEach(item=>item.level=2);
 const r=compareCombatBuilds(s,changed);assert.equal(r.ok,true,r.reason);assert.ok(r.delta.startingAttack>0||r.delta.startingHealth>0);
 const crew=formationOrder(changed),battle=createBattle(encounters[0],crew.map(id=>changed.dinos.find(d=>d.id===id)),changed);
 assert.equal(r.after.startingHealth,battle.heroMax);assert.equal(r.after.startingAttack,battle.units.reduce((n,u)=>n+u.attack,0));
});
test('JSON and restore round-trip preserve the same build analysis',()=>{
 const s=fresh(),loaded=restore(JSON.parse(JSON.stringify(s)),now);assert.deepEqual(inspectCombatBuild(loaded),inspectCombatBuild(s));
});
test('invalid comparison identifies the failing side without changing valid data',()=>{
 const s=fresh();assert.equal(compareCombatBuilds({},s).side,'before');assert.equal(compareCombatBuilds(s,{}).side,'after');
});
