import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters} from '../src/game.js';
import {growthBonuses,growthPercent,primeGrowthPercent,totalGrowthPercent} from '../src/growth.js';
import {unlockedPrimeGrowthCap} from '../src/primeTrials.js';
import {quotePrimeGrowth,trainPrimeGrowth} from '../src/primeGrowth.js';
import {createBattle} from '../src/combatV2.js';

const now=1_800_000_000_000;
function readySave(){
 const save=newSave(now);
 return {...save,bones:2_000_000,stage:10001,primeTrials:{...save.primeTrials,clears:{...save.primeTrials.clears,'prime-trial-1':1,'prime-trial-2':1,'prime-trial-3':1,'prime-trial-4':1}},
  dinos:save.dinos.map(d=>d.id==='rex'?{...d,level:100,prime:true,primeGrowth:0}:d)};
}

test('trial clears unlock Prime Growth in ordered 25% tiers, with Rank V left as the final challenge',()=>{
 const save={...newSave(now),stage:10001};
 assert.equal(unlockedPrimeGrowthCap(save,now),0);
 const skipped={...save,primeTrials:{...save.primeTrials,clears:{...save.primeTrials.clears,'prime-trial-2':1}}};
 assert.equal(unlockedPrimeGrowthCap(skipped,now),0);
 let state=save;
 for(let rank=1;rank<=4;rank++){
  state={...state,primeTrials:{...state.primeTrials,clears:{...state.primeTrials.clears,['prime-trial-'+rank]:1}}};
  assert.equal(unlockedPrimeGrowthCap(state,now),rank*25);
 }
 assert.equal(unlockedPrimeGrowthCap({...state,primeTrials:{...state.primeTrials,clears:{...state.primeTrials.clears,'prime-trial-5':1}}},now),100);
 assert.equal(unlockedPrimeGrowthCap({...state,stage:10000},now),0);
});

test('Prime Growth requires a fully grown awakened companion and the relevant Trial clear',()=>{
 const save=readySave(),rex=save.dinos.find(d=>d.id==='rex');
 assert.equal(quotePrimeGrowth({...save,primeTrials:{...save.primeTrials,clears:{}}},rex.id,1,now).reason,'Clear Prime Trial Rank I to unlock Prime Growth.');
 assert.match(quotePrimeGrowth({...save,dinos:save.dinos.map(d=>d.id==='rex'?{...d,level:99}:d)},rex.id,1,now).reason,/100% natural Growth/);
 assert.match(quotePrimeGrowth({...save,dinos:save.dinos.map(d=>d.id==='rex'?{...d,prime:false}:d)},rex.id,1,now).reason,/Awaken Prime/);
});

test('Prime Growth +1 and +10 quotes use exact escalating Bones and never partially charge',()=>{
 const save=readySave(),one=quotePrimeGrowth(save,'rex',1,now),ten=quotePrimeGrowth(save,'rex',10,now);
 assert.equal(one.cost,11000);assert.equal(one.totalTo,101);
 assert.equal(ten.count,10);assert.equal(ten.cost,114950);assert.equal(ten.totalTo,110);
 const poor={...save,bones:ten.cost-1},failed=trainPrimeGrowth(poor,'rex',10,now);
 assert.equal(failed.ok,false);assert.equal(poor.bones,ten.cost-1);assert.equal(poor.dinos.find(d=>d.id==='rex').primeGrowth,0);
 const done=trainPrimeGrowth({...save,bones:ten.cost},'rex',10,now);
 assert.equal(done.ok,true);assert.equal(done.save.bones,0);assert.equal(primeGrowthPercent(done.save.dinos.find(d=>d.id==='rex')),10);
});

test('each reached Prime tier adds 5% Attack and Health and total growth stops at 200%',()=>{
 const save=readySave();let dino=save.dinos.find(d=>d.id==='rex');
 const base=growthBonuses(dino);
 dino={...dino,primeGrowth:24};
 assert.deepEqual(growthBonuses(dino),base);
 dino={...dino,primeGrowth:25};
 assert.ok(Math.abs(growthBonuses(dino).attack-base.attack-.05)<1e-9);
 assert.ok(Math.abs(growthBonuses(dino).hp-base.hp-.05)<1e-9);
 dino={...dino,primeGrowth:100};
 assert.equal(totalGrowthPercent(dino),200);assert.equal(primeGrowthPercent(dino),100);
 assert.equal(growthPercent(dino),100);
});

test('Prime Growth increases Prime Trial combat power while leaving natural growth capped at 100%',()=>{
 const save=readySave(),party=save.dinos.filter(d=>save.active.includes(d.id));
 const encounter=encounters[9199];
 const baseline=createBattle(encounter,party,save).units[0];
 const advanced={...save,dinos:save.dinos.map(d=>d.id==='rex'?{...d,primeGrowth:25}:d)};
 const grown=createBattle(encounter,advanced.dinos.filter(d=>advanced.active.includes(d.id)),advanced).units[0];
 assert.ok(grown.attack>baseline.attack);assert.ok(grown.max>baseline.max);
 assert.equal(growthPercent(advanced.dinos.find(d=>d.id==='rex')),100);
});

test('format 11 migration adds no Prime Growth and preserves the source save',()=>{
 const current=readySave();current.version=11;
 current.primeTrials={...current.primeTrials,clears:{}};
 for(const dino of current.dinos)delete dino.primeGrowth;
 const before=structuredClone(current),loaded=restore(current,now);
 assert.deepEqual(current,before);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.equal(loaded.dinos.find(d=>d.id==='rex').primeGrowth,0);
});

test('restore clamps Prime Growth to cleared Trial tiers and resets it when Prime prerequisites are missing',()=>{
 const save=readySave(),rex=save.dinos.find(d=>d.id==='rex');
 rex.primeGrowth=150;
 const restored=restore(save,now);
 assert.equal(restored.dinos.find(d=>d.id==='rex').primeGrowth,100);
 const oneTrial={...save,primeTrials:{...save.primeTrials,clears:{...save.primeTrials.clears,'prime-trial-2':0,'prime-trial-3':0,'prime-trial-4':0}}};
 assert.equal(restore(oneTrial,now).dinos.find(d=>d.id==='rex').primeGrowth,25);
 const dormant={...oneTrial,dinos:oneTrial.dinos.map(d=>d.id==='rex'?{...d,level:74}:d)};
 assert.equal(restore(dormant,now).dinos.find(d=>d.id==='rex').primeGrowth,0);
});
