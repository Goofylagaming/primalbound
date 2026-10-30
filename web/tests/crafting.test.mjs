import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {RECIPES,freshWorkshop,normalizeWorkshop,craftingQuote,startCrafting,collectCrafting,cancelCrafting,useCraftedTonic} from '../src/crafting.js';
import {xpForLevel,skillProgress} from '../src/campSkills.js';
import {BREW_COOLDOWN_MS} from '../src/staminaRecovery.js';
import {brewStamina} from '../src/staminaRecoveryActions.js';
import {gearDefinition} from '../src/equipment.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,21,10);
function rich(){const s=newSave(now);return {...s,bones:100000,idle:{...s.idle,herbs:1000,stones:1000},stamina:{value:0,updatedAt:now}};}
test('all recipes point to existing outputs; quantities and quotes are validated without spending',()=>{
 const s=rich(),before=JSON.stringify(s);
 for(const r of RECIPES){assert.ok(r.gear?gearDefinition(r.gear):['tonic','claws','guard'].includes(r.output));assert.ok(r.xp>0&&r.seconds>0);}
 const q=craftingQuote(s,'field-tonic',5,now);assert.equal(q.ok,true);assert.equal(q.durationMs,150000);assert.deepEqual(q.cost,{bones:1250,herbs:40,stones:0});
 for(const qty of [0,-1,2,11,Infinity,'5'])assert.equal(craftingQuote(s,'field-tonic',qty,now).ok,false);
 assert.equal(craftingQuote(s,'missing',1,now).ok,false);assert.equal(JSON.stringify(s),before);
});
test('orders reserve exact materials; only completion grants output and experience',()=>{
 const s=rich(),started=startCrafting(s,'field-tonic',5,now);
 assert.equal(started.ok,true);assert.equal(started.save.bones,s.bones-1250);assert.equal(started.save.idle.herbs,s.idle.herbs-40);
 assert.equal(started.save.workshop.tonics,0);assert.equal(started.save.campSkills.skills.crafting.xp,0);
 assert.equal(startCrafting(started.save,'field-tonic',1,now).ok,false);
 assert.equal(collectCrafting(started.save,started.job.id,started.job.readyAt-1).ok,false);
 const done=collectCrafting(started.save,started.job.id,started.job.readyAt);
 assert.equal(done.ok,true);assert.equal(done.save.workshop.tonics,5);assert.equal(done.save.campSkills.skills.crafting.xp,100);
 assert.equal(done.save.campSkills.skills.crafting.actions,5);assert.equal(done.save.workshop.job,null);
 assert.equal(collectCrafting(done.save,started.job.id,started.job.readyAt).ok,false);
 assert.equal(s.bones,100000);assert.equal(s.workshop.job,null);
});
test('crafting unlocks require skill level and stage, with no spend on failure',()=>{
 const s=rich();assert.equal(startCrafting(s,'bone-kit',1,now).ok,false);
 s.campSkills.skills.crafting.xp=xpForLevel(20);
 assert.equal(startCrafting(s,'iron-kit',1,now).ok,false);
 s.stage=11;assert.equal(startCrafting(s,'emblem-kit',1,now).ok,true);
 s.bones=0;assert.equal(startCrafting(s,'field-tonic',1,now).ok,false);
});
test('cancellation refunds all materials once without experience or partial output',()=>{
 const s=rich(),a=startCrafting(s,'razor-claws',10,now),cancelled=cancelCrafting(a.save,a.job.id);
 assert.equal(cancelled.ok,true);assert.equal(cancelled.save.bones,s.bones);assert.equal(cancelled.save.idle.stones,s.idle.stones);
 assert.equal(cancelled.save.idle.claws,s.idle.claws);assert.equal(cancelled.save.campSkills.skills.crafting.xp,0);
 assert.equal(cancelCrafting(cancelled.save,a.job.id).ok,false);
 const b=startCrafting(cancelled.save,'scale-guard',1,now+1);
 assert.notEqual(a.job.id,b.job.id);assert.equal(collectCrafting(b.save,a.job.id,now+1000000).ok,false);
 assert.equal(cancelCrafting(b.save,a.job.id).ok,false);
 assert.equal(startCrafting(cancelled.save,'field-tonic',1,now,0).ok,false);
});
test('crafting preserves existing global camp upgrades and awards each new tier once',()=>{
 const s=rich();s.idle.claws=17;s.idle.guard=19;
 const a=startCrafting(s,'razor-claws',5,now),done=collectCrafting(a.save,a.job.id,a.job.readyAt);
 assert.equal(done.save.idle.claws,22);assert.equal(done.save.idle.guard,19);
 assert.equal(restore(done.save).idle.claws,22);
});
test('gear outputs are unique and not destroyed when storage fills before collection',()=>{
 const s=rich();s.stage=2;const a=startCrafting(s,'flint-kit',5,now);
 const full={...a.save,inventory:{...a.save.inventory,items:Array.from({length:120},(_,i)=>({uid:'full-'+i,baseId:'flint-fangs',level:1}))}};
 assert.equal(collectCrafting(full,a.job.id,a.job.readyAt).ok,false);assert.equal(full.workshop.job.id,a.job.id);
 const space={...full,inventory:{...full.inventory,items:full.inventory.items.slice(0,115)}};
 const done=collectCrafting(space,a.job.id,a.job.readyAt);
 assert.equal(done.ok,true);assert.equal(done.save.inventory.items.length,120);assert.equal(new Set(done.save.inventory.items.map(x=>x.uid)).size,120);
 assert.equal(done.save.campSkills.skills.crafting.actions,5);
 assert.equal(startCrafting(done.save,'flint-kit',1,a.job.readyAt).ok,false);
 const refunded=cancelCrafting(full,a.job.id);assert.equal(refunded.ok,true);
});
test('craft mastery shortens future orders; an active order keeps its duration across reload',()=>{
 const s=rich();s.campSkills.skills.crafting.actions=1000;
 const a=startCrafting(s,'field-tonic',10,now);assert.equal(a.job.unitMs,25500);assert.equal(a.job.readyAt-now,255000);
 const reloaded=restore(JSON.parse(JSON.stringify(a.save)));assert.deepEqual(reloaded.workshop.job,a.job);
 const done=collectCrafting(reloaded,a.job.id,now+24*3600000);assert.equal(done.ok,true);assert.equal(done.save.workshop.tonics,10);
});
test('stored tonics share the old brew cooldown, never spend at full stamina and keep partial regen',()=>{
 const s=rich();s.workshop.tonics=2;s.stamina={value:20,updatedAt:now};
 const used=useCraftedTonic(s,now+120000);assert.equal(used.ok,true);assert.equal(used.gained,25);assert.equal(used.save.workshop.tonics,1);
 assert.equal(used.save.bones,s.bones);assert.equal(used.save.idle.herbs,s.idle.herbs);assert.equal(used.save.stamina.value,46);assert.equal(used.save.stamina.updatedAt,now+120000);
 assert.equal(useCraftedTonic(used.save,now+120001).ok,false);assert.equal(brewStamina(used.save,now+120001).ok,false);
 assert.equal(useCraftedTonic({...s,stamina:{value:100,updatedAt:now}},now).ok,false);
 assert.equal(useCraftedTonic(used.save,now+120000+BREW_COOLDOWN_MS).ok,true);
 const brewed=brewStamina(s,now);assert.equal(useCraftedTonic(brewed.save,now+1000).ok,false);
});
test('new fields and order receipts round-trip through save restoration and cloud validation',()=>{
 const s=rich(),a=startCrafting(s,'field-tonic',1,now),restored=restore(JSON.parse(JSON.stringify(a.save)));
 assert.equal(validateCloudSave(a.save),null);assert.equal(validateCloudSave(restored),null);
 assert.deepEqual(restored.workshop,a.save.workshop);assert.deepEqual(restored.campSkills,a.save.campSkills);
 const old={...s};delete old.campSkills;delete old.workshop;assert.equal(validateCloudSave(old),null);
 assert.deepEqual(restore(old).workshop,freshWorkshop());
});
test('invalid and tampered order receipts cannot mint items',()=>{
 const s=rich(),a=startCrafting(s,'field-tonic',1,now);
 for(const changes of [{quantity:999},{unitMs:1},{readyAt:now},{id:'invented'},{serial:9}]){
  const changed={...a.save.workshop,job:{...a.job,...changes}};
  assert.equal(normalizeWorkshop(changed).job,null);
  assert.equal(collectCrafting({...a.save,workshop:changed},a.job.id,now+1e9).ok,false);
 }
 assert.equal(startCrafting({...s,bones:Infinity},'field-tonic',1,now).ok,false);
});
