import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters} from '../src/game.js';
import {normalizeJourneyLimits,JOURNEY_LIMITS} from '../src/journeyAutomationState.js';
import {JOURNEY_PROFILES,applyJourneyProfile,journeyProfileId} from '../src/journeyProfiles.js';
import {campaignJourneyDecision,reviewJourneyContinuation} from '../src/journeyAutomation.js';
import {campaignAutoNext,createBattle} from '../src/combatV2.js';
import {captureJourneyLoadout,applyJourneyLoadout} from '../src/journeyLoadout.js';
import {inventoryCapacity} from '../src/facilityState.js';
import {armOfflineJourney,settleOfflineJourney} from '../src/offlineJourney.js';
import {trainingStateKey} from '../src/trainingGrounds.js';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,10,9,7),fresh=()=>({...newSave(now),autoMode:'continuous'});
const decision=(s,changes={})=>campaignJourneyDecision(changes.won??s.stage,changes.next??encounters[s.stage],changes.power??1e8,s,now,changes.drops??0,changes.units??[],changes.count??1);
const protect=s=>{const c=structuredClone(s);for(const k of [...Object.keys(JOURNEY_LIMITS),'autoMode','guardianStop','tierStop','staminaStop','healthStop','storageStop'])delete c[k];return c;};
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
for(const profile of JOURNEY_PROFILES)test(profile.name+' applies only the documented safety rules without starting, spending, or changing a held target',()=>{
 const s=freeze({...fresh(),autoAdvance:false,journeyEquip:true,journeyGrowthReserve:1000,journeyStopStage:500}),before=JSON.stringify(s),r=applyJourneyProfile(s,profile.id);
 assert.equal(r.ok,true,r.reason);assert.deepEqual(protect(r.save),protect(s));assert.equal(r.save.journeyStopStage,500);assert.equal(r.save.autoAdvance,false);assert.equal(r.save.journeyEquip,true);assert.equal(r.save.journeyGrowthReserve,1000);assert.equal(journeyProfileId(r.save),profile.id);assert.equal(JSON.stringify(s),before);
});
for(const context of [{battleActive:true},{battlePreparing:true}])test('profile rejects active context '+JSON.stringify(context),()=>assert.equal(applyJourneyProfile(fresh(),'safe',context).ok,false));
test('unknown profiles and prepared offline rules fail without a replacement save',()=>{
 for(const r of [applyJourneyProfile(fresh(),'invented'),applyJourneyProfile({...fresh(),offlineJourney:{at:now}},'safe')]){assert.equal(r.ok,false);assert.equal(r.save,undefined);}
});
for(const [key,max] of Object.entries(JOURNEY_LIMITS)){
 for(const value of [-1,0,1.5,max+1,Infinity,NaN,'20',true,null])test(key+' ignores invalid/off value '+String(value),()=>assert.deepEqual(normalizeJourneyLimits({[key]:value}),{}));
 for(const value of [1,max])test(key+' preserves valid boundary '+value,()=>assert.deepEqual(normalizeJourneyLimits({[key]:value}),{[key]:value}));
}
test('default/legacy saves gain no extra limits or schema version',()=>{
 const s=newSave(now),r=restore(JSON.parse(JSON.stringify(s)),now);assert.deepEqual(normalizeJourneyLimits(r),{});assert.equal(r.version,s.version);assert.equal(decision(fresh()).next,2);
});
test('target includes the target fight and stops immediately after clearing it',()=>{
 assert.equal(decision({...fresh(),journeyStopStage:2}).next,2);
 const s={...fresh(),stage:2,journeyStopStage:2};assert.equal(decision(s).code,'target');assert.equal(decision({...s,journeyStopStage:1}).code,'target');
});
for(const count of [1,5,20,100])test('inclusive run limit '+count,()=>{
 const s={...fresh(),journeyRunLimit:count};assert.equal(decision(s,{count}).code,'limit');if(count>1)assert.equal(decision(s,{count:count-1}).next,2);
});
test('power margin is strict at equality and applies even in continuous mode',()=>{
 const next={global:2,power:100,boss:false};
 for(const mode of ['cautious','continuous']){
  const s={...fresh(),autoMode:mode,journeyPowerMargin:25};assert.equal(decision(s,{next,power:125}).code,'power');assert.equal(decision(s,{next,power:125.1}).next,2);
 }
 assert.equal(decision({...fresh(),journeyPowerMargin:0},{next,power:0}).next,2);
});
test('new storage percentage includes pending drops exactly once',()=>{
 const s={...fresh(),storageStop:true,journeyStoragePercent:75};const threshold=Math.ceil(inventoryCapacity(s)*.75);s.inventory.items=Array(threshold-1).fill({});
 assert.equal(decision(s).next,2);assert.equal(decision(s,{drops:1}).code,'storage');assert.equal(decision({...s,storageStop:false},{drops:1}).next,2);
});
for(const [name,edit,changes,code] of [
 ['disabled',s=>s.autoAdvance=false,{},'disabled'],
 ['boss',s=>s.guardianStop=true,{next:{...encounters[1],boss:true}},'boss'],
 ['tier',s=>{s.stage=1000;s.tierStop=true;},{},'tier'],
 ['health',s=>s.healthStop=40,{units:[{hp:40,max:100}]},'health'],
 ['stamina',s=>{s.staminaStop=10;s.stamina={value:10,updatedAt:now};},{},'stamina'],
 ['replay',s=>s.stage=2,{won:1},'replay']
])test('explainable legacy stop '+name+' matches the compatibility API',()=>{
 const s=fresh();edit(s);const r=decision(s,changes);assert.equal(r.code,code);assert.equal(r.next,null);assert.ok(r.reason.length>5);
 assert.equal(campaignAutoNext(changes.won??s.stage,changes.next??encounters[s.stage],changes.power??1e8,s,now,0,changes.units??[]),null);
});
test('campaign completion and invalid successor fail closed',()=>{
 assert.equal(campaignJourneyDecision(10000,null,1e8,{...fresh(),stage:10000},now).code,'complete');assert.equal(decision(fresh(),{next:{global:3,power:1}}).code,'invalid');
});
function completed(s){return {index:1,ended:true,victory:true,autoNext:2,journeyCount:1,units:s.active.map(id=>({id,hp:90,max:100}))};}
test('continuation allows the expected rewarded frontier and rejects every late safety change',()=>{
 const s={...fresh(),stage:2},c=completed(s),next=encounters[1];assert.equal(reviewJourneyContinuation(s,c,next,1e8,now,s.active).next,2);
 for(const [key,value,code] of [['autoAdvance',false,'disabled'],['journeyStopStage',1,'target'],['journeyRunLimit',1,'limit'],['healthStop',100,'health'],['offlineJourney',{at:now},'offline'],['stage',3,'changed']]){
  const state={...s,[key]:value};assert.equal(reviewJourneyContinuation(state,c,next,1e8,now,s.active).code,code);
 }
 assert.equal(reviewJourneyContinuation(s,c,next,1e8,now,['tri']).code,'crew');
 assert.equal(reviewJourneyContinuation(s,{...c,autoNext:null},next,1e8,now,s.active).code,'changed');
});
test('new limits survive raw JSON, compact save, restore and cloud validation',()=>{
 const s={...fresh(),journeyStopStage:500,journeyRunLimit:12,journeyPowerMargin:20,journeyStoragePercent:75},saved=captureJourneyLoadout(s);
 for(const input of [saved,encodeSave(saved)]){
  assert.equal(validateCloudSave(input),null);const r=restore(JSON.parse(JSON.stringify(input)),now);assert.deepEqual(normalizeJourneyLimits(r),normalizeJourneyLimits(s));assert.deepEqual(normalizeJourneyLimits(r.journeyLoadout),normalizeJourneyLimits(s));assert.deepEqual(r.inventory,s.inventory);assert.equal(r.version,s.version);
 }
});
test('old Journey loadouts clear newer optional stops without losing gear or currency',()=>{
 const s=captureJourneyLoadout(fresh()),changed={...s,journeyStopStage:2,journeyPowerMargin:50,journeyRunLimit:1};const r=applyJourneyLoadout(changed);assert.equal(r.ok,true,r.reason);assert.deepEqual(normalizeJourneyLimits(r.save),{});assert.deepEqual(r.save.inventory,s.inventory);assert.equal(r.save.bones,s.bones);
});
test('Journey loadouts cannot invalidate prepared offline or frozen Rift crews',()=>{
 const s=captureJourneyLoadout(fresh());for(const changed of [{...s,offlineJourney:{at:now}},{...s,ancientRift:{active:{snapshot:{crew:['rex']}}}}]){const before=JSON.stringify(changed);assert.equal(applyJourneyLoadout(changed).ok,false);assert.equal(JSON.stringify(changed),before);}
});
test('W61 prepared runs keep the exact legacy fingerprint when no new limit is set',()=>{
 const s=fresh(),rules=[s.autoAdvance,s.autoMode,false,false,0,false,0,false,0],input=trainingStateKey(s)+JSON.stringify(rules);let hash=2166136261;
 for(let i=0;i<input.length;i++)hash=Math.imul(hash^input.charCodeAt(i),16777619);
 const armed=armOfflineJourney(s,now);assert.equal(armed.ok,true);assert.equal(armed.save.offlineJourney.key,hash>>>0);
});
for(const key of Object.keys(JOURNEY_LIMITS))test('prepared offline fingerprint includes '+key,()=>{
 const s={...fresh(),[key]:key==='journeyStopStage'?500:20},armed=armOfflineJourney(s,now);assert.equal(armed.ok,true,armed.reason);const changed={...armed.save,[key]:s[key]+1};assert.equal(settleOfflineJourney(changed,now+120000).ok,false);
});
for(const limit of [1,2,5])test('offline run limit '+limit+' stops with reason, pays only victories, and cannot settle twice',()=>{
 const s={...fresh(),journeyRunLimit:limit};s.dinos=s.dinos.map(d=>d.owned?{...d,atk:1e6,hp:1e6}:d);
 const armed=armOfflineJourney(s,now);const r=settleOfflineJourney(armed.save,now+20*60000);assert.equal(r.ok,true,r.reason);assert.equal(r.wins,limit);assert.equal(r.save.stage,limit+1);assert.match(r.reason,/limit/);assert.equal(settleOfflineJourney(r.save,now+20*60000).ok,false);
});
test('offline target stage is inclusive, persists through reload, and cannot prepare after completion',()=>{
 const s={...fresh(),journeyStopStage:3};s.dinos=s.dinos.map(d=>d.owned?{...d,atk:1e6,hp:1e6}:d);const armed=armOfflineJourney(s,now),loaded=restore(encodeSave(armed.save),now);
 const r=settleOfflineJourney(loaded,now+20*60000);assert.equal(r.ok,true,r.reason);assert.equal(r.wins,3);assert.equal(r.save.stage,4);assert.match(r.reason,/Target stage 3/);assert.equal(armOfflineJourney(r.save,now+30*60000).ok,false);
});
test('invalid Offline Journey clocks retain the entire prepared save',()=>{
 const armed=armOfflineJourney(fresh(),now).save;
 for(const clock of [NaN,Infinity,'later',now-1,8e15]){const before=JSON.stringify(armed);assert.equal(settleOfflineJourney(armed,clock).ok,false);assert.equal(JSON.stringify(armed),before);}
});
