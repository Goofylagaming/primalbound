import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {beginRift,enterRiftRoute,chooseRiftPerk,bankRift,riftToken} from '../src/ancientRift.js';
import {riftRoutes,riftEventPerk,riftGuardian} from '../src/ancientRiftRoutes.js';

test('defeat pays half the held cargo without overwriting a deeper record',()=>{
 const save=newSave(0);save.stage=10001;
 const seed=Array.from({length:100},(_,i)=>i).find(i=>riftRoutes(i,0).includes('fossil')&&riftRoutes(i,1).includes('battle'));
 const entered=beginRift(save,0,seed).save;
 const excavated=enterRiftRoute(entered,'fossil',riftToken(entered.ancientRift.active)).save;
 const lost=enterRiftRoute(excavated,'battle',riftToken(excavated.ancientRift.active)).save;
 assert.equal(lost.ancientRift.active.status,'defeated');
 const week=lost.ancientRift.active.week;
 lost.ancientRift.weekly={week,depth:5};
 const result=bankRift(lost,riftToken(lost.ancientRift.active));
 assert.equal(result.bones,32);
 assert.deepEqual(result.save.ancientRift.weekly,{week,depth:5});
 assert.equal(result.save.ancientRift.bestDepth,5);
});

test('Rift uses a frozen pack and deterministic fights, then banks held Bones once',()=>{
 const save=newSave(0);
 assert.equal(beginRift(save,0,1).ok,false);
 save.stage=10001;
 for(const dino of save.dinos.filter(dino=>dino.owned)){dino.hp=1e8;dino.atk=1e8;}
 const seed=Array.from({length:50},(_,i)=>i).find(i=>riftRoutes(i,0).includes('battle'));
 const started=beginRift(save,0,seed);
 assert.ok(started.ok,started.reason);
 const initial=started.save.ancientRift.active,token=riftToken(initial);
 const changed={...started.save,dinos:started.save.dinos.map(dino=>({...dino,atk:1,hp:1}))};
 const won=enterRiftRoute(changed,'battle',token);
 assert.ok(won.ok,won.reason);
 assert.deepEqual(won.save.ancientRift.active,enterRiftRoute(started.save,'battle',token).save.ancientRift.active);
 assert.equal(won.save.ancientRift.active.status,'perk');
 assert.equal(won.save.bones,save.bones);
 const reloaded=restore(JSON.parse(JSON.stringify(won.save)),0);
 assert.deepEqual(reloaded.ancientRift,won.save.ancientRift);
 assert.throws(()=>restore({...won.save,ancientRift:{...won.save.ancientRift,active:{...won.save.ancientRift.active,heldBones:-1}}},0),/Invalid Ancient Rift/);
 assert.equal(enterRiftRoute(won.save,'battle',token).ok,false);
 const perk=chooseRiftPerk(won.save,'fury',riftToken(won.save.ancientRift.active));
 assert.ok(perk.ok);
 const settlement=riftToken(perk.save.ancientRift.active),banked=bankRift(perk.save,settlement);
 assert.equal(banked.bones,100);
 assert.equal(banked.save.bones,save.bones+100);
 assert.equal(banked.save.ancientRift.weekly.depth,1);
 assert.equal(bankRift(banked.save,settlement).ok,false);
});

test('event preview matches the persistent perk without adding Bones or resetting Health',()=>{
 const save=newSave(0);save.stage=10001;
 const seed=Array.from({length:100},(_,i)=>i).find(i=>riftRoutes(i,0).includes('event'));
 const entered=beginRift(save,0,seed).save;
 const run=entered.ancientRift.active;
 run.health=[1,1,1];
 const token=riftToken(run);
 const result=enterRiftRoute(entered,'event',token);
 assert.ok(result.ok);
 const reloaded=restore(JSON.parse(JSON.stringify(result.save)),0);
 assert.deepEqual(reloaded.ancientRift.active.perks,[riftEventPerk(seed,1)]);
 assert.deepEqual(reloaded.ancientRift.active.health,[1,1,1]);
 assert.equal(reloaded.ancientRift.active.heldBones,0);
 assert.equal(enterRiftRoute(reloaded,'event',token).ok,false);
});

test('rotating Rift Guardians use their announced mechanics and retain the actual fight report',()=>{
 const save=newSave(0);save.stage=10001;
 for(const dino of save.dinos.filter(dino=>dino.owned)){dino.hp=1e8;}
 const entered=beginRift(save,0,0).save;
 assert.equal(new Set([5,10,15].map(depth=>riftGuardian(0,depth).name)).size,3);
 for(const depth of [5,10,15]){
  const guardian=riftGuardian(0,depth);
  const run={...entered.ancientRift.active,depth:depth-1};
  const prepared={...entered,ancientRift:{...entered.ancientRift,active:run}};
  const result=enterRiftRoute(prepared,'guardian',riftToken(run));
  assert.ok(result.ok,result.reason);
  const report=restore(JSON.parse(JSON.stringify(result.save)),0).ancientRift.active.lastBattle;
  assert.equal(report.enemy,guardian.name);
  assert.ok(report.feed[0].includes(guardian.weakness));
  assert.ok(report.feed.some(line=>line.includes(guardian.mechanic.warning)&&line.includes('warned')));
  assert.ok(report.feed.some(line=>/^Round .* damage/.test(line)));
 }
});
