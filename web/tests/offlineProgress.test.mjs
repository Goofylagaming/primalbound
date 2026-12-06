import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {OFFLINE_CAP_MS,gatheringPreview,collectGathering} from '../src/campSkills.js';
import {OFFLINE_CAP_MAX_MS,offlineCapMs} from '../src/awayCap.js';
import {armOfflineJourney,settleOfflineJourney} from '../src/offlineJourney.js';
import {offlineActivityReport} from '../src/offlineProgress.js';
import {collectAwayProgress} from '../src/offlineJourney.js';
import {inventoryCapacity} from '../src/facilityState.js';

const hour=3600000;
const minute=60000;

function ready(start,stage=1){
 const save=restore({...newSave(start),stage,autoMode:'continuous',autoAdvance:true},start);
 save.dinos=save.dinos.map(dino=>dino.owned?{...dino,atk:1e12,hp:1e12}:dino);
 return save;
}

test('away cap stays at 12 hours until stage 1000, then adds 2 hours per 1000 stages',()=>{
 assert.equal(OFFLINE_CAP_MS,12*hour);
 assert.equal(OFFLINE_CAP_MAX_MS,24*hour);
 for(const stage of [1,999])assert.equal(offlineCapMs({stage}),12*hour,stage);
 assert.equal(offlineCapMs({stage:1000}),14*hour);
 assert.equal(offlineCapMs({stage:1999}),14*hour);
 assert.equal(offlineCapMs({stage:2000}),16*hour);
 assert.equal(offlineCapMs({stage:5999}),22*hour);
 assert.equal(offlineCapMs({stage:6000}),24*hour);
 assert.equal(offlineCapMs({stage:10000}),24*hour);
 assert.equal(offlineCapMs({stage:0}),12*hour);
 assert.equal(offlineCapMs(null),12*hour);
 const early=newSave(0);
 assert.equal(gatheringPreview(early,14*hour).cycles,12*60);
 assert.equal(gatheringPreview(early,14*hour).capReached,true);
 const late=newSave(0);late.stage=6000;
 const capped=gatheringPreview(late,30*hour);
 assert.equal(capped.cycles,24*60);
 assert.equal(capped.capReached,true);
 assert.equal(offlineCapMs(late),24*hour);
 assert.equal(gatheringPreview({...late,stage:1000},15*hour).cycles,14*60);
});

test('past-cap loss is shown and nothing is paid by the welcome-back report',()=>{
 const now=Date.UTC(2026,10,9,2);
 const save=newSave(now);
 save.idle.last=now-20*hour;
 save.stamina={value:40,updatedAt:now-4*hour};
 const startedAt=now-hour,unitMs=30000,quantity=1;
 const order={id:'order-1-'+startedAt.toString(36),recipeId:'field-tonic',quantity,startedAt,unitMs,readyAt:startedAt+unitMs*quantity,serial:1};
 save.workshop={...save.workshop,serial:1,job:order,queue:[order]};
 save.hatchery={...save.hatchery,eggs:[{id:'egg-1',readyAt:now-minute}]};
 save.missions={version:1,completed:0,next:2,routes:{},active:[{id:'mission-1',edition:1,missionId:'fernwood-foraging',members:['stego'],startedAt:now-15*minute,readyAt:now,bonus:0}]};
 const before=JSON.stringify(save);
 const report=offlineActivityReport(save,now);
 assert.equal(JSON.stringify(save),before);
 assert.equal(report.awayMs,20*hour);
 assert.equal(report.lostMs,8*hour);
 assert.equal(report.capMs,12*hour);
 assert.equal(report.timeAwayLabel,'Away for 20 hours');
 assert.equal(report.lostLabel,'8 hours past the 12-hour cap was not counted');
 assert.equal(report.capLabel,'Current cap: 12 hours');
 assert.ok(report.gathering.resources.some(entry=>entry.label==='Bones'&&entry.amount>0&&entry.perHour>0));
 assert.match(report.gathering.resources.find(entry=>entry.label==='Bones').text,/per hour/);
 assert.equal(report.orders.length,1);
 assert.equal(report.orders[0].name,'Field Tonic');
 assert.equal(report.eggs,1);
 assert.deepEqual(report.missions.map(mission=>mission.name),['Fernwood Foraging']);
 assert.equal(report.journey.armed,false);
 assert.match(report.journey.stoppedLabel,/not armed/);
 assert.match(report.dailyNote,/not backdated/);
 assert.equal(report.staminaRecovered,60);
 assert.equal(save.bones,450);
 assert.equal(save.stage,1);
});

test('an armed journey fights the full away window up to the cap and keeps its stops',()=>{
 const start=Date.UTC(2026,10,9);
 const armed=armOfflineJourney(ready(start),start);
 assert.equal(armed.ok,true);
 const long=settleOfflineJourney(armed.save,start+30*hour);
 assert.equal(long.ok,true);
 assert.equal(long.wins,12*60);
 assert.equal(long.save.stage,12*60+1);
 assert.match(long.reason,/Away cap reached/);
 assert.equal(long.save.daily.battleWins,0);
 assert.equal(long.save.weekly.counters.wins,12*60);

 const guardian=ready(start);guardian.stage=9;guardian.guardianStop=true;
 const guarded=settleOfflineJourney(armOfflineJourney(guardian,start).save,start+3*hour);
 assert.equal(guarded.wins,1);
 assert.equal(guarded.save.stage,10);
 assert.match(guarded.reason,/Elite or boss/);

 const hurt=ready(start);hurt.healthStop=100;
 const stopped=settleOfflineJourney(armOfflineJourney(hurt,start).save,start+2*hour);
 assert.equal(stopped.wins,1);
 assert.match(stopped.reason,/Health/);

 const tired=ready(start);tired.stamina={value:0,updatedAt:start};tired.staminaStop=20;
 const held=armOfflineJourney(tired,start);
 held.save.stamina={value:100,updatedAt:start};
 const rested=settleOfflineJourney(held.save,start+3*hour);
 assert.equal(rested.wins,1);
 assert.match(rested.reason,/Stamina/);

 const full=ready(start);full.storageStop=true;full.journeyStoragePercent=90;
 const sample=full.inventory.items[0];
 full.inventory.items=Array.from({length:inventoryCapacity(full)},(_,index)=>({...sample,uid:'bag-'+index}));
 const bag=settleOfflineJourney(armOfflineJourney(full,start).save,start+hour);
 assert.equal(bag.wins,1);
 assert.match(bag.reason,/storage/i);
});

test('a late campaign uses the longer cap and old wins are not backdated',()=>{
 const start=Date.UTC(2026,10,9);
 const late=ready(start,6000);
 const armed=armOfflineJourney(late,start);
 const result=settleOfflineJourney(armed.save,start+8*24*hour);
 assert.equal(result.ok,true,result.reason);
 assert.equal(result.wins,24*60);
 assert.equal(result.save.stage,6000+24*60);
 assert.equal(result.save.daily.battleWins,0);
 assert.equal(result.save.weekly.counters.wins,0);
 assert.match(result.reason,/not backdated|Away cap|Time allowance|cap/i);
});

test('collection pays gathering and the journey once, and an unarmed journey does not fight',()=>{
 const start=Date.UTC(2026,10,9);
 const save=ready(start);
 save.idle.last=start;
 const armed=armOfflineJourney(save,start);
 const now=start+2*minute;
 const before=JSON.stringify(armed.save);
 const report=offlineActivityReport(armed.save,now);
 assert.equal(JSON.stringify(armed.save),before);
 assert.equal(report.journey.wins,2);
 assert.match(report.dailyNote,/not backdated/);
 const paid=collectAwayProgress(armed.save,now);
 assert.equal(paid.ok,true);
 assert.equal(paid.journey.wins,2);
 assert.equal(paid.save.stage,3);
 assert.ok(paid.save.bones>armed.save.bones);
 assert.equal(paid.save.offlineJourney,undefined);
 assert.equal(paid.save.daily.battleWins,2);
 const again=collectAwayProgress(paid.save,now);
 assert.equal(again.ok,false);
 assert.equal(again.save,undefined);
 const idle=ready(start);
 const untouched=offlineActivityReport(idle,start+5*hour);
 assert.equal(untouched.journey.armed,false);
 assert.equal(idle.stage,1);
 assert.equal(collectGathering(idle,start+5*hour).save.stage,1);
});
