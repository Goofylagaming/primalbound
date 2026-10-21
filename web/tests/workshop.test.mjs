import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {xpForLevel} from '../src/campSkills.js';
import {RECIPES,normalizeWorkshop,quoteCraft,startCraft,craftingStatus,collectCraft,cancelCraft,drinkTonic,upgradeCamp} from '../src/workshop.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,21,9);
function fresh(){const s=newSave(now);s.bones=10000;s.idle.herbs=1000;s.idle.stones=1000;s.skills.xp.crafting=xpForLevel(25);return s;}
test('crafting quotes exact totals without consuming materials',()=>{
 const s=fresh(),before=JSON.stringify(s),q=quoteCraft(s,'field-tonic',5);
 assert.equal(q.ok,true);assert.deepEqual(q.cost,{bones:1250,herbs:40,stones:0});assert.equal(q.totalMs,450000);assert.equal(JSON.stringify(s),before);
 for(const n of [0,26,NaN,1.5,-1])assert.equal(quoteCraft(s,'field-tonic',n).ok,false);
});
test('recipe unlocks and all ingredient balances are checked before starting',()=>{
 const s=fresh();s.skills.xp.crafting=0;
 assert.equal(startCraft(s,'stone-shell',1,now).ok,false);
 s.bones=0;assert.equal(startCraft(s,'field-tonic',1,now).ok,false);
 s.bones=1000;s.idle.herbs=7;assert.equal(startCraft(s,'field-tonic',1,now).ok,false);
});
test('one prepaid order persists, rejects a second start, and pays no preview XP',()=>{
 const s=fresh(),r=startCraft(s,'field-tonic',5,now,'craft-test');assert.equal(r.ok,true);
 assert.equal(r.save.bones,8750);assert.equal(r.save.idle.herbs,960);assert.equal(r.save.skills.xp.crafting,s.skills.xp.crafting);
 assert.equal(startCraft(r.save,'field-tonic',1,now).ok,false);
 assert.equal(collectCraft(r.save,now+89999).ok,false);
 const restored=restore(JSON.parse(JSON.stringify(r.save)),now+90000);assert.deepEqual(restored.workshop,r.save.workshop);
 assert.equal(validateCloudSave(restored),null);
});
test('crafting claims outputs and XP once, including partial batches and reloads',()=>{
 let s=startCraft(fresh(),'field-tonic',3,now,'craft-persist').save;
 let r=collectCraft(s,now+90000);assert.equal(r.amount,1);assert.equal(r.save.workshop.tonics,1);assert.equal(r.save.workshop.order.claimed,1);
 assert.equal(collectCraft(r.save,now+90000).ok,false);
 const loaded=restore(JSON.parse(JSON.stringify(r.save)),now+270000);
 r=collectCraft(loaded,now+270000);assert.equal(r.amount,2);assert.equal(r.save.workshop.tonics,3);assert.equal(r.save.workshop.order,null);
 assert.equal(r.save.skills.actions['field-tonic'],3);assert.equal(r.save.skills.xp.crafting,s.skills.xp.crafting+60);
 assert.equal(collectCraft(r.save,now+1000000).ok,false);
});
test('craft mastery speeds new orders only; existing order duration survives progression/reload',()=>{
 const s=fresh();s.skills.actions['field-tonic']=249;
 const r=startCraft(s,'field-tonic',5,now,'craft-speed');assert.equal(r.unitMs,85500);
 const one=collectCraft(r.save,now+85500);assert.equal(one.save.skills.actions['field-tonic'],250);
 assert.equal(restore(one.save,now+85500).workshop.order.unitMs,85500);
 assert.equal(quoteCraft({...one.save,workshop:{tonics:1,order:null}},'field-tonic',1).unitMs,81000);
});
test('gear capacity delays output but never deletes prepaid items or grants uncollected XP',()=>{
 let s=startCraft(fresh(),'bone-claws',3,now,'craft-full').save;
 s.inventory.items=Array.from({length:120},(_,i)=>({uid:'held-'+i,baseId:'bone-claws',level:1,obtainedAt:now}));
 assert.equal(collectCraft(s,now+360000).ok,false);assert.equal(s.skills.actions['bone-claws'],0);
 s.inventory.items.pop();let r=collectCraft(s,now+360000);assert.equal(r.amount,1);assert.equal(r.save.inventory.items.length,120);assert.equal(r.save.workshop.order.claimed,1);
 assert.equal(collectCraft(r.save,now+360000).ok,false);
 r.save.inventory.items.splice(0,2);r=collectCraft(r.save,now+360000);assert.equal(r.amount,2);assert.equal(r.save.workshop.order,null);
 assert.equal(new Set(r.save.inventory.items.map(i=>i.uid)).size,120);
 assert.equal(r.save.skills.actions['bone-claws'],3);
});
test('cancellation refunds only unfinished items and refuses to discard completed rewards',()=>{
 const s=fresh(),r=startCraft(s,'field-tonic',3,now,'craft-refund');
 let c=cancelCraft(r.save,now+45000);assert.equal(c.ok,true);assert.equal(c.save.bones,s.bones);assert.equal(c.save.idle.herbs,s.idle.herbs);assert.equal(c.save.skills.actions['field-tonic'],0);
 assert.equal(cancelCraft(c.save,now+45000).ok,false);
 assert.equal(cancelCraft(r.save,now+90000).ok,false);
 const claimed=collectCraft(r.save,now+90000).save;
 c=cancelCraft(claimed,now+95000);assert.equal(c.ok,true);assert.equal(c.save.bones,s.bones-250);assert.equal(c.save.idle.herbs,s.idle.herbs-8);assert.equal(c.save.workshop.tonics,1);
});
test('tonics preserve regen fractions, respect cap, and spend nothing at full stamina',()=>{
 const s=fresh();s.workshop.tonics=2;s.stamina={value:60,updatedAt:now};
 let r=drinkTonic(s,now+120000);assert.equal(r.gained,25);assert.equal(r.save.stamina.updatedAt,now);assert.equal(r.save.workshop.tonics,1);
 r=drinkTonic(r.save,now+120000);assert.equal(r.gained,15);assert.equal(r.save.stamina.value,100);assert.equal(r.save.workshop.tonics,0);
 const full={...r.save,workshop:{...r.save.workshop,tonics:3}};assert.equal(drinkTonic(full,now+120000).ok,false);assert.equal(full.workshop.tonics,3);
});
test('order state validation rejects malformed quantities, timing and identities',()=>{
 const good=startCraft(fresh(),'field-tonic',3,now,'craft-valid').save.workshop;
 for(const bad of [{quantity:100000},{claimed:-1},{claimed:3},{unitMs:0},{recipeId:'bad'},{id:'../x'},{startedAt:NaN}])assert.equal(normalizeWorkshop({...good,order:{...good.order,...bad}}).order,null);
 assert.equal(craftingStatus({...fresh(),workshop:good},now-60000).ready,0);
 assert.equal(normalizeWorkshop({tonics:Infinity}).tonics,0);
});
test('instant legacy camp upgrades retain costs without awarding crafting XP',()=>{
 const s=fresh(),r=upgradeCamp(s,'claws');assert.equal(r.ok,true);assert.equal(r.save.bones,s.bones-220);assert.equal(r.save.idle.stones,s.idle.stones-5);assert.equal(r.save.idle.claws,1);assert.deepEqual(r.save.skills,s.skills);
 assert.equal(upgradeCamp({...s,bones:0},'guard').ok,false);assert.equal(upgradeCamp(s,'bad').ok,false);
});
