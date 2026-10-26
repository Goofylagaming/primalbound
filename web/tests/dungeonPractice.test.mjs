import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
import {prepareDungeonPractice,simulateDungeonPractice,runDungeonPractice,dungeonPracticeSeed} from '../src/dungeonPractice.js';
import {reviewDungeonRun,beginDungeonRun,startDungeonFloor,createDungeonBattle,resolveDungeonFloor} from '../src/dungeonRuns.js';
import {advanceBattle} from '../src/combatV2.js';
import {trainingRandom,trainingStateKey,trainingMechanics,TRAINING_ROUND_CAP} from '../src/trainingGrounds.js';
import {storePackPreset} from '../src/packPresets.js';
import {EQUIPMENT} from '../src/equipment.js';
const now=1793000000000,id='fangwood-depths',noWait=()=>Promise.resolve(),options={yieldControl:noWait};
const mission=()=>({id:'mission-1',edition:1,missionId:'fernwood-foraging',members:['rex'],startedAt:now,readyAt:now+15*60000,bonus:0});
function trained(stage=10){const s=newSave(now);s.stage=stage;s.formation=['tri','rex','raptor'];s.dinos=s.dinos.map(d=>({...d,level:10,atk:d.atk+54,hp:d.hp+315}));return s;}
function freeze(value){if(value&&typeof value==='object'){Object.freeze(value);Object.values(value).forEach(freeze);}return value;}

test('all 30 locked routes can be previewed with zero stamina, no rewards or save mutations',async()=>{
 const save=newSave(now);save.stamina.value=0;const before=JSON.stringify(save);freeze(save);
 for(const route of DUNGEONS){const plan=prepareDungeonPractice(save,route.id);assert.equal(plan.ok,true,plan.reason);assert.equal(plan.locked,true);assert.equal(plan.packs[0].run.encounters.length,5);const report=await simulateDungeonPractice(plan.packs[0],0,options);assert.ok(report.floors.length>=1&&report.floors.length<=5);}
 assert.equal(JSON.stringify(save),before);
});
test('full-route rehearsal exactly matches live battles, Health carryover and recovery at every floor',async()=>{
 const save=trained(),plan=prepareDungeonPractice(save,id),sample=await simulateDungeonPractice(plan.packs[0],0,{...options,includeReplay:true});
 const entered=beginDungeonRun(save,reviewDungeonRun(save,id,now,()=>.5),now);assert.equal(entered.ok,true);let live=entered.save;
 for(let i=0;i<sample.floors.length;i++){
  const run=live.dungeons.active,started=startDungeonFloor(live,run.id);assert.equal(started.ok,true);
  let battle=createDungeonBattle(run);assert.deepEqual(sample.floors[i].entryHealth,battle.units.map(u=>({id:u.id,hp:u.hp,max:u.max})));
  const random=trainingRandom(dungeonPracticeSeed(id,0,i));while(!battle.ended&&battle.turn<TRAINING_ROUND_CAP)battle=advanceBattle({...battle,feed:[]},run.encounters[i],random);
  assert.equal(sample.floors[i].rounds,battle.turn);assert.deepEqual(sample.floors[i].health,battle.units.map(u=>({id:u.id,hp:u.hp,max:u.max})));
  const resolved=resolveDungeonFloor(started.save,run.id,i,battle);assert.equal(resolved.ok,true);live=resolved.save;
  assert.equal(sample.floors[i].recovered,live.dungeons.active.health.reduce((n,u,j)=>n+u.hp-battle.units[j].hp,0));
 }
 assert.equal(sample.cleared,live.dungeons.active.cleared);assert.equal(sample.outcome,live.dungeons.active.status==='ready'?'victory':'defeat');
 assert.equal(save.stamina.value,100);assert.equal(save.dungeons.runs,0);
});
test('current and saved formation order, equipment and source snapshots stay independent',async()=>{
 const source=storePackPreset(trained(),'Rear first',['raptor','rex','tri']).save,before=JSON.stringify(source),plan=prepareDungeonPractice(source,id,'all');
 assert.deepEqual(plan.packs.map(p=>p.initial.units.map(u=>u.id)),[['tri','rex','raptor'],['raptor','rex','tri']]);
 const first=await runDungeonPractice(plan,options);assert.equal(JSON.stringify(source),before);
 source.dinos[0].atk*=100;source.stage=10001;source.inventory.equipped={};
 assert.deepEqual(await runDungeonPractice(plan,options),first);assert.notEqual(plan.fingerprint,trainingStateKey(source));
});
test('comparisons are repeatable, preserve every save field and never consume live random numbers',async()=>{
 const save=freeze(storePackPreset(trained(),'Solo',['rex']).save),before=JSON.stringify(save),plan=freeze(prepareDungeonPractice(save,id,'all')),oldRandom=Math.random;
 Math.random=()=>{throw Error('Live random number generator used');};
 try{const a=await runDungeonPractice(plan,options),b=await runDungeonPractice(plan,options);assert.deepEqual(a,b);assert.equal(a.reports.length,2);assert.ok(a.reports.every(r=>r.trials===20));assert.ok(a.reports[0].example.floors.every(f=>f.replay.length===f.rounds+1));}
 finally{Math.random=oldRandom;}
 assert.equal(JSON.stringify(save),before);
});
test('away companions can be rehearsed without recall, including during a real frozen run',async()=>{
 let save=trained();save=beginDungeonRun(save,reviewDungeonRun(save,id,now,()=>.5),now).save;
 save.missions.active=[mission()];const before=JSON.stringify(save),plan=prepareDungeonPractice(save,id);
 assert.equal(plan.ok,true);assert.deepEqual(plan.packs[0].away,['rex']);const result=await runDungeonPractice(plan,options);assert.deepEqual(result.reports[0].away,['rex']);assert.equal(JSON.stringify(save),before);assert.equal(save.dungeons.active.cleared,0);
});
test('missing presets and malformed stats fail instead of silently changing the pack',()=>{
 assert.equal(prepareDungeonPractice(trained(),'unknown').ok,false);assert.equal(prepareDungeonPractice(trained(),id,'pack-5').ok,false);
 for(const stage of [0,NaN,Infinity,10002,1.5])assert.equal(prepareDungeonPractice({...trained(),stage},id).ok,false);
 for(const active of [[],['rex','rex'],['rex','tri','raptor','stego']])assert.equal(prepareDungeonPractice({...trained(),active},id).ok,false);
 for(const value of [Infinity,NaN]){const save=trained();save.idle.claws=value;assert.equal(prepareDungeonPractice(save,id).ok,false);}
 const save=storePackPreset(trained(),'Solo',['rex']).save;save.dinos.find(d=>d.id==='tri').owned=false;
 const plan=prepareDungeonPractice(save,id,'all');assert.deepEqual(plan.packs.map(p=>p.id),['pack-1']);assert.equal(plan.skipped.length,1);
});
test('cancellation before work and between floors stops all reports and preserves the input',async()=>{
 const save=trained(),before=JSON.stringify(save),plan=prepareDungeonPractice(save,id),aborted=new AbortController();aborted.abort();
 await assert.rejects(runDungeonPractice(plan,{...options,signal:aborted.signal}),{name:'AbortError'});
 const controller=new AbortController();let yielded=0;
 await assert.rejects(runDungeonPractice(plan,{signal:controller.signal,yieldControl:()=>{yielded++;controller.abort();return Promise.resolve();}}),{name:'AbortError'});
 assert.equal(yielded,1);assert.equal(JSON.stringify(save),before);
});
test('unfinished fights hit the fixed round limit and cannot count as clears or defeats',async()=>{
 const plan=prepareDungeonPractice(trained(),id),pack=plan.packs[0];pack.run.encounters[0].power=1e8;
 pack.run.snapshot.party=pack.run.snapshot.party.map(d=>({...d,atk:1,hp:1e12}));
 const sample=await simulateDungeonPractice(pack,0,{...options,includeReplay:true});assert.equal(sample.outcome,'limit');assert.equal(sample.cleared,0);assert.equal(sample.rounds,120);assert.equal(sample.floors.length,1);assert.equal(sample.floors[0].replay.length,121);
 const result=await runDungeonPractice(plan,options);assert.equal(result.reports[0].unresolved,20);assert.equal(result.reports[0].wins,0);assert.equal(result.reports[0].losses,0);
});
test('floor reports distinguish reached samples, clears and before-rest Health',async()=>{
 const result=await runDungeonPractice(prepareDungeonPractice(trained(),id),options),report=result.reports[0];
 assert.equal(report.floors[0].reached,20);assert.equal(report.floors[4].meanRecovered,0);assert.equal(report.floors[4].cleared,report.wins);
 for(let i=0;i<5;i++){const f=report.floors[i];assert.ok(f.cleared<=f.reached);if(i)assert.equal(f.reached,report.floors[i-1].cleared);}
 for(const floor of report.example.floors)for(const state of floor.replay)assert.ok(state.events.every(text=>!text.includes('rewards collected!')));
});
test('downed companions remain down in actual rehearsals while living Health carries forward',async()=>{
 const save=trained();save.dinos.find(d=>d.id==='tri').hp=1;let foundDown=false,foundCarry=false;
 const plan=prepareDungeonPractice(save,id);
 for(let i=0;i<20;i++){
  const result=await simulateDungeonPractice(plan.packs[0],i,options);
  for(let j=0;j<result.floors.length-1;j++)for(const unit of result.floors[j].health){
   const next=result.floors[j+1].entryHealth.find(u=>u.id===unit.id);
   assert.equal(next.hp,unit.hp>0?Math.min(unit.max,unit.hp+Math.ceil(unit.max*.2)):0);
   if(unit.hp===0)foundDown=true;if(next.hp>0&&next.hp<next.max)foundCarry=true;
  }
 }
 assert.equal(foundDown,true);assert.equal(foundCarry,true);
});
test('formation and mission changes invalidate reports while stamina and resource accrual do not',()=>{
 const save=trained(),key=trainingStateKey(save);save.bones++;save.stamina.value--;assert.equal(trainingStateKey(save),key);
 save.formation.reverse();assert.notEqual(trainingStateKey(save),key);save.formation.reverse();save.missions.active=[mission()];assert.notEqual(trainingStateKey(save),key);
});
test('all 30 routes produce bounded full-run reports across twenty seeded samples',async()=>{
 for(const dungeon of DUNGEONS){
  const save=newSave(now),level=Math.min(100,Math.max(10,Math.ceil(dungeon.minStage/5)));save.stage=dungeon.minStage;
  save.formation=dungeon.minStage>=120?['tri','rex','spino']:['tri','rex','raptor'];save.active=[...save.formation];
  save.dinos=save.dinos.map(d=>({...d,owned:save.formation.includes(d.id)||d.owned,level,atk:d.atk+(level-1)*6,hp:d.hp+(level-1)*35,prime:level===100,primeGrowth:0}));
  for(const member of save.formation){save.inventory.equipped[member]={};for(const slot of ['fang','hide','relic']){const gear=EQUIPMENT.filter(g=>!g.setId&&g.slot===slot&&g.unlock<=save.stage-1).sort((a,b)=>(b.attack+b.hp*.1)-(a.attack+a.hp*.1))[0],uid=member+'-'+slot;save.inventory.items.push({uid,baseId:gear.id,level:dungeon.tier>=2?5:3});save.inventory.equipped[member][slot]=uid;}}
  const report=(await runDungeonPractice(prepareDungeonPractice(save,dungeon.id),options)).reports[0];assert.equal(report.trials,20);assert.equal(report.wins,20,dungeon.id+' prepared gear and role team must clear without extra growth');assert.equal(report.floors.length,5);assert.equal(report.example.floors.length,5);assert.ok(report.example.floors.every(f=>f.rounds<=120));
 }
});
test('the full six-pack workload reports bounded progress and the default scheduler supports cancellation',async()=>{
 let save=trained();for(let i=0;i<5;i++)save=storePackPreset(save,'Preset '+i,i%2?['rex','tri']:['tri','rex','raptor']).save;
 let latest;const result=await runDungeonPractice(prepareDungeonPractice(save,id,'all'),{...options,onProgress:p=>{latest=p;assert.ok(p.done<=p.total);}});
 assert.equal(result.reports.length,6);assert.equal(latest.total,120);assert.equal(latest.done,120);
 const controller=new AbortController();await assert.rejects(runDungeonPractice(prepareDungeonPractice(save,id),{signal:controller.signal,onProgress:()=>controller.abort()}),{name:'AbortError'});
});
test('Guardian previews explain Veilstalker mechanics without suggesting campaign reward multipliers',()=>{
 const plan=prepareDungeonPractice(trained(),'veilstalker-warrens'),guardian=plan.packs[0].run.encounters[4],hints=trainingMechanics(guardian);
 assert.ok(hints.some(text=>text.includes('Predator Veil')));assert.ok(hints.some(text=>text.includes('70% and 40%')));assert.ok(hints.every(text=>!text.includes('boss rewards')));
});
