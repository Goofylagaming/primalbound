import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {armOfflineJourney,settleOfflineJourney} from '../src/offlineJourney.js';

test('offline combat resumes a reviewed setup and shares the live Health stop',()=>{
 const start=Date.UTC(2026,10,9);
 const save=restore(newSave(start),start);
 save.autoMode='continuous';
 save.healthStop=100;
 const armed=armOfflineJourney(save,start);
 assert.ok(armed.ok,armed.reason);
 const reloaded=restore(JSON.parse(JSON.stringify(armed.save)),start+600000);
 const result=settleOfflineJourney(reloaded,start+600000);
 assert.ok(result.ok,result.reason);
 assert.equal(result.wins,1);
 assert.equal(result.save.stage,2);
 assert.equal(settleOfflineJourney(result.save,start+600000).ok,false);
 assert.equal(settleOfflineJourney({...reloaded,healthStop:99},start+600000).ok,false);
});

test('offline combat cannot pass the next Guardian when the live Guardian stop is enabled',()=>{
 const start=Date.UTC(2026,10,9);
 const save=restore({...newSave(start),stage:9,guardianStop:true,autoMode:'continuous'},start);
 save.dinos=save.dinos.map(dino=>dino.owned?{...dino,atk:1e6,hp:1e6}:dino);
 const armed=armOfflineJourney(save,start);
 assert.ok(armed.ok);
 assert.equal(settleOfflineJourney(armed.save,start+59999).ok,false);
 const result=settleOfflineJourney(armed.save,start+30*60000);
 assert.ok(result.ok,result.reason);
 assert.equal(result.wins,1);
 assert.equal(result.save.stage,10);
});

test('old offline fights advance campaign without crediting the return day or week',()=>{
 const start=Date.UTC(2026,10,9);
 const save=restore(newSave(start),start);
 save.autoMode='continuous';save.healthStop=100;
 const armed=armOfflineJourney(save,start);
 const now=start+8*86400000;
 const result=settleOfflineJourney(restore(armed.save,now),now);
 assert.ok(result.ok,result.reason);
 assert.equal(result.save.stage,2);
 assert.equal(result.save.daily.battleWins,0);
 assert.equal(result.save.weekly.counters.wins,0);
});
