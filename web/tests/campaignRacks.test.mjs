import test from 'node:test';
import assert from 'node:assert/strict';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {newSave,restore,encounters,expeditionTier} from '../src/game.js';
import {awardGear,normalizeInventory} from '../src/equipment.js';
import {campaignJourneyDecision} from '../src/journeyAutomation.js';
import {outpostView} from '../src/outpostView.js';
import {facilitySummary} from '../src/outpostFacilities.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {denseGearBase,withGearCount,encodedGearBytes,GEAR_CLOUD_LIMIT,GEAR_HEADROOM_BYTES} from '../scripts/lib/dense-gear-capacity.mjs';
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
 assert.equal(campaignClearedStages(101),100);assert.equal(campaignMilestoneCount(101),1);assert.equal(campaignRackBonus(101),100);
 assert.equal(campaignMilestoneCount(200),1);assert.equal(campaignRackBonus(200),100);
 assert.equal(campaignMilestoneCount(201),2);assert.equal(campaignRackBonus(201),200);
 assert.equal(campaignRackBonus(701),700);assert.equal(campaignRackBonus(800),700);assert.equal(campaignRackBonus(801),CAMPAIGN_RACK_CAP);
 assert.equal(campaignMilestoneCount(10001),100);assert.equal(campaignRackBonus(10001),CAMPAIGN_RACK_CAP);
 assert.equal(inventoryCapacity(withBag(100,1,0)),120);
 assert.equal(inventoryCapacity(withBag(101,1,0)),220);
});

test('tier grants rise from 100 to 150 and the cleared stage picks the tier',()=>{
 assert.deepEqual([1,2,3,4,5,6,7,8,9,10].map(campaignRackGrant),[100,106,111,117,122,128,133,139,144,150]);
 for(let stage=100;stage<=10000;stage+=100)assert.equal(campaignStageTier(stage),expeditionTier(stage).id,String(stage));
 assert.equal(campaignStageTier(1000),1);assert.equal(campaignStageTier(1100),2);assert.equal(campaignStageTier(10000),10);
 const uncapped=Array.from({length:100},(_,i)=>campaignRackGrant(campaignStageTier((i+1)*100))).reduce((sum,n)=>sum+n,0);
 assert.equal(uncapped,12500);assert.equal(CAMPAIGN_RACK_CAP,767);
 for(const stage of [1,100,101,200,201,701,800,801,1000,1001,5000,10000,10001])assert.equal(campaignRackBonus(stage),campaignRackFormula(stage));
});

test('the rack cap stacks on the storehouse and never stores a slot count',()=>{
 assert.equal(MAX_GEAR_CAPACITY,947);assert.equal(BASE_GEAR_CAPACITY,120);
 for(const level of [0,1,2,3]){
  assert.equal(inventoryCapacity(withBag(100,1,level)),120+20*level);
  assert.equal(inventoryCapacity(withBag(101,1,level)),220+20*level);
  assert.equal(inventoryCapacity(withBag(10001,1,level)),120+20*level+CAMPAIGN_RACK_CAP);
 }
 const before=JSON.stringify(withBag(500,3,2)),loaded=restore(JSON.parse(before),now);
 assert.equal(loaded.inventory.capacity,undefined);assert.equal(loaded.facilities.levels.storehouse,2);
 assert.equal(Object.hasOwn(loaded,'campaignRacks'),false);assert.equal(inventoryCapacity(loaded),560);
});

test('restore keeps a full campaign-rack bag and an old save gains the slots without a stored count',()=>{
 const full=withBag(10001,MAX_GEAR_CAPACITY,3),round=restore(JSON.parse(JSON.stringify(full)),now);
 assert.equal(round.inventory.items.length,MAX_GEAR_CAPACITY);assert.equal(round.inventory.equipped.rex.fang,'rack-'+(MAX_GEAR_CAPACITY-1));assert.equal(round.version,SAVE_FORMAT_VERSION);
 const early=withBag(100,181,3);assert.equal(restore(early,now).inventory.items.length,180);assert.equal(restore(early,now).inventory.equipped.rex,undefined);
 const legacy={...withBag(101,220,0),version:34};delete legacy.facilities;const raw=JSON.stringify(legacy);
 const upgraded=restore(JSON.parse(raw),now);
 assert.equal(JSON.stringify(legacy),raw);assert.equal(upgraded.version,SAVE_FORMAT_VERSION);assert.equal(upgraded.inventory.items.length,220);
 assert.equal(upgraded.inventory.equipped.rex.fang,'rack-219');assert.equal(inventoryCapacity(upgraded),220);
 assert.equal(normalizeInventory(full.inventory,full.active,MAX_GEAR_CAPACITY).items.length,MAX_GEAR_CAPACITY);
 assert.equal(normalizeInventory(full.inventory,full.active,MAX_GEAR_CAPACITY+1).items.length,120);
 const awarded=awardGear(withBag(101,219,0),[{uid:'fresh-rack',baseId:'bone-claws',level:1,obtainedAt:now},{uid:'fresh-extra',baseId:'bone-claws',level:1,obtainedAt:now}]);
 assert.equal(awarded.inventory.items.length,220);assert.equal(awarded.inventory.items.at(-1).uid,'fresh-rack');
 assert.equal(awardGear(withBag(100,120,0),[{uid:'fresh-rack',baseId:'bone-claws',level:1,obtainedAt:now}]).inventory.items.length,120);
});

test('auto-journey storage stop uses the campaign rack cap',()=>{
 const next=encounters[101];assert.equal(next.global,102);
 const save={...withBag(101,0,0),autoAdvance:true,autoMode:'continuous',storageStop:true};
 const threshold=Math.ceil(inventoryCapacity(save)*.9);assert.equal(inventoryCapacity(save),220);assert.equal(threshold,198);
 save.inventory.items=Array(threshold-2).fill({uid:'held'});
 assert.equal(campaignJourneyDecision(101,next,1,save,now,1).code,'ready');
 assert.equal(campaignJourneyDecision(100,encounters[100],1,{...save,stage:100},now,1).code,'storage');
 save.inventory.items=Array(threshold-1).fill({uid:'held'});
 assert.equal(campaignJourneyDecision(101,next,1,save,now,1).code,'storage');
 const expanded={...withBag(101,0,3),autoAdvance:true,autoMode:'continuous',storageStop:true};
 assert.equal(inventoryCapacity(expanded),280);assert.equal(Math.ceil(inventoryCapacity(expanded)*.9),252);
 expanded.inventory.items=Array(250).fill({uid:'held'});
 assert.equal(campaignJourneyDecision(101,next,1,expanded,now,1).code,'ready');
 expanded.inventory.items=Array(251).fill({uid:'held'});
 assert.equal(campaignJourneyDecision(101,next,1,expanded,now,1).code,'storage');
});

test('capacity surfaces name the rack bonus and the next milestone',()=>{
 const early=withBag(80,3,1),late=withBag(101,4,3),clamped=withBag(701,1,0),full=withBag(801,1,3);
 assert.equal(campaignRackSummary(early),'Next +100 at 100 cleared');
 assert.equal(campaignRackSummary(late),'+100 campaign · next +100 at 200 cleared');
 assert.equal(campaignRackSummary(clamped),'+700 campaign · next +67 at 800 cleared');
 assert.equal(campaignRackSummary(full),'+767 campaign racks (maximum)');
 assert.equal(campaignRackView(early).next.grant,100);assert.equal(campaignRackView(early).next.tier,1);
 assert.equal(campaignRackView(clamped).next.grant,67);assert.equal(campaignRackView(full).next,null);
 assert.equal(outpostView(late,now).gearCap,280);assert.equal(facilitySummary(full).slots,947);
});

test('the measured dense save fits the rack cap with 10 KB of headroom and not one more slot',()=>{
 const clock=1793133000000,base=denseGearBase();
 const ledger=freshExploration();
 Object.assign(ledger,{seen:120,last:Array(20).fill(120),total:1000000,steps:[3,3,3],relics:7,season:{start:clock-10000,enrolled:clock-5000,points:18,claims:7}});
 base.operations.exploration=ledger;base.operations.seasonRewards=seasonTitleRecord(ledger.season,'season-zero-pathfinder');
 const fitted=withGearCount(base,180+CAMPAIGN_RACK_CAP),row=encodedGearBytes(fitted,36),current=encodedGearBytes(fitted,SAVE_FORMAT_VERSION);
 assert.equal(fitted.inventory.items.length,947);assert.equal(row.encoding,4);assert.equal(row.bytes,239760);
 assert.equal(current.encoding,4);assert.equal(current.bytes,239760);
 assert.equal(GEAR_CLOUD_LIMIT-row.bytes,GEAR_HEADROOM_BYTES);assert.equal(validateCloudSave(row.encoded),null);
 assert.equal(restore(row.encoded,now).inventory.items.length,947);
 const extra=encodedGearBytes(withGearCount(base,948),36);
 assert.ok(extra.bytes<MAX_SAVE_BYTES);assert.equal(validateCloudSave(extra.encoded),'Equipment bag is larger than campaign capacity.');
});
