import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters,species} from '../src/game.js';
import {WEEK_MS,WEEKLY_CONTRACTS,contractWeekStart,freshWeeklyContracts,weeklyForNow,weeklyView,creditWeekly,eligibleWeeklyActions,creditCampaignContracts,claimWeeklyContracts,claimWeeklyCache} from '../src/weeklyContracts.js';
import {collectGathering,selectGatheringActivity} from '../src/campSkills.js';
import {startCrafting,collectCrafting,cancelCrafting} from '../src/crafting.js';
import {repeatStage} from '../src/progression.js';
import {breedEgg,hatchEgg} from '../src/breeding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const monday=Date.UTC(2026,9,19),now=monday+2*86400000+12*3600000;
const fresh=(time=now)=>newSave(time);
const ready=(save,time=now)=>creditWeekly(save,Object.fromEntries(WEEKLY_CONTRACTS.map(c=>[c.key,c.target])),time);
const ids=WEEKLY_CONTRACTS.map(c=>c.id);

test('contract weeks use UTC Monday, including year boundaries and exact reset',()=>{
 assert.equal(contractWeekStart(now),monday);
 assert.equal(contractWeekStart(monday-1),monday-WEEK_MS);
 assert.equal(contractWeekStart(monday+WEEK_MS),monday+WEEK_MS);
 assert.equal(new Date(contractWeekStart(Date.UTC(2027,0,1))).toISOString(),'2026-12-28T00:00:00.000Z');
 assert.throws(()=>contractWeekStart(NaN),TypeError);
});
test('old saves initialise without converting historical wins, XP, materials or hatches',()=>{
 const s=fresh();delete s.weeklyContracts;s.wins=9999;s.bones=300000;s.stage=2001;s.hatchery.totalHatched=18;
 s.campSkills.skills.fossils.actions=1000;s.campSkills.skills.crafting.actions=400;
 const loaded=restore(s,now),v=weeklyView(loaded,now);
 assert.equal(v.state.rewardTier,3);assert.equal(v.completed,0);assert.equal(v.state.eligibleSince,now);
 assert.equal(loaded.wins,s.wins);assert.equal(loaded.bones,s.bones);assert.equal(loaded.hatchery.totalHatched,18);
 assert.deepEqual(loaded.campSkills,s.campSkills);
});
test('previews are pure; normalisation clamps counters and keeps valid receipts',()=>{
 const s=fresh(),before=JSON.stringify(s);weeklyView(s,now+1000);assert.equal(JSON.stringify(s),before);
 const raw={...s.weeklyContracts,counts:{wins:Infinity,gathering:-4,crafting:999999,hatches:2},claimed:['new-blood','new-blood','unknown']};
 const normal=weeklyForNow(raw,now);assert.equal(normal.counts.wins,0);assert.equal(normal.counts.gathering,0);assert.equal(normal.counts.crafting,10);assert.deepEqual(normal.claimed,['new-blood']);
 assert.equal(weeklyView({...s,weeklyContracts:normal},now).contracts.find(c=>c.id==='new-blood').ready,false);
});
test('successful activity credits are capped and invalid or unknown inputs are ignored',()=>{
 const s=creditWeekly(fresh(),{wins:999999,crafting:NaN,hatches:-2,unknown:42,guardians:1.5},now);
 assert.equal(s.weeklyContracts.counts.wins,30);assert.equal(s.weeklyContracts.counts.crafting,0);assert.equal(s.weeklyContracts.counts.hatches,0);assert.equal(s.weeklyContracts.counts.guardians,0);
});
test('one claim pays the exact frozen-tier reward and cannot be repeated or replayed after restore',()=>{
 let s=fresh();s.stage=1001;s.weeklyContracts=freshWeeklyContracts(now,1001);s=ready(s);
 const base=WEEKLY_CONTRACTS[0].reward,q=claimWeeklyContracts(s,[ids[0]],monday,now);
 assert.equal(q.ok,true);assert.equal(q.reward.bones,base.bones*2);assert.equal(q.save.bones,s.bones+base.bones*2);
 assert.equal(q.save.essence,s.essence+base.essence*2);assert.equal(claimWeeklyContracts(q.save,[ids[0]],monday,now).ok,false);
 assert.equal(claimWeeklyContracts(restore(q.save,now),[ids[0]],monday,now).ok,false);
 assert.deepEqual(q.save.inventory,s.inventory);assert.deepEqual(q.save.dinos,s.dinos);
});
test('claim all pays each selected contract once, rejects stale selection atomically',()=>{
 const s=ready(fresh()),before=JSON.stringify(s),r=claimWeeklyContracts(s,[ids[0],ids[0],ids[1]],monday,now);
 assert.equal(r.count,2);assert.equal(r.reward.bones,3000);assert.equal(s.bones,450);assert.equal(JSON.stringify(s),before);
 assert.equal(claimWeeklyContracts(r.save,[ids[0],ids[2]],monday,now).ok,false);
 assert.equal(claimWeeklyContracts(s,[ids[0],'unknown'],monday,now).ok,false);
 assert.equal(claimWeeklyContracts(s,[],monday,now).ok,false);
});
test('weekly cache needs four distinct claimed contracts, not merely four completed objectives',()=>{
 const s=ready(fresh());assert.equal(claimWeeklyCache(s,monday,now).ok,false);
 const three=claimWeeklyContracts(s,ids.slice(0,3),monday,now).save;assert.equal(claimWeeklyCache(three,monday,now).ok,false);
 const four=claimWeeklyContracts(three,[ids[3]],monday,now).save,c=claimWeeklyCache(four,monday,now);
 assert.equal(c.ok,true);assert.equal(c.reward.bones,4000);assert.equal(c.reward.essence,10);assert.equal(c.reward.shards,4);
 assert.equal(c.save.weeklyContracts.cacheClaimed,true);assert.equal(claimWeeklyCache(c.save,monday,now).ok,false);
});
test('week rollover resets objectives, archives summary and does not pay expired rewards',()=>{
 const s=claimWeeklyContracts(ready(fresh()),ids.slice(0,4),monday,now).save;
 const paid=claimWeeklyCache(s,monday,now).save,next=weeklyView(paid,monday+WEEK_MS);
 assert.equal(next.completed,0);assert.equal(next.claimed,0);assert.equal(next.state.cacheClaimed,false);
 assert.deepEqual(next.state.previous,{weekStart:monday,claimed:4,completed:6,cacheClaimed:true});
 assert.equal(claimWeeklyContracts(paid,[ids[4]],monday,monday+WEEK_MS).ok,false);
 assert.equal(paid.weeklyContracts.claimed.length,4);
});
test('an old week confirmation cannot consume a different week’s completed contracts',()=>{
 const s=creditWeekly(ready(fresh()),{wins:30},monday+WEEK_MS);
 assert.equal(s.weeklyContracts.weekStart,monday+WEEK_MS);
 assert.equal(claimWeeklyContracts(s,[ids[0]],monday,monday+WEEK_MS).ok,false);
 assert.equal(claimWeeklyContracts(s,[ids[0]],monday+WEEK_MS,monday+WEEK_MS).ok,true);
});
test('clock rollback preserves receipts and blocks claims or progress in a future saved week',()=>{
 let s=ready(fresh(monday+WEEK_MS),monday+WEEK_MS);
 s=claimWeeklyContracts(s,ids.slice(0,4),monday+WEEK_MS,monday+WEEK_MS).save;
 const v=weeklyView(s,now);assert.equal(v.clockAhead,true);assert.equal(v.state.claimed.length,4);
 assert.equal(creditWeekly(s,{wins:1},now),s);
 assert.equal(claimWeeklyCache(s,monday+WEEK_MS,now).ok,false);
 const loaded=restore(s,now);assert.equal(loaded.weeklyContracts.weekStart,monday+WEEK_MS);assert.equal(loaded.weeklyContracts.claimed.length,4);
});
test('reward tier stays fixed midweek and updates only on rollover',()=>{
 const s=fresh();s.stage=9001;assert.equal(weeklyView(s,now).state.rewardTier,1);
 assert.equal(weeklyView(s,monday+WEEK_MS).state.rewardTier,10);
});
test('corrupt or overflowing resource balances cannot consume a ready reward or cache',()=>{
 const s=ready(fresh());assert.equal(claimWeeklyContracts({...s,bones:Infinity},[ids[0]],monday,now).ok,false);
 assert.equal(claimWeeklyContracts({...s,essence:Number.MAX_SAFE_INTEGER},[ids[0]],monday,now).ok,false);
 const four=claimWeeklyContracts(s,ids.slice(0,4),monday,now).save;
 assert.equal(claimWeeklyCache({...four,shards:NaN},monday,now).ok,false);assert.equal(four.weeklyContracts.cacheClaimed,false);
});
test('campaign replays and stamina sweeps count each victory, guardian and mutant correctly',()=>{
 const s=fresh(),normal=creditCampaignContracts(s,encounters[0],1,now);
 assert.equal(normal.weeklyContracts.counts.wins,1);assert.equal(normal.weeklyContracts.counts.guardians,0);
 const boss=encounters.find(e=>e.boss),mutant=encounters.find(e=>e.mutation);
 const b=creditCampaignContracts(normal,boss,1,now);assert.equal(b.weeklyContracts.counts.guardians,1);
 const cleared={...s,stage:mutant.global+1},sweep=repeatStage(cleared,mutant,5,now);
 assert.equal(sweep.ok,true);assert.equal(sweep.save.weeklyContracts.counts.wins,5);assert.equal(sweep.save.weeklyContracts.counts.guardians,5);assert.equal(sweep.save.weeklyContracts.counts.mutants,3);
 assert.deepEqual(sweep.save.genetics,s.genetics);assert.equal(repeatStage(s,mutant,5,now).ok,false);
});
test('invalid campaign credit and failed stamina or capacity checks grant no progress',()=>{
 const s=fresh(),boss=encounters.find(e=>e.mutation);assert.equal(creditCampaignContracts(s,{},1,now),s);
 s.stage=boss.global+1;s.stamina.value=0;assert.equal(repeatStage(s,boss,5,now).ok,false);assert.equal(s.weeklyContracts.counts.wins,0);
 s.stamina.value=100;s.inventory.items=Array.from({length:120},(_,i)=>({uid:'a'+i,baseId:'bone-claws',level:1,obtainedAt:now}));
 assert.equal(repeatStage(s,boss,5,now).ok,false);assert.equal(s.weeklyContracts.counts.wins,0);
});
test('completion timestamps include Monday exactly and exclude pre-enrolment/offline work',()=>{
 const s=fresh(monday);
 assert.equal(eligibleWeeklyActions(s,monday-60000,60000,3,monday+60000),2);
 assert.equal(eligibleWeeklyActions(s,now+60000,60000,1,now),0);
 const joined=fresh(now);assert.equal(eligibleWeeklyActions(joined,now-60000,60000,3,now+60000),2);
 assert.equal(eligibleWeeklyActions(joined,NaN,60000,3,now),0);
});
test('gathering gives credit only on collection; duplicate or early collection grants nothing',()=>{
 const s=fresh();assert.equal(collectGathering(s,now+59999).ok,false);
 const r=collectGathering(s,now+120000);assert.equal(r.ok,true);assert.equal(r.save.weeklyContracts.counts.gathering,2);
 assert.equal(collectGathering(r.save,now+120000).ok,false);
 const switched=selectGatheringActivity(r.save,'fern-trail',now+180000);assert.equal(switched.ok,true);assert.equal(switched.save.weeklyContracts.counts.gathering,3);
});
test('offline gathering across Monday counts only new-week cycles and honours the existing eight-hour cap',()=>{
 const start=monday+WEEK_MS-120000,s=fresh(start);
 const r=collectGathering(s,monday+WEEK_MS+120000);assert.equal(r.preview.cycles,4);assert.equal(r.save.weeklyContracts.counts.gathering,3);
 const old=fresh(monday-WEEK_MS);old.idle.last=monday-12*3600000;
 const result=collectGathering(old,monday+3600000);assert.equal(result.preview.cycles,480);assert.equal(result.save.weeklyContracts.counts.gathering,0);
});
test('restoring an old save keeps pending gathering rewards but does not grant retroactive weekly credit',()=>{
 const s=fresh(now-3600000);delete s.weeklyContracts;const loaded=restore(s,now);
 const claimed=collectGathering(loaded,now);assert.equal(claimed.preview.cycles,60);assert.ok(claimed.preview.reward.bones>0);
 // The cycle completing exactly at enrolment is eligible; earlier cycles are not.
 assert.equal(claimed.save.weeklyContracts.counts.gathering,1);
});
test('crafting pays contract progress only when a complete order is successfully collected',()=>{
 const s=fresh();s.bones=50000;s.idle.herbs=100;s.idle.stones=100;
 const started=startCrafting(s,'field-tonic',5,now);assert.equal(started.save.weeklyContracts.counts.crafting,0);
 assert.equal(collectCrafting(started.save,started.job.id,now+1).ok,false);
 const complete=collectCrafting(started.save,started.job.id,started.job.readyAt);assert.equal(complete.ok,true);assert.equal(complete.save.weeklyContracts.counts.crafting,5);
 assert.equal(collectCrafting(complete.save,started.job.id,started.job.readyAt).ok,false);
 const cancelled=cancelCrafting(started.save,started.job.id);assert.equal(cancelled.save.weeklyContracts.counts.crafting,0);
});
test('orders spanning a reset count only the units completed in the current week',()=>{
 const end=monday+WEEK_MS,s=fresh(end-45000);s.bones=50000;s.idle.herbs=100;
 const start=startCrafting(s,'field-tonic',5,end-45000),result=collectCrafting(start.save,start.job.id,start.job.readyAt);
 assert.equal(result.quantity,5);assert.equal(result.save.workshop.tonics,5);assert.equal(result.save.weeklyContracts.counts.crafting,4);
});
test('waiting with an old completed order cannot move its weekly credit into a new week',()=>{
 const s=fresh(monday);s.bones=50000;s.idle.herbs=100;
 const start=startCrafting(s,'field-tonic',5,monday),result=collectCrafting(start.save,start.job.id,monday+WEEK_MS);
 assert.equal(result.save.weeklyContracts.counts.crafting,0);assert.equal(result.save.workshop.tonics,5);
});
test('full storage defers both gear and weekly crafting credit until collection succeeds',()=>{
 const s=fresh();s.bones=50000;s.idle.stones=100;
 const start=startCrafting(s,'flint-kit',5,now);
 start.save.inventory.items=Array.from({length:120},(_,i)=>({uid:'a'+i,baseId:'bone-claws',level:1,obtainedAt:now}));
 assert.equal(collectCrafting(start.save,start.job.id,start.job.readyAt).ok,false);assert.equal(start.save.weeklyContracts.counts.crafting,0);
 start.save.inventory.items.length=115;
 const result=collectCrafting(start.save,start.job.id,start.job.readyAt);assert.equal(result.save.weeklyContracts.counts.crafting,5);
});
test('hatching credits once only, never on incubation start or failed hatch',()=>{
 const s=fresh();s.bones=5000;s.idle.herbs=10;for(const id of ['rex','raptor'])s.dinos.find(d=>d.id===id).level=25;
 const egg=breedEgg(s,'rex','raptor',species,now,()=>0.1);assert.equal(egg.ok,true);assert.equal(egg.save.weeklyContracts.counts.hatches,0);
 assert.equal(hatchEgg(egg.save,egg.egg.id,species,now).ok,false);
 const hatched=hatchEgg(egg.save,egg.egg.id,species,egg.egg.readyAt);assert.equal(hatched.save.weeklyContracts.counts.hatches,1);
 assert.equal(hatchEgg(hatched.save,egg.egg.id,species,egg.egg.readyAt).ok,false);
});
test('week counters and reward receipts survive JSON, game restore and the cloud validator',()=>{
 const s=claimWeeklyContracts(ready(fresh()),ids.slice(0,4),monday,now).save;
 const complete=claimWeeklyCache(s,monday,now).save,reloaded=restore(JSON.parse(JSON.stringify(complete)),now);
 assert.deepEqual(reloaded.weeklyContracts,complete.weeklyContracts);assert.equal(validateCloudSave(reloaded),null);
 assert.deepEqual(reloaded.campSkills,s.campSkills);assert.deepEqual(reloaded.workshop,s.workshop);assert.deepEqual(reloaded.inventory,s.inventory);
 assert.equal(claimWeeklyCache(reloaded,monday,now).ok,false);
});
