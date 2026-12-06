import test from 'node:test';
import assert from 'node:assert/strict';
import {EQUIPMENT_SETS,SET_EQUIPMENT,setsForItems,setBonusesForItems,setsForBoss,setSources,setTurnEffect,setIncomingMultiplier} from '../src/equipmentSets.js';
 import {EQUIPMENT,TIER_LEGENDARIES,equipmentSetBonuses,equipmentStats,gearDefinition,itemNumbers,equipGear,unequipGear,compareGear,autoEquipBest,rollEncounterLoot,rollDungeonLoot,awardGear,hasMutantLootCapacity,firstClearGuardianGear,salvageGear,setGearLocked,upgradeGear,inventoryCapacity} from '../src/equipment.js';
import {newSave,restore,encounters} from '../src/game.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {repeatStage} from '../src/progression.js';
import {grantMutantDNA} from '../src/genetics.js';
import {startCrafting} from '../src/crafting.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,21,10),half=()=>.5;
const piece=(set,slot,tier=2,id=`${set}-${slot}-${tier}`)=>({uid:id,baseId:`set-${set}-${tier}-${slot}`,level:1,obtainedAt:now});
function loadout(set,count=3,tier=2){
 let s=newSave(now);s.bones=1000000;s.idle.stones=1000;s.idle.herbs=1000;
 const items=['fang','hide','relic'].slice(0,count).map(slot=>piece(set,slot,tier));
 s=awardGear(s,items);
 for(const i of items)s=equipGear(s,'rex',i.uid).save;
 return s;
}
const boss=id=>encounters.find(e=>e.mutation?.id===id);

test('four original sets contain 108 distinct tier-gated items without replacing existing gear',()=>{
 assert.equal(EQUIPMENT_SETS.length,4);assert.equal(SET_EQUIPMENT.length,108);
 assert.equal(new Set(EQUIPMENT.map(d=>d.id)).size,EQUIPMENT.length);
 assert.equal(TIER_LEGENDARIES.length,27);
 for(const s of EQUIPMENT_SETS)for(let t=2;t<=10;t++){
  const items=SET_EQUIPMENT.filter(i=>i.setId===s.id&&i.expeditionTier===t);
  assert.deepEqual(items.map(i=>i.slot),['fang','hide','relic']);
  assert.ok(items.every(i=>i.unlock===(t-1)*1000+1&&i.rarity==='Legendary'));
 }
 assert.equal(gearDefinition('prime-fang').attack,110);
 assert.equal(gearDefinition('tier-2-fang').attack,220);
});
test('set counting rejects duplicate identities, same-slot copies and unknown gear',()=>{
 const a=piece('twinfang','fang');
 assert.equal(setsForItems([a,a,{...a,uid:'another'},piece('twinfang','fang',3),{uid:'bad',baseId:'bad'}])[0].count,1);
 assert.equal(setBonusesForItems([a]).proc,null);
 assert.equal(setBonusesForItems([a]).attack,0);
});
test('set tiers may mix, but pieces cannot combine across dinosaurs',()=>{
 let s=loadout('twinfang',1);
 const b=piece('twinfang','hide',5);s=awardGear(s,[b]);s=equipGear(s,'tri',b.uid).save;
 assert.equal(equipmentSetBonuses('rex',s.inventory).attack,0);
 assert.equal(equipmentSetBonuses('tri',s.inventory).attack,0);
 s=unequipGear(s,'tri','hide').save;s=equipGear(s,'rex',b.uid).save;
 assert.equal(equipmentSetBonuses('rex',s.inventory).attack,.12);
 const c=piece('twinfang','relic',10);s=awardGear(s,[c]);s=equipGear(s,'rex',c.uid).save;
 assert.equal(equipmentSetBonuses('rex',s.inventory).proc,'barrage');
 assert.equal(equipmentSetBonuses('rex',s.inventory).sets[0].count,3);
});
test('two-piece stats scale the equipment contribution once, not base dinosaur stats',()=>{
 for(const set of EQUIPMENT_SETS){
  const s=loadout(set.id,2),raw=['fang','hide'].map(slot=>itemNumbers(piece(set.id,slot)));
  const sum=k=>raw.reduce((n,x)=>n+x[k],0),stats=equipmentStats('rex',s.inventory);
  assert.equal(stats.attack,Math.round(sum('attack')*(1+set.attack)));
  assert.equal(stats.hp,Math.round(sum('hp')*(1+set.hp)));
  assert.equal(equipmentSetBonuses('rex',s.inventory).proc,null);
  assert.equal(s.dinos.find(d=>d.id==='rex').atk,23);
 }
});
test('comparison is pure, includes total set-stat deltas and identifies every lost threshold',()=>{
 let s=loadout('twinfang');const spare={uid:'replacement',baseId:'tier-4-fang',level:1,obtainedAt:now};s=awardGear(s,[spare]);
 const before=JSON.stringify(s),q=compareGear(s,'rex',spare.uid);
 assert.equal(q.ok,true);assert.equal(q.lost.length,1);assert.equal(q.lost[0].pieces,3);
 assert.equal(q.gained.length,0);assert.equal(q.after.attack-q.before.attack,q.delta.attack);
 assert.equal(JSON.stringify(s),before);
 s=unequipGear(s,'rex','relic').save;
 const two=compareGear(s,'rex',spare.uid);assert.equal(two.lost[0].pieces,2);
 assert.equal(compareGear(s,'rex','missing').ok,false);
});
test('fitting a second or third matching piece reports a gained bonus, retaining replaced items',()=>{
 let s=loadout('ironhide',1);const b=piece('ironhide','hide'),c=piece('ironhide','relic');s=awardGear(s,[b,c]);
 let q=compareGear(s,'rex',b.uid);assert.equal(q.gained[0].pieces,2);
 s=equipGear(s,'rex',b.uid).save;q=compareGear(s,'rex',c.uid);assert.equal(q.gained[0].pieces,3);
 assert.ok(s.inventory.items.some(i=>i.uid==='starter-weapon'));
});
test('auto-equip preserves complete sets even for a much higher raw-stat non-set item',()=>{
 let s=loadout('lifebloom');s=awardGear(s,[{uid:'huge',baseId:'tier-10-fang',level:10,obtainedAt:now}]);
 const before=JSON.stringify(s),result=autoEquipBest(s,['rex']);
 assert.equal(result.ok,false);assert.match(result.reason,/without breaking/);assert.equal(JSON.stringify(s),before);
});
test('auto-equip upgrades within a set, preserves locks and never takes another dinosaur’s gear',()=>{
 let s=loadout('twinfang');const upgrade=piece('twinfang','fang',3),other=piece('twinfang','fang',10);
 upgrade.locked=true;s=awardGear(s,[upgrade,other]);s=equipGear(s,'tri',other.uid).save;
 const r=autoEquipBest(s,['rex']);assert.equal(r.ok,true);
 assert.equal(r.save.inventory.equipped.rex.fang,upgrade.uid);
 assert.equal(r.save.inventory.equipped.tri.fang,other.uid);
 assert.equal(equipmentSetBonuses('rex',r.save.inventory).proc,'barrage');
 assert.equal(r.save.inventory.items.find(i=>i.uid===upgrade.uid).locked,true);
 assert.equal(autoEquipBest(r.save,['rex']).ok,false);
});
test('boss loot tables cover all six mutations and never leak into normal encounters',()=>{
 for(const id of ['twin-rex','apex-chimera','abyss-splicer','ironjaw','void-stalker','frosthowl']){
  const e=boss(id),allowed=new Set(setsForBoss(id).map(s=>s.id));assert.ok(e);assert.ok(allowed.size);
  for(let n=0;n<12;n++){
   const loot=rollEncounterLoot(e,1,()=>n/12,now);assert.equal(loot.length,1);
   const d=gearDefinition(loot[0].baseId);assert.ok(allowed.has(d.setId));assert.equal(d.expeditionTier,e.tier);
  }
 }
 for(const e of [encounters[9],encounters.find(e=>e.tier===5&&e.boss&&!e.mutation)]){
  assert.ok(rollEncounterLoot(e,10,()=>0,now).every(i=>!gearDefinition(i.baseId).setId));
 }
 assert.ok(rollDungeonLoot({minStage:5000},true,()=>0,now,5000).every(i=>!gearDefinition(i.baseId).setId));
});
test('shared loot tables give each set-slot pair one equal interval, including boundary rolls',()=>{
 const e=boss('apex-chimera'),bins=setsForBoss(e.mutation.id).flatMap(s=>['fang','hide','relic'].map(slot=>`${s.id}:${slot}`));
 const outcomes=Array.from({length:6},(_,i)=>{
  const d=gearDefinition(rollEncounterLoot(e,1,()=>(i+.5)/6,now)[0].baseId);return `${d.setId}:${d.slot}`;
 });
 assert.deepEqual(outcomes,bins);
 assert.equal(rollEncounterLoot(e,1,()=>1,now).length,1);
 assert.equal(rollEncounterLoot(e,1,()=>NaN,now).length,1);
});
test('ten-run mutant sweeps return ten unique item identities at the correct tier',()=>{
 const e=encounters.find(e=>e.tier===10&&e.mutation),drops=rollEncounterLoot(e,10,half,now);
 assert.equal(drops.length,10);assert.equal(new Set(drops.map(i=>i.uid)).size,10);
 assert.ok(drops.every(i=>gearDefinition(i.baseId).expeditionTier===10));
 assert.equal(rollEncounterLoot(e,11,half,now).length,0);
});
test('source guide has real encounter sources for every set in every tier without changing progress',()=>{
 const s=newSave(now),before=JSON.stringify(s);
 for(const set of EQUIPMENT_SETS)for(let tier=2;tier<=10;tier++){
  const sources=setSources(encounters,set.id,tier);assert.ok(sources.length>0,`${set.id} tier ${tier}`);
  assert.ok(sources.every(e=>e.boss&&e.tier===tier&&set.bosses.includes(e.mutation?.id)));
 }
 assert.deepEqual(setSources(encounters,'no',2),[]);assert.deepEqual(setSources(encounters,'twinfang',1),[]);
 assert.equal(JSON.stringify(s),before);assert.equal(s.stage,1);
});
test('capacity reserves first-clear artifact, replay set drop, and every sweep before spending stamina',()=>{
 const e=boss('twin-rex'),base=newSave(now);
 const inventory=count=>({items:Array.from({length:count},(_,i)=>({uid:`bag-${i}`,baseId:'bone-claws',level:1})),equipped:{}});
 const cap=inventoryCapacity({...base,stage:e.global});
 assert.equal(hasMutantLootCapacity({...base,stage:e.global,inventory:inventory(cap-1)},e),false);
 assert.equal(hasMutantLootCapacity({...base,stage:e.global,inventory:inventory(cap-2)},e),true);
 assert.equal(hasMutantLootCapacity({...base,stage:e.global+1,inventory:inventory(cap-1)},e),true);
 assert.equal(hasMutantLootCapacity({...base,stage:e.global+1,inventory:inventory(cap)},e),false);
 let s={...base,stage:e.global+1,inventory:inventory(cap-3)},before=JSON.stringify(s);
 assert.equal(repeatStage(s,e,5,now).ok,false);assert.equal(JSON.stringify(s),before);
 s.inventory=inventory(cap-2);const quickSweep=repeatStage(s,e,2,now);assert.equal(quickSweep.ok,true);
 const quickDrops=awardGear(quickSweep.save,rollEncounterLoot(e,2,half,now));assert.equal(quickDrops.inventory.items.length,cap);
 assert.equal(quickDrops.stamina.value,98);
 s.inventory=inventory(cap-5);const sweep=repeatStage(s,e,5,now);assert.equal(sweep.ok,true);
 const awarded=awardGear(sweep.save,rollEncounterLoot(e,5,half,now));assert.equal(awarded.inventory.items.length,cap);
 assert.equal(awarded.stamina.value,95);
});
test('repeatable set loot does not duplicate first-clear DNA or remove old artifact rewards',()=>{
 const e=boss('twin-rex'),s={...newSave(now),stage:e.global+1};
 const dna=grantMutantDNA(s,e);assert.equal(dna.ok,true);
 const drops=rollEncounterLoot(e,1,half,now);assert.equal(gearDefinition(drops[0].baseId).setId,'twinfang');
 const after=awardGear(dna.save,drops);assert.equal(grantMutantDNA(after,e).ok,false);
 const artifact=firstClearGuardianGear(e,now);assert.equal(artifact.length,1);assert.ok(!gearDefinition(artifact[0].baseId).setId);
});
test('new set pieces round-trip with upgrades/locks while preserving live skill and workshop state',()=>{
 let s=loadout('venomheart');s.campSkills.skills.forage.xp=100;
 s=startCrafting(s,'field-tonic',1,now).save;
 s=setGearLocked(s,'venomheart-fang-2',true).save;s=upgradeGear(s,'venomheart-fang-2').save;
 const restored=restore(JSON.parse(JSON.stringify(s)));
 assert.deepEqual(restored.campSkills,s.campSkills);assert.deepEqual(restored.workshop,s.workshop);
 assert.deepEqual(restored.inventory,s.inventory);assert.equal(restored.bones,s.bones);
 assert.equal(validateCloudSave(restored),null);
 assert.equal(salvageGear(restored,'venomheart-fang-2').ok,false);
 const free=piece('ironhide','fang',4,'spare-set');s=awardGear(s,[free]);s=setGearLocked(s,free.uid,true).save;
 assert.equal(salvageGear(s,free.uid).ok,false);s=setGearLocked(s,free.uid,false).save;
 assert.equal(salvageGear(s,free.uid).ok,true);
});
test('existing non-set inventory and legacy missing skill data still restore unchanged',()=>{
 const s=newSave(now),old=JSON.parse(JSON.stringify(s));delete old.campSkills;delete old.workshop;
 const restored=restore(old);assert.deepEqual(restored.inventory,s.inventory);
 assert.equal(restored.dinos.length,s.dinos.length);assert.equal(restored.stage,1);
 assert.equal(equipmentSetBonuses('rex',restored.inventory).proc,null);
});
// Fixed combat fixtures isolate each proc from gear-stat differences and abilities.
function fixture(proc=null,turn=0){
 const unit={id:'wearer',name:'Wearer',hp:1000,max:1000,attack:100,skill:'',role:'Fighter',diet:'Unknown',setBonus:{proc,sets:[]}};
 return {units:[unit],enemyHP:10000,enemyMax:10000,heroHP:1000,heroMax:1000,turn,synergies:[],feed:[],ended:false,bossPhase:'NORMAL'};
}
const enemy={...encounters[0],power:100,boss:false,mutation:null};
test('Twinfang procs exactly every third round; two-piece sets have no special attack',()=>{
 for(let turn=0;turn<7;turn++){
  const normal=advanceBattle(fixture(null,turn),enemy,half),proc=advanceBattle(fixture('barrage',turn),enemy,half);
  assert.equal(proc.last.damage,normal.last.damage+((turn+1)%3===0?25:0));
 }
 assert.equal(setTurnEffect(null,2,100,1000).bonus,0);
});
test('Venomheart adds 12% Attack on each living wearer strike, without stacking saved damage',()=>{
 const a=advanceBattle(fixture(null),enemy,half),b=advanceBattle(fixture('venom'),enemy,half);
 assert.equal(b.last.damage-a.last.damage,12);
 assert.ok(b.feed.some(x=>x.includes('VENOMHEART')));
 assert.equal(fixture('venom').units[0].attack,100);
});
test('Ironhide reduces normal hits, rank signature attacks and mutant extra attacks',()=>{
 assert.equal(setIncomingMultiplier(null),1);assert.equal(setIncomingMultiplier('bulwark'),.9);
 for(const [e,turn] of [[enemy,0],[{...enemy,boss:true},2],[{...enemy,boss:true,mutation:boss('twin-rex').mutation},1],[{...enemy,boss:true,mutation:boss('abyss-splicer').mutation},2]]){
  const normal=advanceBattle(fixture(null,turn),e,half),armored=advanceBattle(fixture('bulwark',turn),e,half);
  assert.ok(armored.last.reply<normal.last.reply);
  assert.ok(Math.abs(armored.last.reply-normal.last.reply*.9)<=2);
 }
});
test('Lifebloom heals the most injured living pack member, caps healing and never revives',()=>{
 const state=fixture('bloom');state.units.push({...state.units[0],id:'ally',name:'Ally',hp:100,max:1000,setBonus:{proc:null,sets:[]}});
 state.units.push({...state.units[0],id:'dead',name:'Dead',hp:0,setBonus:{proc:null,sets:[]}});
 const before=JSON.stringify(state),after=advanceBattle(state,{...enemy,power:0},half);
 assert.equal(after.last.heal,20);assert.equal(after.units.find(u=>u.id==='dead').hp,0);assert.equal(JSON.stringify(state),before);
 const near=fixture('bloom');near.units[0].hp=995;
 assert.equal(advanceBattle(near,{...enemy,power:0},half).last.heal,5);
 assert.equal(advanceBattle(fixture('bloom'),enemy,half).last.heal,0);
});
test('battle freezes the set loadout at start and ended battles cannot reapply procs',()=>{
 let s=loadout('twinfang');const party=s.dinos.filter(d=>s.active.includes(d.id)),battle=createBattle(enemy,party,s);
 assert.equal(battle.units.find(u=>u.id==='rex').setBonus.proc,'barrage');
 s=unequipGear(s,'rex','relic').save;assert.equal(equipmentSetBonuses('rex',s.inventory).proc,null);
 assert.equal(battle.units.find(u=>u.id==='rex').setBonus.proc,'barrage');
 const ended={...fixture('bloom'),ended:true};assert.equal(advanceBattle(ended,enemy,half),ended);
});

test('a reviewed spare upgrade replaces Stone and consumes only the exact unprotected copy',async()=>{
 const {duplicateSetUpgrade}=await import('../src/equipment.js');
 const {newSave}=await import('../src/game.js');
 const save={...newSave(0),stage:1002};
 const baseId='set-twinfang-2-fang';
 const target={uid:'target',baseId,level:1},spare={uid:'spare',baseId,level:1};
 save.inventory.items.push(target,spare);
 const apply=state=>duplicateSetUpgrade(state,'target','spare',1);
 assert.equal(apply({...save,stage:1001}).ok,false);
 assert.equal(apply({...save,inventory:{...save.inventory,items:[target,{...spare,locked:true}]}}).ok,false);
 assert.equal(apply({...save,inventory:{...save.inventory,equipped:{rex:{fang:'spare'}}}}).ok,false);
 const result=apply(save);
 assert.ok(result.ok,result.reason);
 assert.equal(result.save.inventory.items.find(item=>item.uid==='target').level,2);
 assert.equal(result.save.inventory.items.some(item=>item.uid==='spare'),false);
 assert.equal(result.save.bones,save.bones-120);
 assert.deepEqual(result.save.idle,save.idle);
 assert.equal(apply(result.save).ok,false);
});
