import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {RECIPES,CRAFT_QUANTITIES,craftingQuote,craftingReviewKey,startCrafting,collectCrafting,cancelCrafting,normalizeWorkshop,setCraftingGoal} from '../src/crafting.js';
import {recipeBook,recipeCategory,craftingPlan,estimateGathering,RECIPE_CATEGORIES} from '../src/workshopPlanner.js';
import {ACTIVITIES,MASTERY,xpForLevel,collectGathering,masteryProgress} from '../src/campSkills.js';
import {EQUIPMENT,gearDefinition} from '../src/equipment.js';
import {inventoryCapacity} from '../src/facilityState.js';
import {salvageValue} from '../src/gearSalvage.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,22,5);
const oldIds=['field-tonic','razor-claws','scale-guard','flint-kit','bone-kit','stone-kit','iron-kit','emblem-kit'];
const standardRecipes=RECIPES.filter(r=>!r.ancientId&&!r.researchRecipe);
const extras=()=>standardRecipes.filter(r=>!oldIds.includes(r.id));
function rich(){const s=newSave(now);s.bones=1000000;s.stage=1001;s.idle.herbs=10000;s.idle.stones=10000;s.campSkills.skills.crafting.xp=xpForLevel(50);return s;}
const copy=s=>JSON.parse(JSON.stringify(s));
function freeze(x){if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;}

test('workshop expands from eight to twenty-one recipes with unique supported IDs',()=>{
 assert.equal(standardRecipes.length,21);assert.equal(extras().length,13);assert.equal(new Set(standardRecipes.map(r=>r.id)).size,21);
 for(const r of standardRecipes){assert.ok(r.level>=1&&r.level<=50);assert.ok(r.stage>=1);assert.ok(r.seconds>0);assert.ok(r.xp>0);assert.equal(Object.keys(r.cost).sort().join(','),'bones,herbs,stones');}
});
test('all eighteen standard gear pieces are craftable, but no mutant set or tier artifact is',()=>{
 const gear=standardRecipes.filter(r=>r.gear).map(r=>r.gear);assert.equal(gear.length,18);assert.equal(new Set(gear).size,18);
 const normal=EQUIPMENT.filter(i=>!i.id.startsWith('tier-')&&!i.id.startsWith('set-')&&!i.ancientId).map(i=>i.id);
 assert.deepEqual([...gear].sort(),normal.sort());
 for(const r of standardRecipes.filter(r=>r.gear)){assert.ok(r.stage>=gearDefinition(r.gear).unlock);assert.ok(!gearDefinition(r.gear).expeditionTier);}
});
test('original eight recipes keep prices, durations, XP, output and unlocks exactly',()=>{
 const before=[
 ['field-tonic',1,1,30,20,250,8,0,'tonic'],['razor-claws',1,1,45,20,220,0,5,'claws'],
 ['scale-guard',1,1,45,20,180,8,0,'guard'],['flint-kit',1,1,40,20,90,0,3,'flint-fangs'],
 ['bone-kit',5,1,60,30,140,0,5,'bone-claws'],['stone-kit',5,1,60,30,140,0,6,'stone-shell'],
 ['iron-kit',10,10,90,50,650,0,20,'iron-scales'],['emblem-kit',20,10,120,70,800,12,10,'guardian-emblem']];
 assert.deepEqual(RECIPES.slice(0,8).map(r=>[r.id,r.level,r.stage,r.seconds,r.xp,r.cost.bones,r.cost.herbs,r.cost.stones,r.gear||r.output]),before);
});
test('new crafting cannot create a profitable material loop through gear breakdown',()=>{
 for(const r of extras()){const reward=salvageValue({level:1},gearDefinition(r.gear));assert.ok(r.cost.bones>reward.bones,r.id);assert.ok(r.cost.stones>=reward.stones,r.id);}
});
test('every new recipe respects its own level and campaign gates without spending',()=>{
 for(const r of extras()){
  const s=rich();s.stage=r.stage;s.campSkills.skills.crafting.xp=xpForLevel(r.level);
  if(r.gear){
   const before=JSON.stringify(s);const locked=craftingQuote(s,r.id,1,now);
   assert.equal(locked.ok,false,r.id);assert.match(locked.reason,/Clear campaign stage/);assert.equal(JSON.stringify(s),before);
   const cleared={...s,stage:r.stage+1};assert.equal(craftingQuote(cleared,r.id,1,now).ok,true,r.id);
  }else assert.equal(craftingQuote(s,r.id,1,now).ok,true,r.id);
  if(r.level>1){const low=copy(s);low.campSkills.skills.crafting.xp=xpForLevel(r.level)-1;assert.equal(startCrafting(low,r.id,1,now).ok,false);}
  if(r.stage>1||r.gear){const low={...s,stage:r.stage-1};const before=JSON.stringify(low);assert.equal(startCrafting(low,r.id,1,now).ok,false);assert.equal(JSON.stringify(low),before);}
 }
});
test('gear unlocks only after its campaign stage is cleared, while queued orders remain collectable',()=>{
 for(const r of standardRecipes.filter(x=>x.gear)){
  const before=rich();before.stage=r.stage;before.campSkills.skills.crafting.xp=xpForLevel(r.level);
  assert.equal(recipeBook(before).find(row=>row.recipe.id===r.id).unlocked,false,r.id);
  const after={...before,stage:r.stage+1};assert.equal(recipeBook(after).find(row=>row.recipe.id===r.id).unlocked,true,r.id);
  const started=startCrafting(after,r.id,1,now);assert.equal(started.ok,true,r.id);
  const legacyFrontier={...started.save,stage:r.stage};
  assert.equal(collectCrafting(legacyFrontier,started.job.id,started.job.readyAt).ok,true,r.id);
 }
 const starter=newSave(now);starter.bones=1000;starter.idle.herbs=100;starter.idle.stones=100;
 assert.equal(craftingQuote(starter,'field-tonic',1,now).ok,true);
 assert.equal(craftingQuote(starter,'flint-kit',1,now).ok,false);
});
test('all new recipes and batch sizes reserve exact costs and collect unique level-one outputs once',()=>{
 for(const r of extras())for(const count of CRAFT_QUANTITIES){
  const s=rich(),start=startCrafting(s,r.id,count,now);assert.equal(start.ok,true,r.id);
  assert.equal(start.save.bones,s.bones-r.cost.bones*count);assert.equal(start.save.idle.herbs,s.idle.herbs-r.cost.herbs*count);
  assert.equal(collectCrafting(start.save,start.job.id,start.job.readyAt-1).ok,false);
  const done=collectCrafting(start.save,start.job.id,start.job.readyAt);assert.equal(done.ok,true);
  assert.equal(done.save.inventory.items.length,s.inventory.items.length+count);
  assert.ok(done.save.inventory.items.slice(-count).every(i=>i.baseId===r.gear&&i.level===1));
  assert.equal(new Set(done.save.inventory.items.map(i=>i.uid)).size,done.save.inventory.items.length);
  assert.equal(collectCrafting(done.save,start.job.id,start.job.readyAt).ok,false);
 }
});
test('new orders survive import with original timing, refund exactly and preserve unrelated progress',()=>{
 for(const r of extras()){
  const s=rich(),started=startCrafting(s,r.id,5,now),loaded=restore(copy(started.save),now+1);
  assert.deepEqual(loaded.workshop.job,started.job);assert.equal(validateCloudSave(loaded),null);
  const cancelled=cancelCrafting(loaded,started.job.id);assert.equal(cancelled.ok,true);
  assert.equal(cancelled.save.bones,s.bones);assert.equal(cancelled.save.idle.herbs,s.idle.herbs);assert.equal(cancelled.save.idle.stones,s.idle.stones);
  assert.deepEqual(cancelled.save.missions,s.missions);assert.deepEqual(cancelled.save.weekly,s.weekly);assert.deepEqual(cancelled.save.inventory,s.inventory);
 }
});
test('master-level recipe still earns XP and mastery actions below the level 99 cap',()=>{
 const s=rich(),start=startCrafting(s,'crown-kit',10,now),done=collectCrafting(start.save,start.job.id,start.job.readyAt);
 assert.equal(done.ok,true);assert.equal(done.xp,5000);assert.equal(done.save.campSkills.skills.crafting.xp,xpForLevel(50)+5000);assert.equal(done.save.campSkills.skills.crafting.actions,10);
});
test('advanced gear remains in the completed order when the armoury fills',()=>{
 const s=rich(),start=startCrafting(s,'sovereign-kit',5,now);
 start.save.inventory.items=Array.from({length:inventoryCapacity(start.save)},(_,i)=>({uid:'held-'+i,baseId:'flint-fangs',level:1,obtainedAt:now}));
 assert.equal(collectCrafting(start.save,start.job.id,start.job.readyAt).ok,false);assert.equal(start.save.workshop.job.id,start.job.id);
 start.save.inventory.items.splice(0,5);assert.equal(collectCrafting(start.save,start.job.id,start.job.readyAt).ok,true);
});
test('tracking a locked recipe or removing a goal changes only the bookmark',()=>{
 const s=freeze(newSave(now)),goal=setCraftingGoal(s,'crown-kit',10);assert.equal(goal.ok,true);
 assert.deepEqual(goal.save.workshop.goal,{recipeId:'crown-kit',quantity:10});assert.equal(goal.save.bones,s.bones);
 for(const k of Object.keys(s).filter(k=>k!=='workshop'))assert.equal(goal.save[k],s[k]);
 const cleared=setCraftingGoal(goal.save,null);assert.equal(cleared.save.workshop.goal,null);assert.equal(cleared.save.workshop.serial,0);
});
test('goals persist across old/new save restoration, active orders and cancellation',()=>{
 const s=setCraftingGoal(rich(),'glacier-kit',5).save,start=startCrafting(s,'field-tonic',1,now);
 const loaded=restore(copy(start.save),now);assert.deepEqual(loaded.workshop.goal,s.workshop.goal);
 const done=collectCrafting(loaded,start.job.id,start.job.readyAt);assert.deepEqual(done.save.workshop.goal,s.workshop.goal);
 const start2=startCrafting(done.save,'field-tonic',1,start.job.readyAt);assert.deepEqual(cancelCrafting(start2.save,start2.job.id).save.workshop.goal,s.workshop.goal);
 const old=copy(s);delete old.workshop.goal;assert.equal(restore(old,now).workshop.goal,null);assert.equal(validateCloudSave(done.save),null);
});
test('invalid goals never turn into queued orders or change the active receipt',()=>{
 const s=startCrafting(rich(),'field-tonic',1,now).save,before=JSON.stringify(s);
 for(const [id,n] of [['missing',1],['crown-kit',2],['crown-kit','5'],['crown-kit',Infinity]])assert.equal(setCraftingGoal(s,id,n).ok,false);
 assert.equal(JSON.stringify(s),before);
 for(const goal of [null,{}, {recipeId:'bad',quantity:1},{recipeId:'crown-kit',quantity:999}]){
  const normalized=normalizeWorkshop({...s.workshop,goal});assert.equal(normalized.goal,null);assert.deepEqual(normalized.job,s.workshop.job);
 }
});
test('new campaigns do not inherit tracked goals or active orders',()=>{const s=rich();assert.equal(s.workshop.goal,null);assert.equal(s.workshop.job,null);});
test('recipe search, categories and filtering are read-only and include locked previews',()=>{
 const s=freeze(newSave(now)),before=JSON.stringify(s);
 assert.equal(recipeBook(s).length,27);assert.equal(recipeBook(s,{search:'  TIDAL RIPPER  '},now)[0].recipe.id,'tidal-kit');
 assert.equal(recipeBook(s,{search:'no matching recipe'},now).length,0);
 for(const c of RECIPE_CATEGORIES.slice(1))assert.ok(recipeBook(s,{category:c.id},now).every(row=>recipeCategory(row.recipe)===c.id));
 assert.ok(recipeBook(s,{status:'unlocked'},now).every(row=>row.unlocked));assert.ok(recipeBook(s,{status:'ready'},now).every(row=>craftingQuote(s,row.recipe.id,1,now).ok));
 assert.equal(JSON.stringify(s),before);
});
test('recipe unlock order is stable and spans late-level milestones',()=>{
 const rows=recipeBook(rich(),{},now);assert.ok(rows.every((r,i)=>i===0||rows[i-1].recipe.level<=r.recipe.level));
 for(const n of [25,30,35,40,45,50])assert.ok(rows.some(r=>r.recipe.level===n));
});
test('material planner shows exact deficits and current output stats without spending',()=>{
 const s=rich();s.bones=1500;s.idle.herbs=12;s.idle.stones=8;freeze(s);const before=JSON.stringify(s),p=craftingPlan(s,'ember-kit',5,now);
 assert.deepEqual(p.materials.map(m=>m.missing),[9500,88,217]);assert.equal(p.stats.attack,48);assert.equal(p.stats.hp,15);assert.equal(p.materialReady,false);assert.equal(JSON.stringify(s),before);
});
test('uncollected gathering is shown separately and is not counted as spendable material',()=>{
 const s=rich();s.bones=0;s.idle.last=now-9*60000;
 const p=craftingPlan(s,'flint-kit',1,now),bones=p.materials.find(m=>m.id==='bones');
 assert.equal(bones.pending,90);assert.equal(bones.missing,90);assert.equal(bones.afterCollection,0);assert.equal(p.quote.ok,false);
 const collected=collectGathering(s,now);assert.equal(collected.ok,true);assert.equal(craftingPlan(collected.save,'flint-kit',1,now).quote.ok,true);
});
test('planner recommends only unlocked locations and changes with actual gathered skill levels',()=>{
 const s=rich();s.bones=0;s.idle.herbs=0;s.idle.stones=0;
 let p=craftingPlan(s,'crown-kit',1,now);assert.deepEqual(p.materials.map(m=>m.source.activity.level),[1,1,1]);
 for(const id of ['fossils','forage','stone'])s.campSkills.skills[id].xp=xpForLevel(25);
 p=craftingPlan(s,'crown-kit',1,now);assert.deepEqual(p.materials.map(m=>m.source.activity.level),[25,25,25]);
});
test('gathering estimates exactly match per-cycle rewards across every mastery threshold and carry',()=>{
 for(const a of ACTIVITIES)for(const actions of [0,49,50,249,250,999,1000])for(const carry of [0,3,9])for(const need of [0,1,19,57,1001]){
  const raw={xp:xpForLevel(50),actions,carry};let n=0,done=0,rem=carry;
  while(done<need){const units=a.amount*(10+masteryProgress({actions:actions+n}).rank)+rem;done+=Math.floor(units/10);rem=units%10;n++;}
  const actual=estimateGathering(a,raw,need);assert.equal(actual.cycles,n,`${a.id} ${actions} ${carry} ${need}`);assert.equal(actual.durationMs,n*a.ms);
 }
});
test('gathering estimates disclose multiple eight-hour collection windows and reject invalid requests',()=>{
 const a=ACTIVITIES.find(a=>a.id==='stone-ridge'),raw={xp:0,actions:0,carry:0};
 assert.ok(estimateGathering(a,raw,1000).collectionWindows>1);
 for(const n of [-1,Infinity,NaN,1.5,100000001])assert.equal(estimateGathering(a,raw,n),null);
 assert.equal(estimateGathering({...a},raw,1),null);assert.equal(estimateGathering(ACTIVITIES.find(a=>a.id==='deep-quarry'),raw,1),null);
});
test('largest ready batch is bounded to 1, 5 or 10 and respects materials, unlocks and space',()=>{
 const s=rich();s.bones=1300;assert.equal(craftingPlan(s,'field-tonic',1,now).largest,5);
 s.bones=1000;assert.equal(craftingPlan(s,'field-tonic',1,now).largest,1);
 s.bones=249;assert.equal(craftingPlan(s,'field-tonic',1,now).largest,0);
 s.bones=100000;s.inventory.items=Array.from({length:inventoryCapacity(s)-3},(_,i)=>({uid:'held-'+i,baseId:'flint-fangs',level:1}));assert.equal(craftingPlan(s,'flint-kit',1,now).largest,1);
 s.campSkills.skills.crafting.xp=0;assert.equal(craftingPlan(s,'crown-kit',1,now).largest,0);
});
test('active orders prevent ready-batch shortcuts, and full tonic storage remains protected',()=>{
 const s=startCrafting(rich(),'field-tonic',1,now).save;assert.equal(craftingPlan(s,'field-tonic',1,now).largest,0);assert.equal(recipeBook(s,{status:'ready'},now).length,0);
 const full=rich();full.workshop.tonics=1000000;assert.equal(craftingPlan(full,'field-tonic',1,now).largest,0);
});
test('material planner never displays NaN deficits for corrupt balances or grants pending work',()=>{
 const s=rich();s.bones=NaN;s.idle.herbs=-1;s.idle.stones=Infinity;
 const p=craftingPlan(s,'crown-kit',1,now);assert.equal(p.quote.ok,false);assert.equal(p.materialReady,false);assert.ok(p.materials.every(m=>Number.isFinite(m.missing)&&!m.validBalance));
 assert.equal(craftingPlan(s,'invalid',1,now).valid,false);
});
test('reviewed crafting terms cannot silently change when mastery or XP changes',()=>{
 const s=rich(),q=craftingQuote(s,'field-tonic',5,now),key=craftingReviewKey(q,s.workshop.serial);
 const changed=copy(s);changed.campSkills.skills.crafting.actions=50;assert.equal(startCrafting(changed,'field-tonic',5,now,0,key).ok,false);
 assert.equal(startCrafting(s,'field-tonic',10,now,0,key).ok,false);
 const valid=startCrafting(s,'field-tonic',5,now,0,key);assert.equal(valid.ok,true);
 assert.equal(startCrafting(valid.save,'field-tonic',5,now,0,key).ok,false);
});
test('final confirmation rechecks funds even when reviewed terms are unchanged',()=>{
 const s=rich(),q=craftingQuote(s,'field-tonic',5,now),key=craftingReviewKey(q,0);
 assert.equal(startCrafting({...s,bones:0},'field-tonic',5,now,0,key).ok,false);
 assert.equal(startCrafting({...s,bones:s.bones+100},'field-tonic',5,now,0,key).ok,true);
});
test('malformed stages and overflowing end times cannot start crafting',()=>{
 const s=rich();for(const stage of [NaN,Infinity,0,-1,10002,1.5])assert.equal(startCrafting({...s,stage},'field-tonic',1,now).ok,false);
 assert.equal(startCrafting(s,'field-tonic',1,Number.MAX_SAFE_INTEGER).ok,false);
});
test('tracking remains separate from inventory, weekly credit and all mission reservations',()=>{
 const s=rich(),before=copy(s),after=setCraftingGoal(s,'crown-kit',10).save;
 assert.deepEqual(after.missions,before.missions);assert.deepEqual(after.active,before.active);assert.deepEqual(after.weekly,before.weekly);assert.deepEqual(after.journey,before.journey);assert.deepEqual(after.inventory,before.inventory);
});

test('crafting review survives reading time and schedules from actual confirmation, while changed queues are rejected',()=>{
 const save=rich(),quote=craftingQuote(save,'field-tonic',1,now),key=craftingReviewKey(quote,save.workshop.serial);
 assert.equal(craftingReviewKey(craftingQuote(save,'field-tonic',1,now+12345),save.workshop.serial),key);
 const confirmed=startCrafting(save,'field-tonic',1,now+12345,save.workshop.serial,key);assert.equal(confirmed.ok,true,confirmed.reason);
 assert.equal(confirmed.job.startedAt,now+12345);assert.equal(confirmed.job.readyAt,now+12345+quote.durationMs);
 const queued=confirmed.save,queuedQuote=craftingQuote(queued,'field-tonic',1,now+12345),queuedKey=craftingReviewKey(queuedQuote,queued.workshop.serial);
 assert.equal(craftingReviewKey(craftingQuote(queued,'field-tonic',1,now+13000),queued.workshop.serial),queuedKey);
 const altered=structuredClone(queued);altered.workshop.queue[0].readyAt+=1000;altered.workshop.job.readyAt=altered.workshop.queue[0].readyAt;
 assert.equal(startCrafting(altered,'field-tonic',1,now+13000,altered.workshop.serial,queuedKey).ok,false);
});
