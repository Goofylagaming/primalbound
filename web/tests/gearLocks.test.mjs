import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {setGearLocked,equipGear,upgradeGear,salvageGear,normalizeInventory,EQUIPMENT,makeGear} from '../src/equipment.js';
import {quoteGearSalvage} from '../src/gearSalvage.js';
const fresh=()=>{const s=newSave();return {...s,bones:10000,idle:{...s.idle,stones:100},inventory:{...s.inventory,items:[...s.inventory.items,{uid:'spare',baseId:'bone-claws',level:1,obtainedAt:0}]}};};
test('lock and unlock change only the requested item and persist in save roundtrip',()=>{
 const s=fresh(),before=JSON.stringify(s),locked=setGearLocked(s,'spare',true);
 assert.equal(locked.ok,true);assert.equal(locked.save.inventory.items.find(x=>x.uid==='spare').locked,true);
 assert.equal(restore(JSON.parse(JSON.stringify(locked.save))).inventory.items.find(x=>x.uid==='spare').locked,true);
 assert.deepEqual(locked.save.inventory.equipped,s.inventory.equipped);assert.equal(JSON.stringify(s),before);
 const unlocked=setGearLocked(locked.save,'spare',false);assert.equal(unlocked.ok,true);assert.deepEqual(unlocked.save,s);
 assert.equal(setGearLocked(s,'missing',true).ok,false);assert.equal(setGearLocked(s,'spare','true').ok,false);
});
test('single and bulk breakdown reject locked items atomically, including stale review',()=>{
 const s=fresh();s.inventory.items.push({uid:'extra',baseId:'flint-fangs',level:1});
 const quote=quoteGearSalvage(s,['spare','extra'],EQUIPMENT);assert.equal(quote.ok,true);
 const locked=setGearLocked(s,'spare',true).save,before=JSON.stringify(locked);
 assert.equal(salvageGear(locked,'spare').ok,false);assert.equal(salvageGear(locked,quote.ids).ok,false);assert.equal(JSON.stringify(locked),before);
 const unlocked=setGearLocked(locked,'spare',false).save;assert.equal(salvageGear(unlocked,quote.ids).ok,true);
});
test('locking does not prevent equipping or upgrading, nor remove protection during upgrade',()=>{
 const s=setGearLocked(fresh(),'spare',true).save;
 const equipped=equipGear(s,'rex','spare');assert.equal(equipped.ok,true);
 const upgraded=upgradeGear(equipped.save,'spare');assert.equal(upgraded.ok,true);
 assert.equal(upgraded.save.inventory.items.find(x=>x.uid==='spare').locked,true);assert.equal(upgraded.save.inventory.items.find(x=>x.uid==='spare').level,2);
 assert.equal(salvageGear(upgraded.save,'spare').ok,false);
});
