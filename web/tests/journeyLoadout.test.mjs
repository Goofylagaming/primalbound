import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters} from '../src/game.js';
import {campaignAutoNext} from '../src/combatV2.js';
import {captureJourneyLoadout,applyJourneyLoadout} from '../src/journeyLoadout.js';

test('saved Journey loadout restores formation and rules and stops at the inclusive Health threshold',()=>{
 const save=captureJourneyLoadout({...newSave(0),autoMode:'continuous',healthStop:40,storageStop:true,guardianStop:true,staminaStop:10});
 const restored=restore(JSON.parse(JSON.stringify(save)),0);
 const result=applyJourneyLoadout({...restored,healthStop:0,active:['tri'],formation:['tri']});
 assert.ok(result.ok);
 const applied=result.save;
 assert.deepEqual(applied.formation,['rex','tri','raptor']);
 assert.equal(applied.healthStop,40);
 assert.equal(applied.storageStop,true);
 const next=encounters[1];
 assert.equal(campaignAutoNext(1,next,999999,applied,0,0,[{hp:20,max:50},{hp:20,max:50}]),null);
 assert.equal(campaignAutoNext(1,next,999999,applied,0,0,[{hp:21,max:50},{hp:20,max:50}]),2);
 const retired={...restored,dinos:restored.dinos.map(d=>d.id==='rex'?{...d,retired:true}:d)};
 assert.equal(applyJourneyLoadout(retired).ok,false);
});
