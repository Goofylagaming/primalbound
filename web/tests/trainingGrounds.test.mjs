import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters} from '../src/game.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {storePackPreset} from '../src/packPresets.js';
import {awardGear,equipGear} from '../src/equipment.js';
import {TRAINING_TRIALS,TRAINING_ROUND_CAP,trainingEncounter,trainingPacks,trainingStateKey,trainingShortcuts,prepareTraining,trainingRandom,simulateTrainingTrial,summarizeTraining,runTraining,trainingMechanics} from '../src/trainingGrounds.js';
const now=Date.UTC(2026,9,22,1),fresh=()=>newSave(now),snapshot=s=>JSON.stringify(s),noWait=()=>Promise.resolve();
const freeze=s=>{if(s&&typeof s==='object'){Object.freeze(s);Object.values(s).forEach(freeze);}return s;};
function savedPacks(){let s=fresh();s=storePackPreset(s,'Apex scout',['rex']).save;s=storePackPreset(s,'Defensive pair',['tri','raptor']).save;return s;}
const options={yieldControl:noWait};

test('training has a fixed sample budget and safe strict stage boundaries',()=>{
 assert.equal(TRAINING_TRIALS,20);assert.equal(TRAINING_ROUND_CAP,120);
 for(const n of [1,1000,1001,9999,10000])assert.equal(trainingEncounter(n).global,n);
 for(const n of [0,-1,10001,NaN,Infinity,1.1,'1',null])assert.equal(trainingEncounter(n),null);
});
test('current and saved packs are discoverable without applying any preset',()=>{
 const s=savedPacks(),before=snapshot(s),p=trainingPacks(s);
 assert.deepEqual(p.map(x=>x.name),['Current pack','Apex scout','Defensive pair']);
 assert.ok(p.every(x=>x.available));assert.equal(p[1].party.length,1);assert.equal(snapshot(s),before);
});
test('practice preserves the current formation and each saved pack formation independently',()=>{
 let s=fresh();s.active=['raptor','tri','rex'];s=storePackPreset(s,'Reverse',['raptor','rex','tri']).save;
 const p=prepareTraining(s,1,'all');assert.equal(p.ok,true);
 assert.deepEqual(p.packs[0].initial.units.map(u=>u.id),['rex','tri','raptor']);
 assert.deepEqual(p.packs[1].initial.units.map(u=>u.id),['raptor','rex','tri']);
});
test('empty, duplicated and oversized current parties cannot silently fall back to other creatures',()=>{
 for(const active of [[],['rex','rex'],['rex','tri','raptor','stego']]){
  const s={...fresh(),active};assert.equal(trainingPacks(s)[0].available,false);assert.equal(prepareTraining(s,1).ok,false);
 }
});
test('missing or unowned preset members are rejected, not partially practised',()=>{
 const s=savedPacks();s.dinos.find(d=>d.id==='tri').owned=false;
 const p=prepareTraining(s,1,'pack-2');assert.equal(p.ok,false);assert.match(p.reason,/missing|recruited/);
 const all=prepareTraining(s,1,'all');assert.equal(all.ok,true);assert.deepEqual(all.packs.map(p=>p.id),['pack-1']);assert.equal(all.skipped.length,2);
});
test('a deleted preset does not resolve to the current team',()=>{
 assert.equal(prepareTraining(fresh(),1,'pack-5').ok,false);assert.equal(prepareTraining(fresh(),1,'invented').ok,false);
});
test('locked-stage previews use the real enemy but never unlock any stage',()=>{
 const s=freeze(fresh()),before=snapshot(s),p=prepareTraining(s,10000);
 assert.equal(p.ok,true);assert.equal(p.locked,true);assert.equal(p.encounter.global,10000);assert.equal(snapshot(s),before);
});
test('preparation matches campaign stats and snapshots equipment instead of moving it',()=>{
 const s=freeze(savedPacks()),p=prepareTraining(s,10,'current');
 const expected=createBattle(encounters[9],s.dinos.filter(d=>d.owned&&s.active.includes(d.id)),s);
 assert.deepEqual(p.packs[0].initial,expected);assert.notEqual(p.packs[0].initial,expected);
 assert.deepEqual(s.active,['rex','tri','raptor']);
});
test('higher-tier practice uses the saved expedition ascension, not the previewed tier',()=>{
 const s=fresh(),low=prepareTraining(s,1),high=prepareTraining(s,10000);
 assert.deepEqual(low.packs[0].initial.units,high.packs[0].initial.units);
 const advanced=prepareTraining({...s,stage:9001},10000);
 assert.ok(advanced.packs[0].initial.units[0].attack>high.packs[0].initial.units[0].attack);
});
test('invalid campaign progress fails preparation safely',()=>{
 for(const stage of [0,NaN,Infinity,10002,1.5])assert.equal(prepareTraining({...fresh(),stage},1).ok,false);
 assert.equal(prepareTraining({...fresh(),stage:10001},10000).ok,true);
});
test('invalid nonfinite battle stats do not produce a misleading result',()=>{
 const s=fresh();s.idle.claws=Infinity;
 assert.equal(prepareTraining(s,1).ok,false);
});
test('seeded practice is repeatable, bounded and never touches Math.random',async()=>{
 const p=prepareTraining(fresh(),10),old=Math.random;Math.random=()=>{throw Error('Live RNG should not run');};
 try{const a=await runTraining(p,options),b=await runTraining(p,options);assert.deepEqual(a,b);}finally{Math.random=old;}
 const a=trainingRandom(123),b=trainingRandom(123);for(let i=0;i<100;i++){const r=a();assert.equal(r,b());assert.ok(r>=0&&r<1);}
});
test('the simulated first sample resolves exactly like the existing combat engine',()=>{
 const s=fresh(),p=prepareTraining(s,50),seed=(Math.imul(50,2654435761)^Math.imul(1,2246822519)^0x5052494D)>>>0;
 let actual=createBattle(encounters[49],s.dinos.filter(d=>d.owned&&s.active.includes(d.id)),s);
 const random=trainingRandom(seed);while(!actual.ended&&actual.turn<TRAINING_ROUND_CAP)actual=advanceBattle(actual,encounters[49],random);
 const q=simulateTrainingTrial(p.packs[0],p.encounter,0,TRAINING_ROUND_CAP,true);
 assert.equal(q.rounds,actual.turn);assert.equal(q.outcome,actual.ended?actual.victory?'victory':'defeat':'limit');
 assert.equal(q.healthPercent,100*actual.heroHP/actual.heroMax);assert.equal(q.replay.at(-1).enemyHP,actual.enemyHP);
});
test('a whole comparison preserves every resource, collection, contract and save field',async()=>{
 const s=freeze(savedPacks()),before=snapshot(s),p=freeze(prepareTraining(s,50,'all')),planBefore=snapshot(p);
 const r=await runTraining(p,options);
 assert.equal(r.reports.length,3);assert.equal(snapshot(s),before);assert.equal(snapshot(p),planBefore);
 assert.deepEqual(restore(JSON.parse(snapshot(s))).inventory,s.inventory);
});
test('training simulates each saved formation in its remembered member order',async()=>{
 let s=fresh();s=storePackPreset(s,'Same team',['raptor','rex','tri']).save;
 const r=await runTraining(prepareTraining(s,50,'all'),options),[a,b]=r.reports;
 for(const field of ['wins','losses','unresolved','meanWinRounds','meanHealthPercent','meanDamage','meanReceived','meanHealing'])assert.deepEqual(a[field],b[field]);
 assert.deepEqual(b.initial.units.map(u=>u.id),['raptor','rex','tri']);
 assert.deepEqual(a.initial.units.map(u=>u.position),['frontline','centre','rear']);
 assert.deepEqual(b.initial.units.map(u=>u.position),['frontline','centre','rear']);
});
test('set effects and role synergies are included from actual worn gear',()=>{
 let s=fresh();const items=['fang','hide','relic'].map(slot=>({uid:'practice-'+slot,baseId:'set-lifebloom-2-'+slot,level:1,obtainedAt:now}));
 s=awardGear(s,items);for(const i of items)s=equipGear(s,'rex',i.uid).save;
 const p=prepareTraining(s,50);assert.equal(p.packs[0].initial.units.find(u=>u.id==='rex').setBonus.proc,'bloom');
 assert.ok(p.packs[0].initial.synergies.length>0);
});
test('snapshotted packs do not change after the source save is edited',()=>{
 const s=fresh(),p=prepareTraining(s,10),old=snapshot(p);
 s.dinos.find(d=>d.id==='rex').level=100;s.idle.claws=100;s.active=['tri'];
 assert.equal(snapshot(p),old);assert.notEqual(p.fingerprint,trainingStateKey(s));
});
test('the simulation is bounded and an unfinished trial is not a victory or a defeat',()=>{
 const p=prepareTraining(fresh(),5000),pack=JSON.parse(snapshot(p.packs[0]));
 for(const u of pack.initial.units){u.hp=u.max=1e12;u.attack=1;u.skill='';u.setBonus={proc:null,sets:[]};}
 pack.initial.heroHP=pack.initial.heroMax=3e12;
 const q=simulateTrainingTrial(pack,p.encounter,0,1,true);
 assert.equal(q.outcome,'limit');assert.equal(q.rounds,1);assert.equal(q.replay.length,2);
 const trials=Array.from({length:20},()=>q),r=summarizeTraining(pack,trials);
 assert.equal(r.unresolved,20);assert.equal(r.wins,0);assert.equal(r.losses,0);assert.equal(r.meanWinRounds,null);
});
test('unsafe sample/round counts are rejected before starting work',()=>{
 const p=prepareTraining(fresh(),10);
 for(const n of [0,121,Infinity,1.5,-1])assert.throws(()=>simulateTrainingTrial(p.packs[0],p.encounter,0,n));
 for(const n of [-1,20,Infinity,1.5])assert.throws(()=>simulateTrainingTrial(p.packs[0],p.encounter,n));
 assert.throws(()=>summarizeTraining(p.packs[0],[]));
});
test('damage reports count actual enemy Health removed rather than overkill',()=>{
 const s=fresh();s.idle.claws=10000;const p=prepareTraining(s,1),q=simulateTrainingTrial(p.packs[0],p.encounter,0,120,true);
 assert.equal(q.outcome,'victory');assert.equal(q.damage,p.packs[0].initial.enemyHP);
 assert.equal(q.rounds,1);assert.equal(q.replay.at(-1).enemyHP,0);
});
test('replay text never claims that practice awarded rewards',()=>{
 const s=fresh();s.idle.claws=1000;const p=prepareTraining(s,1),q=simulateTrainingTrial(p.packs[0],p.encounter,0,120,true);
 const log=q.replay.flatMap(f=>f.events).join('\n');assert.match(log,/PRACTICE VICTORY/);assert.doesNotMatch(log,/rewards collected!/);
 assert.match(log,/no rewards awarded/);
});
test('only one example replay per pack is retained, not all twenty transcripts',async()=>{
 const r=await runTraining(prepareTraining(fresh(),10),options),report=r.reports[0];
 assert.equal(report.trials,20);assert.ok(report.example.replay.length>=2);assert.equal(report.example.sample,1);assert.equal(report.trials,report.wins+report.losses+report.unresolved);
});
test('progress is bounded and reaches all twenty samples for each valid pack',async()=>{
 const events=[];const r=await runTraining(prepareTraining(savedPacks(),10,'all'),{...options,onProgress:e=>events.push(e)});
 assert.equal(events.length,60);assert.equal(events.at(-1).done,60);assert.equal(events.at(-1).total,60);
 assert.ok(events.every((e,i)=>e.done===i+1));assert.equal(r.reports.length,3);
});
test('cancellation before work and during a comparison aborts without side effects',async()=>{
 const s=freeze(savedPacks()),before=snapshot(s),plan=prepareTraining(s,10,'all'),controller=new AbortController();controller.abort();
 await assert.rejects(runTraining(plan,{...options,signal:controller.signal}),{name:'AbortError'});
 const active=new AbortController();let count=0;
 await assert.rejects(runTraining(plan,{...options,signal:active.signal,onProgress:()=>{if(++count===3)active.abort();}}),{name:'AbortError'});
 assert.equal(count,3);assert.equal(snapshot(s),before);
});
test('invalid plans cannot execute or create output',async()=>{
 for(const p of [null,{}, {...prepareTraining(fresh(),1),packs:[]},{...prepareTraining(fresh(),1),stage:10001}])await assert.rejects(runTraining(p,options));
});
test('combat state keys ignore resource/cooldown changes but notice gear, talents and presets',()=>{
 const s=fresh(),key=trainingStateKey(s);s.bones+=500;s.idle.herbs+=5;s.stamina.value=0;s.idle.last+=60000;
 assert.equal(trainingStateKey(s),key);s.idle.claws++;assert.notEqual(trainingStateKey(s),key);s.idle.claws--;
 s.inventory.items[0].level++;assert.notEqual(trainingStateKey(s),key);s.inventory.items[0].level--;
 const next=storePackPreset(s,'Scout',['rex']).save;assert.notEqual(trainingStateKey(next),key);
});
test('shortcuts respect campaign bounds and never wrap a completed campaign back into old bosses',()=>{
 assert.deepEqual(trainingShortcuts(fresh()),{frontier:1,guardian:10,mutant:1020});
 const last=trainingShortcuts({...fresh(),stage:10001});assert.equal(last.frontier,10000);assert.equal(last.guardian,10000);assert.equal(last.mutant,null);
});
test('all mutant types expose both their rank mechanic and readable mutation hints',()=>{
 const specials=new Set();for(const e of encounters){if(!e.mutation||specials.has(e.mutation.special))continue;specials.add(e.mutation.special);const text=trainingMechanics(e).join(' ');assert.match(text,/Mutation phases change at 70% and 40%/);assert.match(text,/Boss rank mechanic/);assert.match(text,/Rank pressure: enemy Health/);assert.ok(text.length>180);}
 assert.equal(specials.size,6);assert.equal(trainingMechanics(encounters[0]).length,1);
});
test('all ten expedition tiers and six mutant behaviours can be rehearsed without save changes',()=>{
 const s=freeze(fresh()),before=snapshot(s);
 const targets=[...Array.from({length:10},(_,i)=>i*1000+50),...Array.from(new Set(encounters.filter(e=>e.mutation).map(e=>e.mutation.id))).map(id=>encounters.find(e=>e.mutation?.id===id).global)];
 for(const stage of targets){const p=prepareTraining(s,stage),r=simulateTrainingTrial(p.packs[0],p.encounter);assert.ok(['victory','defeat','limit'].includes(r.outcome));assert.ok(r.rounds<=120);}
 assert.equal(snapshot(s),before);
});

test('replayed or malformed initial turns cannot evade the round limit',()=>{
 const p=prepareTraining(fresh(),10);
 for(const turn of [-1000000,NaN,Infinity,1]){const pack={...p.packs[0],initial:{...p.packs[0].initial,turn}};assert.throws(()=>simulateTrainingTrial(pack,p.encounter));}
 const ended={...p.packs[0],initial:{...p.packs[0].initial,ended:true}};assert.throws(()=>simulateTrainingTrial(ended,p.encounter));
});
