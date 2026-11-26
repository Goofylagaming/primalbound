import test from 'node:test';
import assert from 'node:assert/strict';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {freshExploration} from '../src/explorationState.js';
import {seasonTitleRecord} from '../src/seasonTitleState.js';
import {denseGearBase,withGearCount,encodedGearBytes,GEAR_CLOUD_LIMIT,GEAR_HEADROOM_BYTES} from '../scripts/lib/dense-gear-capacity.mjs';
import {CAMPAIGN_RACK_CAP} from '../src/facilityState.js';
import {cloudSyncDecision,countCreatures,countGear,formatPlayedAest,publicDeviceList,saveConflictSummary,cleanDeviceLabel,WORLD_SAVE_NOTE} from '../src/saveConflictSummary.js';
import {newSave} from '../src/game.js';

test('cross-device choices never merge and only continue a matching base revision',()=>{
 assert.equal(cloudSyncDecision({cloudExists:false,cloudRevision:0,baseRevision:null,sameSave:false}),'link');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:null,sameSave:false}),'choose');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:3,sameSave:false}),'choose');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:4,sameSave:false}),'continue');
 assert.equal(cloudSyncDecision({cloudExists:true,cloudRevision:4,baseRevision:null,sameSave:true}),'adopt');
 assert.equal(WORLD_SAVE_NOTE.includes('Primalbound World'),true);
 assert.equal(cleanDeviceLabel('  Field tent  '),'Field tent');
 assert.equal(cleanDeviceLabel('<script>'),null);
 assert.equal(cleanDeviceLabel('x'.repeat(41)),null);
});

test('a conflict summary counts creatures and compact gear and uses AEST',()=>{
 const save=newSave(1793133000000);
 save.stage=41;save.dinos[0].retired=true;
 save.inventory.items=['g1',{n:947}];
 const summary=saveConflictSummary(save,{playedAt:'2026-11-26T10:04:00.000Z',deviceLabel:'Kitchen tablet'});
 assert.equal(summary.stageLabel,'Stage 40');
 assert.equal(summary.creatures,countCreatures(save));
 assert.equal(summary.gear,947);assert.equal(countGear(save),947);
 assert.match(summary.playedAt,/AEST$/);
 assert.equal(formatPlayedAest(null),'Not recorded');
 assert.equal(summary.deviceLabel,'Kitchen tablet');
 const shown=publicDeviceList([{device_id:'field-tent-device1',label:'Field tent',last_revision:2,last_synced_at:'2026-11-26T10:04:00.000Z',sync_state:'separate'}],'field-tent-device1');
 assert.equal(shown[0].thisDevice,true);assert.equal(shown[0].separate,true);
 assert.equal(Object.hasOwn(shown[0],'device_id'),false);
});

test('cross-device metadata is outside the save, so the dense 947-item bag stays 239,760 bytes',()=>{
 const clock=1793133000000,base=denseGearBase();
 const ledger=freshExploration();
 Object.assign(ledger,{seen:120,last:Array(20).fill(120),total:1000000,steps:[3,3,3],relics:7,season:{start:clock-10000,enrolled:clock-5000,points:18,claims:7}});
 base.operations.exploration=ledger;base.operations.seasonRewards=seasonTitleRecord(ledger.season,'season-zero-pathfinder');
 const fitted=withGearCount(base,180+CAMPAIGN_RACK_CAP);
 const measured=encodedGearBytes(fitted,SAVE_FORMAT_VERSION);
 assert.equal(SAVE_FORMAT_VERSION,37);
 assert.equal(fitted.inventory.items.length,947);
 assert.equal(measured.bytes,239760);
 assert.equal(GEAR_CLOUD_LIMIT-measured.bytes,GEAR_HEADROOM_BYTES);
 assert.equal(MAX_SAVE_BYTES,250000);
 assert.equal(measured.encoded.deviceLabel,undefined);
 assert.equal(measured.encoded.baseRevision,undefined);
});
