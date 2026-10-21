import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {setGearLocked,salvageGear,upgradeGear,equipGear,autoEquipBest,normalizeInventory} from '../src/equipment.js';
const now=Date.UTC(2026,9,21,9);
function fresh(){const s=newSave(now);s.bones=10000;s.idle.stones=100;s.inventory.items.push({uid:'spare',baseId:'serrated-blade',level:1,obtainedAt:now});return s;}
test('locked items cannot be broken down individually or as part of a bulk selection',()=>{
 const s=setGearLocked(fresh(),'spare',true).save;
 assert.equal(salvageGear(s,'spare').ok,false);assert.equal(salvageGear(s,['spare']).ok,false);
 const unlocked=setGearLocked(s,'spare',false).save;assert.equal(salvageGear(unlocked,'spare').ok,true);
 assert.equal(s.inventory.items.find(i=>i.uid==='spare').locked,true);
});
test('locks survive restoration, upgrading, manual equip and auto-equip',()=>{
 let s=setGearLocked(fresh(),'spare',true).save;
 s=restore(JSON.parse(JSON.stringify(s)),now);assert.equal(s.inventory.items.find(i=>i.uid==='spare').locked,true);
 s=upgradeGear(s,'spare').save;assert.equal(s.inventory.items.find(i=>i.uid==='spare').locked,true);
 const manual=equipGear(s,'rex','spare');assert.equal(manual.ok,true);
 const auto=autoEquipBest(s,['rex']);assert.equal(auto.ok,true);assert.equal(auto.save.inventory.items.find(i=>i.uid==='spare').locked,true);
});
test('lock state is rechecked at confirmation; nothing else in a bulk request is removed',()=>{
 const s=fresh();s.inventory.items.push({uid:'extra',baseId:'bone-claws',level:1,obtainedAt:now});
 const latest=setGearLocked(s,'spare',true).save,old=JSON.stringify(latest);
 assert.equal(salvageGear(latest,['extra','spare']).ok,false);assert.equal(JSON.stringify(latest),old);
});
test('invalid lock actions cannot fabricate items or alter inventory; old items remain compatible',()=>{
 const s=fresh();assert.equal(setGearLocked(s,'missing',true).ok,false);assert.equal(setGearLocked(s,'spare','true').ok,false);
 const normalized=normalizeInventory(s.inventory,s.active);assert.equal(normalized.items.length,4);assert.equal(normalized.items[0].locked,undefined);
});
