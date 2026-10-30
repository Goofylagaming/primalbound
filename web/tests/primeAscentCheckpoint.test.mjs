import test from 'node:test';import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';import {createBattle} from '../src/combatV2.js';
import {readAscentCheckpoint,ascentRandom} from '../src/primeAscentCheckpoint.js';
const fixture=()=>{const save=newSave(1),encounter=structuredClone(encounters[49]);return {version:1,id:'ascent-1',family:'frontier-crown-of-ash',rank:'initiate',rng:123,encounter,battle:createBattle(encounter,save.dinos.filter(d=>d.owned),save)};};
test('checkpoint detaches frozen battle and survives JSON roundtrip',()=>{const raw=fixture(),result=readAscentCheckpoint(raw);assert.equal(result.ok,true);assert.deepEqual(result.checkpoint,JSON.parse(JSON.stringify(raw)));result.checkpoint.battle.units[0].hp=0;assert.notEqual(raw.battle.units[0].hp,0);});
test('malformed checkpoints reject without erasing the original',()=>{
 const mutations=[x=>x.version=2,x=>x.rng=-1,x=>x.rng=2**32,x=>x.rank='unknown',x=>x.battle.turn=601,x=>x.battle.enemyHP=NaN,x=>x.battle.enemyHP=x.battle.enemyMax+1,x=>x.battle.units[1].id=x.battle.units[0].id,x=>x.battle.heroHP=0,x=>x.battle.victory=true,x=>x.battle.units[0].position='rear',x=>x.extra=1];
 for(const mutate of mutations){const raw=fixture();mutate(raw);const before=structuredClone(raw);assert.equal(readAscentCheckpoint(raw).ok,false);assert.deepEqual(raw,before);}
 const cyclic=fixture();cyclic.encounter.self=cyclic;assert.equal(readAscentCheckpoint(cyclic).ok,false);
});
test('random stream resumes at the exact next draw and rejects coercion',()=>{for(const seed of [0,1,4294967295]){const first=ascentRandom(seed);for(let i=0;i<17;i++)first.next();const resumed=ascentRandom(first.state());for(let i=0;i<100;i++)assert.equal(resumed.next(),first.next());}for(const seed of ['1',-1,NaN,1.5,2**32])assert.throws(()=>ascentRandom(seed));});

test('checkpoint advances identically to the engine through repeated save/load boundaries',async()=>{
 const {advanceAscentCheckpoint}=await import('../src/primeAscentCheckpoint.js');const {advanceBattle}=await import('../src/combatV2.js');
 let checkpoint=fixture();checkpoint.battle.units.forEach(u=>{u.max=100000;u.hp=100000;});Object.assign(checkpoint.battle,{heroHP:300000,heroMax:300000,enemyHP:1000000,enemyMax:1000000});
 let expected=structuredClone(checkpoint.battle);const random=ascentRandom(checkpoint.rng);
 for(let i=0;i<20&&!expected.ended;i++){
  const before=structuredClone(checkpoint);expected=advanceBattle(expected,checkpoint.encounter,()=>random.next());
  const result=await advanceAscentCheckpoint(checkpoint);assert.equal(result.ok,true,result.reason);assert.deepEqual(checkpoint,before);
  checkpoint=JSON.parse(JSON.stringify(result.checkpoint));assert.deepEqual(checkpoint.battle,JSON.parse(JSON.stringify(expected)));assert.equal(checkpoint.rng,random.state());
 }
});
test('terminal and timed-out checkpoints do not advance or draw randomness',async()=>{
 const {advanceAscentCheckpoint}=await import('../src/primeAscentCheckpoint.js');
 for(const status of ['victory','defeat','timeout']){
  const raw=fixture();if(status==='timeout')raw.battle.turn=600;
  else{raw.battle.ended=true;if(status==='victory'){raw.battle.enemyHP=0;raw.battle.victory=true;}else{raw.battle.units.forEach(u=>u.hp=0);raw.battle.heroHP=0;}}
  const result=await advanceAscentCheckpoint(raw);assert.equal(result.ok,true,result.reason);assert.equal(result.status,status);assert.deepEqual(result.checkpoint,JSON.parse(JSON.stringify(raw)));
 }
 assert.equal((await advanceAscentCheckpoint({version:2})).ok,false);
});

test('the checkpoint API resumes in a separate process with the same next round',async()=>{
 const {spawnSync}=await import('node:child_process');const {advanceAscentCheckpoint}=await import('../src/primeAscentCheckpoint.js');
 const moduleUrl=new URL('../src/primeAscentCheckpoint.js',import.meta.url).href;
 const raw=fixture(),first=await advanceAscentCheckpoint(raw);assert.equal(first.ok,true);
 const expected=await advanceAscentCheckpoint(first.checkpoint);
 const script=`import {advanceAscentCheckpoint} from ${JSON.stringify(moduleUrl)};let text='';for await(const c of process.stdin)text+=c;process.stdout.write(JSON.stringify(await advanceAscentCheckpoint(JSON.parse(text))));`;
 const child=spawnSync(process.execPath,['--input-type=module','-e',script],{input:JSON.stringify(first.checkpoint),encoding:'utf8',timeout:30000});
 assert.equal(child.status,0,child.stderr);assert.deepEqual(JSON.parse(child.stdout),expected);
});

test('all five Frontier mechanic families survive checkpoint reloads with exact effects and RNG',async()=>{
 const {PRIME_FRONTIER_HUNTS,primeFrontierEncounter}=await import('../src/primeFrontier.js');
 const {advanceAscentCheckpoint}=await import('../src/primeAscentCheckpoint.js');const {advanceBattle}=await import('../src/combatV2.js');
 const seen=new Set();let hazard=false,mutation=false;
 for(const hunt of PRIME_FRONTIER_HUNTS)for(const seed of [1,123,4294967295]){
  const save=newSave(1),encounter=primeFrontierEncounter(hunt.id,encounters),battle=createBattle(encounter,save.dinos.filter(d=>d.owned),save);
  // Synthetic durable party isolates effect persistence; not a difficulty claim.
  battle.units.forEach(u=>{u.hp=1000000;u.max=1000000;u.attack=50;});Object.assign(battle,{heroHP:3000000,heroMax:3000000,enemyHP:10000000,enemyMax:10000000,enemyPower:100});
  let checkpoint={version:1,id:'ascent-effects',family:hunt.id,rank:'initiate',rng:seed,encounter,battle};
  let expected=structuredClone(battle);const random=ascentRandom(seed);
  for(let round=0;round<12&&!expected.ended;round++){
   expected=advanceBattle(expected,encounter,()=>random.next());
   const result=await advanceAscentCheckpoint(JSON.parse(JSON.stringify(checkpoint)));assert.equal(result.ok,true,`${hunt.id}: ${result.reason}`);
   checkpoint=result.checkpoint;assert.deepEqual(checkpoint.battle,JSON.parse(JSON.stringify(expected)));assert.equal(checkpoint.rng,random.state());
   if(expected.last?.mechanicEvent)seen.add(hunt.id);if(expected.groundHazardTurns>0)hazard=true;if(expected.last?.mutationAbility)mutation=true;
  }
 }
 assert.equal(seen.size,5);assert.equal(hazard,true);assert.equal(mutation,true);
});

test('prepared turn applies once and rejects a racing or substituted checkpoint',async()=>{
 const {prepareAscentAdvance,applyAscentAdvance}=await import('../src/primeAscentCheckpoint.js');
 const raw=fixture(),before=structuredClone(raw),first=await prepareAscentAdvance(raw),racing=await prepareAscentAdvance(raw);
 assert.equal(first.ok,true);assert.equal(racing.ok,true);assert.deepEqual(raw,before);
 const applied=applyAscentAdvance(raw,first.token);assert.equal(applied.ok,true);assert.equal(applied.checkpoint.battle.turn,1);
 assert.equal(applyAscentAdvance(applied.checkpoint,first.token).ok,false);
 assert.equal(applyAscentAdvance(applied.checkpoint,racing.token).ok,false);
 assert.equal(applyAscentAdvance(raw,racing.token).ok,false,'a stale review is consumed even if old data reappears');
 assert.equal(applyAscentAdvance(raw,{}).ok,false);assert.equal(applyAscentAdvance(raw,JSON.parse(JSON.stringify(first.token))).ok,false);
 for(const change of [x=>x.id='ascent-other',x=>x.rng++,x=>x.battle.units[0].attack++,x=>x.encounter.power++]){
  const review=await prepareAscentAdvance(raw),changed=structuredClone(raw);change(changed);const saved=structuredClone(changed);
  assert.equal(applyAscentAdvance(changed,review.token).ok,false);assert.deepEqual(changed,saved);
 }
 assert.deepEqual(raw,before);
});

test('catalog binding rejects substituted ranks, mechanics and legacy reward identities',async()=>{
 const {readBoundAscentCheckpoint}=await import('../src/primeAscentCheckpoint.js');const {primeAscentEncounter}=await import('../src/primeAscentCatalog.js');
 const save=newSave(1),family='frontier-crown-of-ash',rank='initiate',encounter=primeAscentEncounter(family,rank,encounters);
 const raw={version:1,id:'ascent-bound',family,rank,rng:123,encounter,battle:createBattle(encounter,save.dinos.filter(d=>d.owned),save)};
 assert.equal((await readBoundAscentCheckpoint(raw,encounters)).ok,true);
 const reordered={...raw,encounter:Object.fromEntries(Object.entries(encounter).reverse())};assert.equal((await readBoundAscentCheckpoint(reordered,encounters)).ok,true);
 for(const mutate of [x=>x.rank='apex',x=>x.encounter.power++,x=>x.encounter.primeAscent.mechanic.period++,x=>x.encounter.primeAscent.version=2,x=>x.battle.primeAscentId='different',x=>x.battle.primeFrontierId=family,x=>x.battle.mechanic.pattern='lunge']){
  const copy=structuredClone(raw);mutate(copy);const before=structuredClone(copy);assert.equal((await readBoundAscentCheckpoint(copy,encounters)).ok,false);assert.deepEqual(copy,before);
 }
});
