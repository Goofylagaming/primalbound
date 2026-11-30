import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';
import {outpostView,OUTPOST_NAV,formatWait} from '../src/outpostView.js';
const now=Date.UTC(2026,9,21,5,30);
test('overview selectors do not mutate any existing save fields',()=>{
 const save=newSave(now),before=JSON.stringify(save);
 const v=outpostView(save,now+120000);
 assert.equal(v.supplies.bones,20);assert.equal(v.gearCount,save.inventory.items.length);
 assert.equal(JSON.stringify(save),before);
});
test('all existing activities remain reachable, with a unique Outpost home',()=>{
 const ids=OUTPOST_NAV.flatMap(g=>g.items.map(i=>i[0]));
 assert.equal(ids.length,new Set(ids).size);
 for(const id of ['overview','world','roster','growth','hatchery','talents','camp','equipment','mutations','genetics','dungeons','hunts','forge','legacy'])assert.ok(ids.includes(id));
});
test('new players start at stage one with zero exploration completion',()=>{
 const v=outpostView(newSave(now),now);
 assert.equal(v.frontier.global,1);assert.equal(v.cleared,0);assert.equal(v.tierPercent,0);assert.equal(v.hasSupplies,false);
});
test('expedition tier boundaries use the real frontier, including completed campaign',()=>{
 const s=newSave(now);s.stage=1001;
 let v=outpostView(s,now);assert.equal(v.position.tierIndex,1);assert.equal(v.tierCleared,0);assert.equal(v.frontier.global,1001);
 s.stage=encounters.length+1;v=outpostView(s,now);
 assert.equal(v.complete,true);assert.equal(v.frontier.global,10000);assert.equal(v.tierCleared,1000);assert.equal(v.tierPercent,100);
});
test('gathering displays actual yield and respects the away cap',()=>{
 const s=newSave(now);s.idle.job='stone';
 let v=outpostView(s,now+60000);assert.equal(v.hasSupplies,false);assert.equal(v.cycle,50);assert.equal(v.nextYield,60000);
 v=outpostView(s,now+120000);assert.equal(v.supplies.stones,1);assert.equal(v.hasSupplies,true);
 const cap=v.offlineCapMs;
 v=outpostView(s,now+cap);
 const past=outpostView(s,now+cap+8*3600000);
 assert.equal(past.supplies.stones,v.supplies.stones);
 assert.equal(v.supplies.capReached,true);assert.equal(past.supplies.capReached,true);
 assert.equal(past.cycle,100);assert.equal(past.nextYield,0);
 assert.equal(v.supplies.stones,402);
});
test('rest and tonic display existing eligibility without spending anything',()=>{
 const s=newSave(now);assert.equal(outpostView(s,now).restDisabled,true);
 s.stamina.value=50;let v=outpostView(s,now);assert.equal(v.restDisabled,false);assert.equal(v.brewDisabled,true);
 s.idle.herbs=8;s.bones=250;v=outpostView(s,now);assert.equal(v.brewDisabled,false);
 s.recovery={day:'2026-10-21',lastBrew:now};v=outpostView(s,now);assert.equal(v.restDisabled,true);assert.equal(v.brewDisabled,true);
 v=outpostView(s,now+31*60000);assert.equal(v.brewDisabled,false);
});
test('daily contracts reset progress on the next day',()=>{
 const s=newSave(now);s.daily.battleWins=3;s.recovery.day='2026-10-21';s.stamina.value=0;
 let v=outpostView(s,now);assert.equal(v.readyContracts,1);
 s.daily.claimed=['victory'];assert.equal(outpostView(s,now).readyContracts,0);
 v=outpostView(s,now+86400000);assert.equal(v.readyContracts,0);assert.equal(v.contracts[0].value,0);
});
test('hatchery reflects pending and ready eggs without claiming them',()=>{
 const s=newSave(now);s.hatchery.eggs=[{id:'a',readyAt:now-1},{id:'b',readyAt:now+60000}];
 const v=outpostView(s,now);assert.equal(v.eggs,2);assert.equal(v.readyEggs,1);assert.equal(v.nextEgg,60000);assert.equal(s.hatchery.eggs.length,2);
});
test('progress remains bounded for future gathering timestamps',()=>{
 const s=newSave(now+10000),v=outpostView(s,now);
 assert.equal(v.cycle,0);assert.equal(v.nextYield,60000);assert.equal(v.supplies.bones,0);
});
test('timers format duration without negative or NaN labels',()=>{
 assert.equal(formatWait(-1),'0s');assert.equal(formatWait(NaN),'0s');assert.equal(formatWait(61000),'1m 01s');assert.equal(formatWait(3661000),'1h 1m');
});

test('daily rest status follows the reward AEST day across the UTC date boundary',async()=>{
 const {takeCampRest}=await import('../src/staminaRecoveryActions.js');
 const at=Date.UTC(2026,9,29,18),save=newSave(at);save.stamina={value:20,updatedAt:at};
 const rested=takeCampRest(save,at);assert.equal(rested.ok,true);assert.equal(rested.save.recovery.day,'2026-10-30');
 assert.equal(outpostView(rested.save,at).restDisabled,true);assert.equal(outpostView(rested.save,at).restReason,'Rest used today');
 const next=Date.UTC(2026,9,30,14),waiting={...rested.save,stamina:{value:20,updatedAt:next}};
 assert.equal(outpostView(waiting,next).restDisabled,false);assert.equal(takeCampRest(waiting,next).ok,true);
});
