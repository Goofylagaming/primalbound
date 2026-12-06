import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species} from '../src/game.js';
import {weekStart,WEEK_MS,freshWeekly,normalizeWeekly,weeklyView,creditWeekly,creditGatheringContracts,claimWeekly,claimAllWeekly} from '../src/weeklyContracts.js';
import {collectGathering,selectGatheringActivity} from '../src/campSkills.js';
import {startCrafting,collectCrafting,cancelCrafting} from '../src/crafting.js';
import {repeatStage} from '../src/progression.js';
import {breedEgg,hatchEgg} from '../src/breeding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=Date.UTC(2026,9,21,12),monday=Date.UTC(2026,9,18,14),next=monday+WEEK_MS;
const fresh=()=>newSave(now);
const ready=s=>({...s,weekly:{...s.weekly,counters:{wins:20,gather:120,craft:8,hatches:1,survey:10,mutants:2}}});

test('weekly boundaries are Monday 00:00 AEST, including year transitions',()=>{
 assert.equal(weekStart(now),monday);assert.equal(weekStart(next-1),monday);assert.equal(weekStart(next),next);
 assert.equal(new Date(weekStart(Date.UTC(2027,0,1))).toISOString(),'2026-12-27T14:00:00.000Z');
 assert.throws(()=>weekStart(NaN));assert.throws(()=>weekStart(-1));
});
test('legacy UTC weekly progress migrates into the matching AEST week',()=>{
 const legacyWeek=Date.UTC(2026,9,19),raw={...freshWeekly(now,3000),version:1,week:legacyWeek,startedAt:legacyWeek,counters:{wins:7,gather:8,craft:1,hatches:0,survey:4,mutants:1},claimed:['trailblazer']};
 const migrated=normalizeWeekly(raw,now,3000);
 assert.equal(migrated.version,2);assert.equal(migrated.week,monday);
 assert.equal(migrated.counters.wins,7);assert.deepEqual(migrated.claimed,['trailblazer']);
});
test('new and migrated saves start counters at zero, never from lifetime balances',()=>{
 const s=fresh();assert.equal(s.weekly.startedAt,now);assert.equal(weeklyView(s,now).ready,0);
 const old={...s,wins:90000,bones:9e9,stage:3000};delete old.weekly;
 const restored=restore(old,now);assert.deepEqual(restored.weekly.counters,freshWeekly(now,3000).counters);
 assert.equal(restored.weekly.startedAt,now);assert.equal(restored.wins,90000);assert.equal(restored.bones,9e9);
});
test('weekly view and normalization are pure and old unrelated data is untouched',()=>{
 const s=fresh(),before=JSON.stringify(s);
 const v=weeklyView(s,now);assert.equal(v.contracts.length,6);assert.equal(v.contracts[5].locked,true);
 assert.equal(JSON.stringify(s),before);assert.equal(v.resetAt,next);
});
test('featured biome starts unlocked and does not reroll when the campaign advances',()=>{
 for(const stage of [1,49,50,51,100,999,1001,5000]){
  const s={...fresh(),stage,weekly:freshWeekly(now,stage)};
  assert.ok(s.weekly.biome*50+1<=stage);
  assert.equal(weeklyView({...s,stage:10000},now).state.biome,s.weekly.biome);
 }
});
test('battle wins and sweep counts credit only the matching featured biome',()=>{
 let s=fresh();s=creditWeekly(s,{type:'battle',count:5,biome:s.weekly.biome,mutant:false},now);
 assert.equal(s.weekly.counters.wins,5);assert.equal(s.weekly.counters.survey,5);assert.equal(s.weekly.counters.mutants,0);
 s=creditWeekly(s,{type:'battle',count:1,biome:(s.weekly.biome+1)%20,mutant:true},now);
 assert.equal(s.weekly.counters.wins,6);assert.equal(s.weekly.counters.survey,5);assert.equal(s.weekly.counters.mutants,1);
});
test('invalid event counts, future timestamps and unknown actions grant no progress',()=>{
 const s=fresh();for(const count of [0,-1,NaN,Infinity,1.5,1000001])assert.equal(creditWeekly(s,{type:'battle',count},now),s);
 assert.equal(creditWeekly(s,{type:'nope',count:1},now),s);
 assert.equal(creditWeekly(s,{type:'craft',count:1,completedAt:now+1},now),s);
 assert.equal(creditWeekly(s,{type:'gather',count:1,intervalMs:-1},now),s);
});
test('a new week resets counters and claims without touching inventory or resources',()=>{
 const s=ready(fresh());s.weekly.claimed=['trailblazer'];
 const v=weeklyView(s,next);assert.equal(v.ready,0);assert.deepEqual(v.state.claimed,[]);assert.equal(v.state.startedAt,next);
 const r=creditWeekly(s,{type:'battle',count:1,biome:v.state.biome},next);
 assert.equal(r.weekly.week,next);assert.equal(r.weekly.counters.wins,1);assert.equal(r.bones,s.bones);assert.equal(r.inventory,s.inventory);
});
test('clock rollback cannot reopen the previous week or its claimed rewards',()=>{
 let s={...fresh(),weekly:freshWeekly(next,1)};s.weekly.counters.wins=25;
 s=claimWeekly(s,'trailblazer',next,next).save;
 assert.equal(weeklyView(s,now).blocked,true);
 assert.equal(creditWeekly(s,{type:'battle',count:25},now),s);
 assert.equal(claimWeekly(s,'trailblazer',monday,now).ok,false);
 const restored=restore(s,now);assert.equal(restored.weekly.week,next);assert.deepEqual(restored.weekly.claimed,['trailblazer']);
});
test('stale claim buttons cannot claim a new week after the Monday reset',()=>{
 const s=ready(fresh());assert.equal(claimWeekly(s,'trailblazer',monday,next).ok,false);
 assert.equal(claimAllWeekly(s,monday,next).ok,false);
});
test('single reward grants exact resources once and preserves workshop, genes and locks',()=>{
 const s=ready(fresh());s.inventory.items[0].locked=true;const before=JSON.stringify(s);
 const r=claimWeekly(s,'trailblazer',monday,now);assert.equal(r.ok,true);
 assert.equal(r.save.bones,s.bones+2500);assert.equal(r.save.essence,s.essence+5);
 assert.equal(r.save.workshop,s.workshop);assert.equal(r.save.campSkills,s.campSkills);assert.equal(r.save.genetics,s.genetics);
 assert.equal(r.save.inventory.items[0].locked,true);assert.equal(JSON.stringify(s),before);
 assert.equal(claimWeekly(r.save,'trailblazer',monday,now).ok,false);
 assert.equal(claimWeekly(restore(r.save,now),'trailblazer',monday,now).ok,false);
});
test('locked, incomplete and unknown contracts never pay rewards',()=>{
 const s=ready(fresh());assert.equal(claimWeekly(s,'anomaly',monday,now).ok,false);
 assert.equal(claimWeekly(fresh(),'trailblazer',monday,now).ok,false);
 assert.equal(claimWeekly(s,'unknown',monday,now).ok,false);
});
test('bulk collection pays each ready contract once, excluding the tier-locked hunt',()=>{
 const s=ready(fresh()),r=claimAllWeekly(s,monday,now);assert.equal(r.ok,true);assert.equal(r.count,5);
 assert.equal(r.save.bones,s.bones+9200);assert.equal(r.save.essence,10);assert.equal(r.save.shards,5);
 assert.equal(r.save.idle.herbs,8);assert.equal(r.save.idle.stones,10);assert.equal(r.save.weekly.claimed.length,5);
 assert.equal(claimAllWeekly(r.save,monday,now).ok,false);
});
test('bulk claim is atomic when any reward would overflow a resource',()=>{
 const s=ready(fresh());s.idle.herbs=Number.MAX_SAFE_INTEGER;const before=JSON.stringify(s);
 assert.equal(claimAllWeekly(s,monday,now).ok,false);assert.equal(JSON.stringify(s),before);
});
test('nonfinite currency and negative balances block claims without removing progress',()=>{
 for(const value of [NaN,Infinity,-1]){
  const s=ready(fresh());s.bones=value;assert.equal(claimWeekly(s,'trailblazer',monday,now).ok,false);
  assert.deepEqual(s.weekly.claimed,[]);
 }
});
test('gathering claims count completed cycles, not resource quantities or clicks',()=>{
 const s=fresh(),time=now+180000;
 const result=creditGatheringContracts(s,collectGathering(s,time),time);
 assert.equal(result.save.weekly.counters.gather,3);assert.equal(result.preview.reward.bones,30);
 const duplicate=creditGatheringContracts(result.save,collectGathering(result.save,time),time);
 assert.equal(duplicate.ok,false);assert.equal(result.save.weekly.counters.gather,3);
});
test('switching locations credits only the completed work actually settled',()=>{
 const s=fresh(),time=now+150000;
 const result=creditGatheringContracts(s,selectGatheringActivity(s,'fern-trail',time),time);
 assert.equal(result.ok,true);assert.equal(result.save.weekly.counters.gather,2);
 assert.equal(result.save.campSkills.partial.bonefield,30000);
});
test('offline gathering spanning Monday credits only completion times in the new week',()=>{
 const start=next-90000,s=newSave(start),time=next+90000;
 const result=creditGatheringContracts(s,collectGathering(s,time),time);
 assert.equal(result.preview.cycles,3);assert.equal(result.save.weekly.week,next);
 // Completion times: Sunday 23:59:30 AEST, Monday 00:00:30 AEST, Monday 00:01:30 AEST.
 assert.equal(result.save.weekly.counters.gather,2);
});
test('old capped offline gathering is not moved into a new week by collecting late',()=>{
 const start=next-2*86400000,s=newSave(start),time=next+60000;
 const result=creditGatheringContracts(s,collectGathering(s,time),time);
 assert.equal(result.preview.cycles,12*60);assert.equal(result.save.weekly.counters.gather,0);
 assert.equal(result.save.weekly.week,next);
});
test('migration starts tracking now without retroactive credit from saved partial work',()=>{
 const old=newSave(now-3600000);delete old.weekly;const s=restore(old,now);
 const time=now+30000,result=creditGatheringContracts(s,collectGathering(s,time),time);
 assert.ok(result.preview.cycles>=60);assert.equal(result.save.weekly.counters.gather,1); // one cycle completed exactly at enrollment
});
test('completion at the Monday boundary belongs to the new week',()=>{
 const s=newSave(next-60000),result=creditGatheringContracts(s,collectGathering(s,next),next);
 assert.equal(result.save.weekly.counters.gather,1);assert.equal(result.save.weekly.week,next);
});
test('fractional paused gathering time is handled without changing weekly credit',()=>{
 const s=fresh();s.campSkills.partial.bonefield=30000;
 const result=creditGatheringContracts(s,collectGathering(s,now+30000),now+30000);
 assert.equal(result.preview.cycles,1);assert.equal(result.save.weekly.counters.gather,1);
});
test('crafting completion—not order start or cancellation—earns weekly progress',()=>{
 const s=fresh();s.bones=10000;s.idle.herbs=100;
 const queued=startCrafting(s,'field-tonic',5,now);assert.equal(queued.ok,true);
 assert.equal(queued.save.weekly.counters.craft,0);
 const cancelled=cancelCrafting(queued.save,queued.job.id);assert.equal(cancelled.save.weekly.counters.craft,0);
 const completed=collectCrafting(queued.save,queued.job.id,queued.job.readyAt);
 const awarded=creditWeekly(completed.save,{type:'craft',count:completed.quantity,completedAt:queued.job.readyAt},queued.job.readyAt);
 assert.equal(awarded.weekly.counters.craft,5);assert.equal(collectCrafting(awarded,queued.job.id,queued.job.readyAt).ok,false);
});
test('a crafting order completed last week pays its items but no current-week credit',()=>{
 const start=next-60000,s=newSave(start);s.bones=10000;s.idle.herbs=100;
 const queued=startCrafting(s,'field-tonic',1,start),done=collectCrafting(queued.save,queued.job.id,next+60000);
 const awarded=creditWeekly(done.save,{type:'craft',count:done.quantity,completedAt:queued.job.readyAt},next+60000);
 assert.equal(awarded.workshop.tonics,1);assert.equal(awarded.weekly.counters.craft,0);
});
test('hatching counts once, while a rejected duplicate hatch cannot increment progress',()=>{
 const s=fresh();s.bones=5000;s.idle.herbs=10;s.dinos=s.dinos.map(d=>({...d,level:25}));
 const bred=breedEgg(s,'rex','raptor',species,now,()=>.2);assert.equal(bred.save.weekly.counters.hatches,0);
 const result=hatchEgg(bred.save,bred.egg.id,species,bred.egg.readyAt);
 const awarded=creditWeekly(result.save,{type:'hatch',count:1},bred.egg.readyAt);
 assert.equal(awarded.weekly.counters.hatches,1);assert.equal(hatchEgg(awarded,bred.egg.id,species,bred.egg.readyAt).ok,false);
});
test('normalization clamps counters, removes unknown claims and preserves supported version-7 saves',()=>{
 const s=fresh();s.weekly.counters={wins:1e10,gather:-1,craft:NaN};s.weekly.claimed=['trailblazer','trailblazer','bogus'];
 const normalized=normalizeWeekly(s.weekly,now,1);assert.equal(normalized.counters.wins,1e6);assert.equal(normalized.counters.gather,0);
 assert.deepEqual(normalized.claimed,['trailblazer']);
 const roundtrip=restore(JSON.parse(JSON.stringify({...s,weekly:normalized})),now);
 assert.equal(validateCloudSave(roundtrip),null);assert.deepEqual(roundtrip.weekly,normalized);
});
