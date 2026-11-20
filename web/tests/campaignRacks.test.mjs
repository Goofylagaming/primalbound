import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters,expeditionTier} from '../src/game.js';
import {awardGear,normalizeInventory} from '../src/equipment.js';
import {campaignJourneyDecision} from '../src/journeyAutomation.js';
import {outpostView} from '../src/outpostView.js';
import {facilitySummary} from '../src/outpostFacilities.js';
import {encodeSave} from '../src/saveEncoding.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {EQUIPMENT} from '../src/equipmentCatalog.js';
import {SPECIALISATION_ROLES} from '../src/specialisationState.js';
import {FIELD_SPECIALISATIONS} from '../src/fieldSpecialisationState.js';
import {speciesForDino} from '../src/game.js';
import {freshExploration} from '../src/explorationState.js';
import {seasonTitleRecord} from '../src/seasonTitleState.js';
import {
 BASE_GEAR_CAPACITY,CAMPAIGN_RACK_CAP,MAX_GEAR_CAPACITY,campaignRackBonus,inventoryCapacity
} from '../src/facilityState.js';
import {campaignClearedStages,campaignMilestoneCount,campaignRackFormula,campaignRackGrant,campaignRackSummary,campaignRackView,campaignStageTier} from '../src/campaignRackCopy.js';

const now=1793070000000;
const gear=(n,id='flint-fangs')=>Array.from({length:n},(_,i)=>({uid:'rack-'+i,baseId:id,level:10,obtainedAt:now,locked:true}));
const withBag=(stage,count,storehouse=0)=>{
 const save=newSave(now);
 save.stage=stage;
 save.facilities={version:1,levels:{storehouse,workbench:0,nursery:0}};
 save.inventory={items:gear(count),equipped:{rex:{fang:'rack-'+(count-1)}}};
 return save;
};

test('campaign rack thresholds use cleared stages and do not fire at 100 or 200',()=>{
 assert.equal(campaignClearedStages(100),99);assert.equal(campaignMilestoneCount(100),0);assert.equal(campaignRackBonus(100),0);
 assert.equal(campaignClearedStages(101),100);assert.equal(campaignMilestoneCount(101),1);assert.equal(campaignRackBonus(101),CAMPAIGN_RACK_CAP);
 assert.equal(campaignMilestoneCount(200),1);assert.equal(campaignRackBonus(200),CAMPAIGN_RACK_CAP);
 assert.equal(campaignMilestoneCount(201),2);assert.equal(campaignRackBonus(201),CAMPAIGN_RACK_CAP);
 assert.equal(campaignMilestoneCount(10001),100);assert.equal(campaignRackBonus(10001),CAMPAIGN_RACK_CAP);
 assert.equal(inventoryCapacity(withBag(100,1,0)),120);
 assert.equal(inventoryCapacity(withBag(101,1,0)),121);
});

test('tier grants rise from 100 to 150 and the cleared stage picks the tier',()=>{
 assert.deepEqual([1,2,3,4,5,6,7,8,9,10].map(campaignRackGrant),[100,106,111,117,122,128,133,139,144,150]);
 for(let stage=100;stage<=10000;stage+=100)assert.equal(campaignStageTier(stage),expeditionTier(stage).id,String(stage));
 assert.equal(campaignStageTier(1000),1);assert.equal(campaignStageTier(1100),2);assert.equal(campaignStageTier(10000),10);
 const uncapped=Array.from({length:100},(_,i)=>campaignRackGrant(campaignStageTier((i+1)*100))).reduce((sum,n)=>sum+n,0);
 assert.equal(uncapped,12500);assert.ok(campaignRackGrant(1)>=CAMPAIGN_RACK_CAP);
 for(const stage of [1,100,101,200,201,1000,1001,5000,10000,10001])assert.equal(campaignRackBonus(stage),campaignRackFormula(stage));
});

test('the rack cap stacks on the storehouse and never stores a slot count',()=>{
 assert.equal(MAX_GEAR_CAPACITY,181);assert.equal(CAMPAIGN_RACK_CAP,1);assert.equal(BASE_GEAR_CAPACITY,120);
 for(const level of [0,1,2,3]){
  assert.equal(inventoryCapacity(withBag(100,1,level)),120+20*level);
  assert.equal(inventoryCapacity(withBag(101,1,level)),121+20*level);
  assert.equal(inventoryCapacity(withBag(10001,1,level)),121+20*level);
 }
 const before=JSON.stringify(withBag(500,3,2)),loaded=restore(JSON.parse(before),now);
 assert.equal(loaded.inventory.capacity,undefined);assert.equal(loaded.facilities.levels.storehouse,2);
 assert.equal(Object.hasOwn(loaded,'campaignRacks'),false);assert.equal(inventoryCapacity(loaded),161);
});

test('restore keeps a legitimate 181-item bag and an old save gains the slot without a format field',()=>{
 const full=withBag(101,181,3),round=restore(JSON.parse(JSON.stringify(full)),now);
 assert.equal(round.inventory.items.length,181);assert.equal(round.inventory.equipped.rex.fang,'rack-180');assert.equal(round.version,35);
 const early=withBag(100,181,3);assert.equal(restore(early,now).inventory.items.length,180);assert.equal(restore(early,now).inventory.equipped.rex,undefined);
 const legacy={...withBag(250,121,0),version:34};delete legacy.facilities;const raw=JSON.stringify(legacy);
 const upgraded=restore(JSON.parse(raw),now);
 assert.equal(JSON.stringify(legacy),raw);assert.equal(upgraded.version,35);assert.equal(upgraded.inventory.items.length,121);
 assert.equal(upgraded.inventory.equipped.rex.fang,'rack-120');assert.equal(inventoryCapacity(upgraded),121);
 assert.equal(normalizeInventory(full.inventory,full.active,181).items.length,181);
 assert.equal(normalizeInventory(full.inventory,full.active,182).items.length,120);
 const awarded=awardGear(withBag(101,120,0),[{uid:'fresh-rack',baseId:'bone-claws',level:1,obtainedAt:now}]);
 assert.equal(awarded.inventory.items.length,121);assert.equal(awardGear(withBag(100,120,0),[{uid:'fresh-rack',baseId:'bone-claws',level:1,obtainedAt:now}]).inventory.items.length,120);
});

test('auto-journey storage stop uses the campaign rack cap',()=>{
 const next=encounters[101];assert.equal(next.global,102);
 const save={...withBag(101,0,0),autoAdvance:true,autoMode:'continuous',storageStop:true};
 const threshold=Math.ceil(inventoryCapacity(save)*.9);assert.equal(inventoryCapacity(save),121);assert.equal(threshold,109);
 save.inventory.items=Array(107).fill({uid:'held'});
 assert.equal(campaignJourneyDecision(101,next,1,save,now,1).code,'ready');
 save.inventory.items=Array(108).fill({uid:'held'});
 assert.equal(campaignJourneyDecision(101,next,1,save,now,1).code,'storage');
 const oldCap={...save,stage:100,inventory:{...save.inventory,items:Array(107).fill({uid:'held'})}};
 assert.equal(Math.ceil(inventoryCapacity(oldCap)*.9),108);
 assert.equal(campaignJourneyDecision(100,encounters[100],1,oldCap,now,1).code,'storage');
 const expanded={...withBag(101,0,3),autoAdvance:true,autoMode:'continuous',storageStop:true};
 assert.equal(inventoryCapacity(expanded),181);assert.equal(Math.ceil(inventoryCapacity(expanded)*.9),163);
 expanded.inventory.items=Array(161).fill({uid:'held'});
 assert.equal(campaignJourneyDecision(101,next,1,expanded,now,1).code,'ready');
 expanded.inventory.items=Array(162).fill({uid:'held'});
 assert.equal(campaignJourneyDecision(101,next,1,expanded,now,1).code,'storage');
});

test('capacity surfaces name the rack bonus and the next milestone',()=>{
 const early=withBag(80,3,1),late=withBag(101,4,3);
 assert.equal(campaignRackSummary(early),'Next +1 at 100 cleared');
 assert.equal(campaignRackSummary(late),'+1 campaign rack (maximum)');
 assert.equal(campaignRackView(late).next,null);assert.equal(campaignRackView(early).next.grant,1);assert.equal(campaignRackView(early).next.tier,1);
 assert.equal(outpostView(late,now).gearCap,181);assert.match(campaignRackSummary(late),/maximum/);
 assert.match(facilitySummary(early).racks,/100 cleared/);assert.equal(facilitySummary(late).slots,181);
});

test('the measured dense save fits exactly one campaign slot and not two',()=>{
 const clock=1793133000000,longest=EQUIPMENT.reduce((a,b)=>a.id.length>b.id.length?a:b);
 const base=heldIdentityCapacityCases().stacked,members=base.dinos.filter(d=>d.owned).map(d=>d.id);
 const dense=count=>{
  const save=structuredClone(base);
  save.inventory.items=Array.from({length:count},(_,i)=>({uid:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),baseId:longest.id,level:10,obtainedAt:now,locked:true}));
  save.inventory.equipped=Object.fromEntries(save.dinos.slice(0,Math.min(count,save.dinos.length)).map((d,i)=>[d.id,{[longest.slot]:save.inventory.items[i].uid}]));
  save.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};
  const specialise=(d,index)=>({...d,level:Math.max(25,d.level),behaviour:Object.keys(SPECIALISATION_ROLES).filter(key=>SPECIALISATION_ROLES[key].includes(speciesForDino(d)?.role))[index%2]});
  save.dinos=save.dinos.map(specialise);
  for(const run of [save.operations.active,save.dungeons.active,save.ancientHunts.active])run.snapshot.party=run.snapshot.party.map(specialise);
  for(const job of save.missions.active){job.edition=2;job.fieldRoles=job.members.map(id=>{const d=save.dinos.find(dino=>dino.id===id);d.behaviour=FIELD_SPECIALISATIONS.find(key=>SPECIALISATION_ROLES[key].includes(speciesForDino(d)?.role));return d.behaviour;});}
  save.hatchery.pairs=Array.from({length:3},(_,i)=>['龍'.repeat(23)+(i+1),...members.slice().sort((a,b)=>b.length-a.length).slice(0,2)]);
  save.hatchery.favorites=[...members].sort((a,b)=>b.length-a.length).slice(0,12);
  const protectedCrew=new Set([...save.active,...save.missions.active.flatMap(j=>j.members),...save.operations.active.crew,...save.dungeons.active.crew,...save.ancientHunts.active.snapshot.crew]);
  save.dinos.forEach(d=>{if(!protectedCrew.has(d.id))d.retired=true;});
  const ledger=freshExploration();
  Object.assign(ledger,{seen:120,last:Array(20).fill(120),total:1000000,steps:[3,3,3],relics:7,season:{start:clock-10000,enrolled:clock-5000,points:18,claims:7}});
  save.operations.exploration=ledger;save.operations.seasonRewards=seasonTitleRecord(ledger.season,'season-zero-pathfinder');
  return save;
 };
 const fitted=dense(180+CAMPAIGN_RACK_CAP),encoded=encodeSave(fitted),size=Buffer.byteLength(JSON.stringify(encoded)),remaining=MAX_SAVE_BYTES-size;
 assert.equal(fitted.inventory.items.length,181);assert.equal(validateCloudSave(encoded),null);assert.ok(remaining>=200&&remaining<=400,size);
 assert.equal(restore(encoded,now).inventory.items.length,181);
 const overflow=dense(182),overflowSize=Buffer.byteLength(JSON.stringify(encodeSave(overflow)));
 assert.ok(overflowSize<MAX_SAVE_BYTES,overflowSize);assert.equal(validateCloudSave(encodeSave(overflow)),'Equipment bag is larger than campaign capacity.');
 const past=dense(183);assert.ok(Buffer.byteLength(JSON.stringify(encodeSave(past)))>MAX_SAVE_BYTES);
});
