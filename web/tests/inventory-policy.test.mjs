import test from 'node:test';
import assert from 'node:assert/strict';
import {auditSalvageSelection} from '../scripts/lib/inventory-policy.mjs';
import {newSave} from '../src/game.js';
import {makeGear,salvageGear,EQUIPMENT} from '../src/equipment.js';

test('audit keeps equipped/locked items and three strongest spare pieces per set and slot',()=>{
 const save=newSave(1000),items=[];
 for(const tier of [2,3,4,5,6])items.push(makeGear('set-ironhide-'+tier+'-hide',tier));
 const upgraded=makeGear('set-ironhide-2-hide',10);upgraded.level=10;items.push(upgraded);
 const locked=makeGear('set-ironhide-2-hide',11);locked.locked=true;items.push(locked);
 const equipped=makeGear('set-ironhide-2-hide',12);items.push(equipped);
 const otherSlot=makeGear('set-ironhide-2-fang',13),otherSet=makeGear('set-twinfang-2-hide',14);
 save.inventory.items.push(...items,otherSlot,otherSet);
 save.inventory.equipped.tri.hide=equipped.uid;
 const before=JSON.stringify(save),selected=auditSalvageSelection(save);
 assert.equal(JSON.stringify(save),before);
 assert.ok(!selected.some(i=>[locked.uid,equipped.uid,otherSlot.uid,otherSet.uid].includes(i.uid)));
 const retained=items.filter(i=>!i.locked&&i.uid!==equipped.uid&&!selected.includes(i));
 assert.equal(retained.length,3);
 assert.deepEqual(retained.map(i=>i.baseId).sort(),['set-ironhide-4-hide','set-ironhide-5-hide','set-ironhide-6-hide']);
 const result=salvageGear(save,selected.map(i=>i.uid));
 assert.equal(result.ok,true);assert.equal(result.count,selected.length);
 assert.equal(result.save.inventory.equipped.tri.hide,equipped.uid);
 assert.ok(result.save.inventory.items.some(i=>i.uid===locked.uid));
 assert.equal(result.save.bones,save.bones+result.reward.bones);
 assert.equal(result.save.idle.stones,save.idle.stones+result.reward.stones);
});

test('keep-all preserves set duplicates and an invalid policy cannot silently salvage them',()=>{
 const save=newSave(1000);
 save.inventory.items.push(...Array.from({length:8},(_,i)=>makeGear('set-ironhide-2-hide',i+1)));
 assert.equal(auditSalvageSelection(save,'keep-all').filter(i=>i.baseId.startsWith('set-')).length,0);
 assert.equal(auditSalvageSelection(save,'keep-best-three').filter(i=>i.baseId.startsWith('set-')).length,5);
 assert.throws(()=>auditSalvageSelection(save,'discard-all'));
});


test('upgraded spare strength outranks bare tier and Ancient gear remains protected',()=>{
 const save=newSave(1000);
 const upgraded=Array.from({length:3},(_,i)=>({...makeGear('set-lifebloom-2-fang',i+1),level:10}));
 const bare=makeGear('set-lifebloom-3-fang',10);
 const ancient=makeGear(EQUIPMENT.find(item=>item.ancientId).id,11);
 save.inventory.items.push(...upgraded,bare,ancient);
 const selected=auditSalvageSelection(save);
 assert.ok(selected.some(item=>item.uid===bare.uid));
 assert.ok(!selected.some(item=>[...upgraded,ancient].some(kept=>kept.uid===item.uid)));
});
