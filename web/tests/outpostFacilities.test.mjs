import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species,encounters} from '../src/game.js';
import {FACILITIES,facilityQuote,upgradeFacility,facilitySummary,facilityEffect} from '../src/outpostFacilities.js';
import {freshFacilities,normalizeFacilities,facilityLevel,inventoryCapacity,workshopReduction,nurseryReduction,craftingDuration,campaignRackBonus,MAX_GEAR_CAPACITY} from '../src/facilityState.js';
import {xpForLevel,SKILLS,gatheringPreview} from '../src/campSkills.js';
import {RECIPES,craftingQuote,craftingReviewKey,startCrafting,collectCrafting,cancelCrafting,normalizeWorkshop} from '../src/crafting.js';
import {awardGear,normalizeInventory,hasMutantLootCapacity,gearDefinition} from '../src/equipment.js';
import {craftingPlan} from '../src/workshopPlanner.js';
import {outpostView} from '../src/outpostView.js';
import {breedingPlan,breedEgg,hatchEgg,BREED_COOLDOWN_MS} from '../src/breeding.js';
import {quoteMission,dispatchMission} from '../src/sanctuaryMissions.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,22,7,30);
const snapshot=s=>JSON.stringify(s);
const roundtrip=s=>restore(JSON.parse(snapshot(s)),now);
function rich(){const s=newSave(now);s.stage=1001;s.bones=1000000;s.idle.herbs=10000;s.idle.stones=10000;for(const {id} of SKILLS)s.campSkills.skills[id].xp=xpForLevel(50);return s;}
function buy(s,id){const q=facilityQuote(s,id);assert.equal(q.ok,true,q.reason);const r=upgradeFacility(s,id,q.review);assert.equal(r.ok,true,r.reason);return r.save;}
function atLevel(s,id,n){for(let i=0;i<n;i++)s=buy(s,id);return s;}
function fullInventory(s,n){s.inventory.items=Array.from({length:n},(_,i)=>({uid:'facility-held-'+i,baseId:'flint-fangs',level:1,obtainedAt:now,locked:true}));s.inventory.equipped={rex:{fang:'facility-held-'+(n-1)}};return s;}
function freeze(x){if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;}
function parents(s){s.dinos.find(d=>d.id==='rex').level=100;s.dinos.find(d=>d.id==='raptor').level=100;return s;}
test('three facilities have three bounded positive-cost tiers and explicit progression gates',()=>{
 assert.equal(FACILITIES.length,3);assert.equal(new Set(FACILITIES.map(f=>f.id)).size,3);
 for(const f of FACILITIES){assert.equal(f.tiers.length,3);for(const t of f.tiers){assert.ok(t.stage>=1&&t.stage<=10001);assert.ok(t.skillLevel<=50);for(const v of Object.values(t.cost))assert.ok(Number.isSafeInteger(v)&&v>0);}}
});
test('fresh and legacy saves get zero-cost-free defaults without altering existing progression',()=>{
 const s=rich();delete s.facilities;const old=snapshot(s),loaded=roundtrip(s);
 assert.deepEqual(loaded.facilities,freshFacilities());assert.equal(inventoryCapacity(loaded),120+campaignRackBonus(loaded.stage));assert.equal(workshopReduction(loaded),0);assert.equal(nurseryReduction(loaded),0);
 for(const key of ['bones','stage','inventory','workshop','campSkills','missions','packPresets','journey','hatchery'])assert.deepEqual(loaded[key],s[key]);assert.equal(snapshot(s),old);
});
test('normalization rejects unknown versions, invalid levels and unrelated fields',()=>{
 for(const raw of [null,{}, {version:2,levels:{storehouse:3}},{version:1,levels:{storehouse:Infinity,workbench:1.5,nursery:'3'}},{version:1,levels:{storehouse:-1,workbench:4,nursery:1000}}])assert.deepEqual(normalizeFacilities(raw),freshFacilities());
 assert.deepEqual(normalizeFacilities({version:1,levels:{storehouse:2,workbench:1,nursery:3,unknown:4},bonus:1}),{version:1,levels:{storehouse:2,workbench:1,nursery:3}});
 assert.equal(facilityLevel({facilities:{version:1,levels:{unknown:3}}},'unknown'),0);
});
test('inspection is pure even on a deeply frozen save and never collects pending resources',()=>{
 const s=rich();s.idle.last=now-600000;const before=snapshot(s);freeze(s);
 const q=facilityQuote(s,'storehouse');assert.equal(q.ok,true);assert.ok(facilitySummary(s));assert.equal(snapshot(s),before);assert.equal(q.level,0);
});
test('campaign and corresponding skill gate are both enforced exactly',()=>{
 for(const f of FACILITIES){let s=rich();for(let level=0;level<3;level++){
  const t=f.tiers[level];s.stage=t.stage-1;s.campSkills.skills[f.skill].xp=xpForLevel(t.skillLevel);assert.equal(facilityQuote(s,f.id).ok,false);
  s.stage=t.stage;s.campSkills.skills[f.skill].xp=xpForLevel(t.skillLevel)-1;assert.equal(facilityQuote(s,f.id).ok,false);
  s.campSkills.skills[f.skill].xp=xpForLevel(t.skillLevel);s=buy(s,f.id);
 }}
});
test('nonfinite, fractional and out-of-range campaign stages cannot buy facilities',()=>{
 for(const stage of [NaN,Infinity,0,1.2,10002])assert.equal(facilityQuote({...rich(),stage},'storehouse').ok,false);
});
test('unclaimed gathering and pending crafting XP cannot satisfy building requirements',()=>{
 const s=rich();s.idle.herbs=0;s.idle.job='forage';s.idle.last=now-3600000;
 assert.ok(gatheringPreview(s,now).reward.herbs>10);assert.equal(facilityQuote(s,'storehouse').ok,false);
 const c=rich();c.campSkills.skills.crafting.xp=xpForLevel(5)-1;c.campSkills.skills.crafting.actions=10000;
 assert.equal(facilityQuote(c,'workbench').ok,false);
});
test('every material is checked and failed upgrades are atomic',()=>{
 for(const f of FACILITIES)for(const key of ['bones','herbs','stones']){
  const s=rich(),q=facilityQuote(s,f.id);if(key==='bones')s.bones=q.tier.cost.bones-1;else s.idle[key]=q.tier.cost[key]-1;
  const before=snapshot(s);assert.equal(upgradeFacility(s,f.id,q.review).ok,false);assert.equal(snapshot(s),before);
 }
});
test('nonfinite, negative and overflowing balances never grant or consume an upgrade',()=>{
 for(const bad of [NaN,Infinity,-1,Number.MAX_SAFE_INTEGER+1])for(const key of ['bones','herbs','stones']){
  const s=rich(),token=facilityQuote(s,'nursery').review;if(key==='bones')s.bones=bad;else s.idle[key]=bad;
  const before=snapshot(s);assert.equal(upgradeFacility(s,'nursery',token).ok,false);assert.equal(snapshot(s),before);
 }
});
test('all nine tier purchases deduct exact costs and affect only facility and material fields',()=>{
 let s=rich();const untouched=['workshop','campSkills','inventory','hatchery','missions','dinos','active','journey','weekly','daily','packPresets','stamina','recovery','genetics'];
 for(const f of FACILITIES)for(let level=1;level<=3;level++){
  const q=facilityQuote(s,f.id),before=s,r=upgradeFacility(s,f.id,q.review);assert.equal(r.ok,true);
  s=r.save;assert.equal(facilityLevel(s,f.id),level);assert.equal(s.bones,before.bones-q.tier.cost.bones);assert.equal(s.idle.herbs,before.idle.herbs-q.tier.cost.herbs);assert.equal(s.idle.stones,before.idle.stones-q.tier.cost.stones);
  for(const key of untouched)assert.equal(s[key],before[key],key);assert.equal(s.idle.last,before.idle.last);
 }
 assert.deepEqual(facilitySummary(s),{slots:947,racks:'+767 campaign racks (maximum)',craftPercent:15,incubationPercent:30,levels:9,maximum:9});
});
test('reviewed tier prevents duplicate purchases and cross-facility or missing confirmations',()=>{
 const s=rich(),q=facilityQuote(s,'storehouse'),one=upgradeFacility(s,'storehouse',q.review).save;
 for(const token of [null,undefined,'',q.review+'x',facilityQuote(s,'nursery').review])assert.equal(upgradeFacility(s,'storehouse',token).ok,false);
 assert.equal(upgradeFacility(one,'storehouse',q.review).ok,false);assert.equal(facilityLevel(one,'storehouse'),1);assert.equal(facilityQuote(s,'unknown').ok,false);
});
test('a maxed facility cannot consume resources even with a previously valid review',()=>{
 let s=atLevel(rich(),'workbench',2);const q=facilityQuote(s,'workbench');s=buy(s,'workbench');const before=snapshot(s);
 assert.equal(facilityQuote(s,'workbench').maxed,true);assert.equal(upgradeFacility(s,'workbench',q.review).ok,false);assert.equal(snapshot(s),before);
});
test('storage capacity stacks the storehouse tiers on the campaign rack and awards respect it',()=>{
 let s=rich();for(let level=0;level<=3;level++){
  const cap=120+20*level+campaignRackBonus(s.stage);assert.equal(inventoryCapacity(s),cap);fullInventory(s,cap-1);
  const rewards=[{uid:'new-a',baseId:'bone-claws',level:1,obtainedAt:now},{uid:'new-b',baseId:'bone-claws',level:1,obtainedAt:now}];
  const r=awardGear(s,rewards);assert.equal(r.inventory.items.length,cap);assert.equal(r.inventory.items.at(-1).uid,'new-a');
  if(level<3)s=buy(s,'storehouse');
 }
});
test('all 180 items, final-slot equipment and locks survive new-save serialization',()=>{
 const s=fullInventory(atLevel(rich(),'storehouse',3),180),loaded=roundtrip(s);
 assert.equal(loaded.inventory.items.length,180);assert.deepEqual(loaded.inventory,s.inventory);assert.deepEqual(loaded.facilities,s.facilities);assert.equal(validateCloudSave(loaded),null);
});
test('inventory normalization keeps the legacy default cap and rejects unsafe override capacities',()=>{
 const s=fullInventory(rich(),220);
 assert.equal(normalizeInventory(s.inventory,s.active).items.length,120);
 for(const cap of [NaN,Infinity,119,MAX_GEAR_CAPACITY+1,'180',150.1])assert.equal(normalizeInventory(s.inventory,s.active,cap).items.length,120);
 assert.equal(normalizeInventory(s.inventory,s.active,180).items.length,180);
 assert.equal(normalizeInventory(s.inventory,s.active,MAX_GEAR_CAPACITY).items.length,MAX_GEAR_CAPACITY>s.inventory.items.length?s.inventory.items.length:MAX_GEAR_CAPACITY);
});
test('crafting eligibility, material planner and Outpost display agree on expanded storage',()=>{
 const s=fullInventory(atLevel(rich(),'storehouse',3),0);fullInventory(s,inventoryCapacity(s)-5);
 assert.equal(craftingQuote(s,'flint-kit',5,now).ok,true);assert.equal(craftingQuote(s,'flint-kit',10,now).ok,false);
 assert.equal(craftingPlan(s,'flint-kit',5,now).freeSlots,5);assert.equal(outpostView(s,now).gearCap,inventoryCapacity(s));
});
test('expanded storage protects first-clear artifacts and entire replay sweep drops',()=>{
 const e=encounters.find(e=>e.mutation&&e.tier===2),s=fullInventory(atLevel(rich(),'storehouse',3),0);s.stage=e.global;
 fullInventory(s,inventoryCapacity(s)-1);assert.equal(hasMutantLootCapacity(s,e),false);s.inventory.items.pop();assert.equal(hasMutantLootCapacity(s,e),true);
 s.stage=e.global+1;fullInventory(s,inventoryCapacity(s)-9);assert.equal(hasMutantLootCapacity(s,e,10),false);s.inventory.items.pop();assert.equal(hasMutantLootCapacity(s,e,10),true);
});
test('upgrading storage lets a previously full crafted order be collected without losing outputs',()=>{
 let s=fullInventory(rich(),0);const started=startCrafting(s,'flint-kit',5,now);assert.equal(started.ok,true);s=started.save;
 const filled=inventoryCapacity(s);fullInventory(s,filled);assert.equal(collectCrafting(s,s.workshop.job.id,s.workshop.job.readyAt).ok,false);
 s=buy(s,'storehouse');const r=collectCrafting(s,s.workshop.job.id,s.workshop.job.readyAt);assert.equal(r.ok,true);assert.equal(r.save.inventory.items.length,filled+5);assert.equal(roundtrip(r.save).inventory.items.length,filled+5);
});
test('upgraded inventory remains at its cap when a later order completes into full storage',()=>{
 let s=fullInventory(atLevel(rich(),'storehouse',3),179);s=startCrafting(s,'flint-kit',1,now).save;fullInventory(s,inventoryCapacity(s));
 const before=snapshot(s);assert.equal(collectCrafting(s,s.workshop.job.id,s.workshop.job.readyAt).ok,false);assert.equal(snapshot(s),before);
});
test('new crafting durations combine mastery and the bench multiplicatively, not additively',()=>{
 let s=atLevel(rich(),'workbench',3);s.campSkills.skills.crafting.actions=1000;
 const q=craftingQuote(s,'field-tonic',10,now);assert.equal(q.masteryPercent,15);assert.equal(q.facilityPercent,15);assert.equal(q.unitMs,21675);assert.equal(q.durationMs,216750);assert.notEqual(q.unitMs,30000*.70);
});
test('every recipe and batch keeps a valid normalized order at all bench and mastery levels',()=>{
 for(let level=0;level<=3;level++)for(const actions of [0,50,250,1000])for(const recipe of RECIPES)for(const quantity of [1,5,10]){
  const s=atLevel(rich(),'workbench',level);s.campSkills.skills.crafting.actions=actions;s.stage=10001;s.researchArchive={insight:100000,projects:{biology:1}};for(const record of Object.values(s.ancientHunts.records))record.clears=1;
  const r=startCrafting(s,recipe.id,quantity,now);assert.equal(r.ok,true,recipe.id);assert.deepEqual(normalizeWorkshop(r.save.workshop).job,r.job);
  assert.ok(Number.isSafeInteger(r.job.readyAt));assert.ok(r.job.unitMs>0);
 }
});
test('an in-flight legacy order keeps its identity, price and timestamp through workbench upgrades',()=>{
 let s=rich();s=startCrafting(s,'field-tonic',5,now).save;const original=structuredClone(s.workshop);
 s=atLevel(s,'workbench',3);assert.deepEqual(s.workshop,original);s=roundtrip(s);assert.deepEqual(s.workshop,original);
 assert.equal(collectCrafting(s,original.job.id,original.job.readyAt-1).ok,false);assert.equal(collectCrafting(s,original.job.id,original.job.readyAt).ok,true);
});
test('a reduced-duration order keeps its snapshot after later workbench upgrades',()=>{
 let s=atLevel(rich(),'workbench',1);s=startCrafting(s,'bone-kit',5,now).save;const original=structuredClone(s.workshop.job);
 s=buy(s,'workbench');s=buy(s,'workbench');assert.deepEqual(roundtrip(s).workshop.job,original);assert.equal(original.benchLevel,1);
 const r=collectCrafting(s,original.id,original.readyAt);assert.equal(r.ok,true);assert.equal(r.quantity,5);assert.equal(collectCrafting(r.save,original.id,original.readyAt).ok,false);
});
test('stale reviewed crafting times are rejected after a workbench upgrade without reserving materials',()=>{
 const before=rich(),q=craftingQuote(before,'field-tonic',1,now),token=craftingReviewKey(q,before.workshop.serial),s=buy(before,'workbench'),snap=snapshot(s);
 assert.equal(startCrafting(s,'field-tonic',1,now,s.workshop.serial,token).ok,false);assert.equal(snapshot(s),snap);
});
test('craft cancellation refunds original materials exactly once at every bench tier',()=>{
 for(let level=0;level<=3;level++){const s=atLevel(rich(),'workbench',level),r=startCrafting(s,'crown-kit',5,now);assert.equal(r.ok,true);const c=cancelCrafting(r.save,r.job.id);assert.equal(c.ok,true);assert.equal(c.save.bones,s.bones);assert.equal(c.save.idle.herbs,s.idle.herbs);assert.equal(c.save.idle.stones,s.idle.stones);assert.equal(cancelCrafting(c.save,r.job.id).ok,false);}
});
test('invalid bench snapshots and impossible speeds never normalize into reward-bearing orders',()=>{
 const s=startCrafting(atLevel(rich(),'workbench',3),'field-tonic',1,now).save;
 for(const patch of [{benchLevel:-1},{benchLevel:4},{benchLevel:1.1},{benchLevel:'3'},{unitMs:1},{readyAt:now+1}])assert.equal(normalizeWorkshop({...s.workshop,job:{...s.workshop.job,...patch}}).job,null);
});
test('zero facilities retain the original incubation calculation at all growth milestones',()=>{
 const s=rich();for(const growth of [25,50,75,100]){s.dinos.find(d=>d.id==='rex').level=growth;s.dinos.find(d=>d.id==='raptor').level=growth;const p=breedingPlan(s,'rex','raptor',species,now);assert.equal(p.duration,(45-Math.floor(growth/25)*5)*60000);assert.equal(p.facilityPercent,0);}
});
test('nursery applies the advertised reduction after parent growth, with unchanged outcomes and rest',()=>{
 let s=parents(rich());const before=breedingPlan(s,'rex','raptor',species,now);
 for(let level=1;level<=3;level++){s=buy(s,'nursery');const p=breedingPlan(s,'rex','raptor',species,now),r=breedEgg(s,'rex','raptor',species,now,()=>.1);assert.equal(p.duration,Math.ceil(before.duration*(100-level*10)/100));assert.equal(r.egg.readyAt,now+p.duration);assert.equal(r.save.hatchery.cooldowns.rex,now+BREED_COOLDOWN_MS);assert.deepEqual(p.speciesOutcomes,before.speciesOutcomes);assert.deepEqual(p.geneOutcomes,before.geneOutcomes);assert.deepEqual(p.cost,before.cost);}
});
test('existing eggs and parent rest survive nursery improvements without accelerated hatching',()=>{
 let s=parents(rich());s=breedEgg(s,'rex','raptor',species,now,()=>.1).save;const original=structuredClone(s.hatchery);
 s=atLevel(s,'nursery',3);assert.deepEqual(s.hatchery,original);assert.deepEqual(roundtrip(s).hatchery,original);
 assert.equal(hatchEgg(s,original.eggs[0].id,species,original.eggs[0].readyAt-1).ok,false);assert.equal(hatchEgg(s,original.eggs[0].id,species,original.eggs[0].readyAt).ok,true);
});
test('shortened future eggs survive serialization with their exact time and hatch once',()=>{
 let s=atLevel(parents(rich()),'nursery',3);s=breedEgg(s,'rex','raptor',species,now,()=>.1).save;const egg=s.hatchery.eggs[0],loaded=roundtrip(s);
 assert.equal(egg.readyAt-now,17.5*60000);assert.deepEqual(loaded.hatchery.eggs[0],egg);const r=hatchEgg(loaded,egg.id,species,egg.readyAt);assert.equal(r.ok,true);assert.equal(hatchEgg(r.save,egg.id,species,egg.readyAt).ok,false);
});
test('building preserves dispatched missions, ready times, crew reservations and agreed rewards',()=>{
 let s=rich();s.active=['tri'];const q=quoteMission(s,'fernwood-foraging',['raptor'],species,now);s=dispatchMission(s,'fernwood-foraging',['raptor'],q.token,species,now).save;
 const original=structuredClone(s.missions);for(const f of FACILITIES)s=atLevel(s,f.id,3);assert.deepEqual(s.missions,original);assert.deepEqual(roundtrip(s).missions,original);
});
test('facilities grant no free supplies on reload and all build state passes cloud validation',()=>{
 let s=rich();for(const f of FACILITIES)s=atLevel(s,f.id,3);for(let i=0;i<5;i++){const next=roundtrip(s);assert.equal(next.bones,s.bones);assert.equal(next.idle.herbs,s.idle.herbs);assert.equal(next.idle.stones,s.idle.stones);assert.equal(validateCloudSave(next),null);s=next;}
});
test('resetting to a new game does not inherit buildings, capacity or speed',()=>{
 const s=atLevel(rich(),'storehouse',3);assert.equal(inventoryCapacity(s),180+campaignRackBonus(s.stage));assert.deepEqual(newSave(now).facilities,freshFacilities());assert.equal(facilitySummary(newSave(now)).levels,0);assert.equal(inventoryCapacity(newSave(now)),120);
});
