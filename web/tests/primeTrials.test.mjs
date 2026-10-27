import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters,species} from '../src/game.js';
import {beginPrimeTrial,completePrimeTrial,freshPrimeTrials,normalizePrimeTrials,primeTrialBoard,primeTrialEncounter,selectPrimeMastery,PRIME_MASTERY,PRIME_TRIALS,PRIME_TRIAL_REPEAT_REWARD_LIMIT} from '../src/primeTrials.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {prepareTraining,runTraining} from '../src/trainingGrounds.js';

const now=Date.UTC(2026,9,22,1),week=7*24*60*60*1000;
const fresh=()=>newSave(now);
const clearCampaign=save=>({...save,stage:encounters.length+1});

test('new and legacy saves get isolated Prime Trial progression without losing campaign data',()=>{
 const current=fresh();
 assert.equal(current.primeTrials.clears[PRIME_TRIALS[0].id],0);
 const legacy={...current,version:7,stage:4321,bones:9876};delete legacy.primeTrials;
 const migrated=restore(legacy,now);
 assert.equal(migrated.version,SAVE_FORMAT_VERSION);assert.equal(migrated.stage,4321);assert.equal(migrated.bones,9876);
 assert.deepEqual(migrated.primeTrials,freshPrimeTrials(now));
});

test('format 8 saves keep their campaign and first three Prime clears while new ranks start locked',()=>{
 const old={...clearCampaign(fresh()),version:8,stage:10001,bones:987654,primeTrials:{version:1,clears:{'prime-trial-1':1,'prime-trial-2':1,'prime-trial-3':1},activeMastery:'disruptor',repeatWeek:freshPrimeTrials(now).repeatWeek,repeatClaims:{'prime-trial-1':2}}};
 const migrated=restore(old,now),board=primeTrialBoard(migrated,now);
 assert.equal(migrated.version,SAVE_FORMAT_VERSION);assert.equal(migrated.stage,10001);assert.equal(migrated.bones,987654);
 assert.equal(migrated.primeTrials.clears['prime-trial-3'],1);
 assert.equal(migrated.primeTrials.clears['prime-trial-4'],0);assert.equal(migrated.primeTrials.clears['prime-trial-5'],0);
 assert.equal(migrated.primeTrials.activeMastery,'disruptor');assert.equal(migrated.primeTrials.repeatClaims['prime-trial-1'],2);
 assert.equal(board[3].unlocked,true);assert.equal(board[4].unlocked,false);
});

test('Prime Trials stay locked until the campaign is cleared and ranks unlock in order',()=>{
 const save=fresh();
 assert.ok(primeTrialBoard(save,now).every(trial=>!trial.unlocked));
 assert.match(beginPrimeTrial(save,PRIME_TRIALS[0].id,encounters,now).reason,/stage 10,000/i);
 const endgame=clearCampaign(save),rank1=primeTrialBoard(endgame,now);
 assert.equal(rank1[0].unlocked,true);assert.equal(rank1[1].unlocked,false);
 assert.match(completePrimeTrial(save,PRIME_TRIALS[0].id,now).reason,/locked/i);
});

test('starting a trial spends only its listed stamina and first clear grants its fixed reward once',()=>{
 const before=clearCampaign(fresh()),entry=PRIME_TRIALS[0],started=beginPrimeTrial(before,entry.id,encounters,now);
 assert.equal(started.ok,true);assert.equal(started.save.stamina.value,before.stamina.value-entry.stamina);
 assert.equal(before.stamina.value,100);
 const won=completePrimeTrial(started.save,entry.id,now);
 assert.equal(won.ok,true);assert.equal(won.firstClear,true);assert.deepEqual(won.reward,entry.firstReward);
 assert.equal(won.save.bones,before.bones+entry.firstReward.bones);
 assert.equal(won.save.primeTrials.clears[entry.id],1);
 assert.equal(won.save.stage,before.stage);assert.equal(won.save.wins,before.wins);
 assert.deepEqual(won.save.active,before.active);assert.deepEqual(won.save.weekly,before.weekly);
});

test('each rank pays at most three repeat rewards per week; rollback preserves that week',()=>{
 const id=PRIME_TRIALS[0].id;
 let save=completePrimeTrial(clearCampaign(fresh()),id,now).save;
 for(let count=0;count<PRIME_TRIAL_REPEAT_REWARD_LIMIT;count++){
  const result=completePrimeTrial(save,id,now);assert.equal(result.repeatRewardEligible,true);save=result.save;
 }
 const capped=completePrimeTrial(save,id,now);
 assert.equal(capped.ok,true);assert.equal(capped.repeatRewardEligible,false);assert.deepEqual(capped.reward,{bones:0,essence:0,shards:0});
 const replay=beginPrimeTrial(save,id,encounters,now);assert.equal(replay.ok,true);
 const noRewardClear=completePrimeTrial(replay.save,id,now);assert.equal(noRewardClear.repeatRewardEligible,false);assert.deepEqual(noRewardClear.reward,{bones:0,essence:0,shards:0});
 const rolledBack=normalizePrimeTrials(save.primeTrials,now-2*week);
 assert.equal(rolledBack.repeatWeek,save.primeTrials.repeatWeek);
 assert.equal(rolledBack.repeatClaims[id],PRIME_TRIAL_REPEAT_REWARD_LIMIT);
 const nextWeek=normalizePrimeTrials(save.primeTrials,now+week);
 assert.equal(nextWeek.repeatClaims[id],0);
});

test('trial clears unlock one selectable mastery and invalid save entries are discarded',()=>{
 const first=completePrimeTrial(clearCampaign(fresh()),PRIME_TRIALS[0].id,now).save;
 assert.equal(selectPrimeMastery(first,'mender',now).ok,false);
 const selected=selectPrimeMastery(first,'ward',now);
 assert.equal(selected.ok,true);assert.equal(selected.save.primeTrials.activeMastery,'ward');
 const corrupt=normalizePrimeTrials({clears:{[PRIME_TRIALS[0].id]:-4,[PRIME_TRIALS[1].id]:Infinity},activeMastery:'forged',repeatWeek:NaN,repeatClaims:{[PRIME_TRIALS[0].id]:999}},now);
 assert.equal(corrupt.clears[PRIME_TRIALS[0].id],0);assert.equal(corrupt.clears[PRIME_TRIALS[1].id],0);
 assert.equal(corrupt.activeMastery,null);assert.equal(corrupt.repeatClaims[PRIME_TRIALS[0].id],0);
 assert.equal(PRIME_MASTERY.length,5);
});

test('trial encounters have distinct telegraphs, mutations and isolated combat scaling',()=>{
 const endgame=clearCampaign(fresh()),ordinary=createBattle(encounters[PRIME_TRIALS[0].sourceStage-1],endgame.dinos.filter(d=>d.owned),endgame);
 const trialEncounters=PRIME_TRIALS.map(item=>primeTrialEncounter(item.id,encounters));
 assert.ok(trialEncounters.every(Boolean));
 assert.deepEqual(trialEncounters.map(item=>item.primeTrial.mechanic.pattern),['sunder','faultline','apex','lunge','cleave']);
 assert.deepEqual(trialEncounters.map(item=>item.mutation?.special||null),[null,'venom-flood','twin-jaws','camouflage','frost-howl']);
 assert.equal(trialEncounters[3].creature,'apex-chimera');assert.equal(trialEncounters[4].creature,'frosthowl');
 const trial=createBattle(trialEncounters[0],endgame.dinos.filter(d=>d.owned),endgame);
 assert.equal(ordinary.primeTrialId,null);assert.equal(trial.primeTrialId,PRIME_TRIALS[0].id);
 assert.equal(trial.enemyMax,Math.round((140+encounters[PRIME_TRIALS[0].sourceStage-1].power*3.2)*trial.difficulty.healthMultiplier));
 assert.equal(trial.primeMastery,null);
 const mastered={...endgame,primeTrials:{...endgame.primeTrials,activeMastery:'ward'}};
 const campaignWithMastery=createBattle(encounters[PRIME_TRIALS[0].sourceStage-1],mastered.dinos.filter(d=>d.owned),mastered);
 assert.equal(campaignWithMastery.primeMastery,null);assert.equal(campaignWithMastery.enemyMax,ordinary.enemyMax);
 assert.equal(campaignWithMastery.enemyPower,ordinary.enemyPower);assert.deepEqual(campaignWithMastery.units,ordinary.units);
});

test('Rank 4 Riposte and Rank 5 full-pack guard apply only in Prime Trials',()=>{
 const save=clearCampaign(fresh()),party=save.dinos.filter(d=>d.owned).map(d=>({...d,hp:100000,atk:1})),trial4={...primeTrialEncounter('prime-trial-4',encounters),mutation:null};
 const run=(mastery,encounter=trial4)=>{
  const equipped={...save,primeTrials:{...save.primeTrials,activeMastery:mastery}},initial=createBattle(encounter,party,equipped);
  let combat=initial;
  for(let i=0;i<5;i++)combat=advanceBattle(combat,encounter,()=>.5);
  return {initial,combat};
 };
 const noMastery=run(null),riposte=run('riposte');
 assert.equal(noMastery.combat.telegraph,false);assert.ok(riposte.combat.last.damage>noMastery.combat.last.damage);
 const ordinary={...trial4,primeTrial:null},ordinaryBase=run(null,ordinary),ordinaryRiposte=run('riposte',ordinary);
 assert.equal(ordinaryRiposte.combat.last.damage,ordinaryBase.combat.last.damage);

 const firstTurn=(mastery)=>{
  const encounter={...trial4,mutation:null,primeTrial:{...trial4.primeTrial,mechanic:{...trial4.primeTrial.mechanic,period:5}}};
  let combat=createBattle(encounter,party,{...save,primeTrials:{...save.primeTrials,activeMastery:mastery}});
  return advanceBattle(combat,encounter,()=>.5);
 };
 const exposed=firstTurn(null),guarded=firstTurn('triple-guard');
 assert.ok(guarded.last.reply<exposed.last.reply);
 assert.ok(guarded.last.reply>=Math.floor(exposed.last.reply*.89));
});

test('locked trial training is free, deterministic and leaves the save unchanged',async()=>{
 const save=fresh(),before=JSON.stringify(save),plan=prepareTraining(save,PRIME_TRIALS[0].sourceStage,'current',PRIME_TRIALS[0].id);
 assert.equal(plan.ok,true);assert.equal(plan.locked,true);assert.equal(plan.trialId,PRIME_TRIALS[0].id);
 const result=await runTraining(plan,{yieldControl:()=>Promise.resolve()});
 assert.equal(result.reports[0].trials,20);assert.equal(result.reports[0].example.replay.length>0,true);
 assert.equal(JSON.stringify(save),before);
});

test('trial practice brackets starter, mid-tier and prepared endgame packs',async()=>{
 async function practice(save,trial){
  const plan=prepareTraining(save,trial.sourceStage,'current',trial.id);
  assert.equal(plan.ok,true);
  return {plan,result:await runTraining(plan,{yieldControl:()=>Promise.resolve()})};
 }
 function profile(stage,level,tier,prime,party=['rex','tri','raptor']){
  const save=newSave(now);save.stage=stage;save.active=party;save.inventory={items:[],equipped:{}};
  for(const dino of save.dinos){
   if(!party.includes(dino.id))continue;
   dino.owned=true;
   const base=species.find(item=>item.id===dino.id);
   dino.level=level;dino.atk=base.atk+6*(level-1);dino.hp=base.hp+35*(level-1);dino.prime=prime;
   if(tier>1)for(const [slot,baseId] of Object.entries({fang:`tier-${tier}-fang`,hide:`tier-${tier}-hide`,relic:`tier-${tier}-relic`})){
    const uid=dino.id+'-'+slot;save.inventory.items.push({uid,baseId,level:tier===10?10:5,obtainedAt:now});
    (save.inventory.equipped[dino.id]??={})[slot]=uid;
   }
  }
  return save;
 }
 const trial1=PRIME_TRIALS[0];
 const starter=await practice(profile(1,1,1,false),trial1);
 const mid=await practice(profile(5001,50,5,false),trial1);
 assert.equal(starter.result.locked,true);assert.equal(starter.result.reports[0].wins,0);
 assert.equal(mid.result.locked,true);assert.equal(mid.result.reports[0].wins,0);

 let endgame=profile(10001,100,10,true);
 const first=await practice(endgame,trial1);
 assert.equal(first.result.locked,false);assert.equal(first.result.reports[0].wins,20);
 endgame=completePrimeTrial(endgame,trial1.id,now).save;
 endgame=selectPrimeMastery(endgame,'ward',now).save;
 const trial2=await practice(endgame,PRIME_TRIALS[1]);
 assert.equal(trial2.result.reports[0].wins,20);
 endgame=completePrimeTrial(endgame,PRIME_TRIALS[1].id,now).save;
 const trial3=await practice(endgame,PRIME_TRIALS[2]);
 assert.ok(trial3.result.reports[0].wins>=15,'a fully prepared endgame pack should have a viable Rank 3 strategy');
 endgame=completePrimeTrial(endgame,PRIME_TRIALS[2].id,now).save;
 endgame=selectPrimeMastery(endgame,'disruptor',now).save;
 const trial4=await practice(endgame,PRIME_TRIALS[3]);
 assert.ok(trial4.result.reports[0].wins>=12,'a fully prepared endgame pack should have a viable Rank 4 strategy');
 endgame=completePrimeTrial(endgame,PRIME_TRIALS[3].id,now).save;
 endgame=selectPrimeMastery(endgame,'riposte',now).save;
 const progress=endgame.primeTrials;
 endgame=profile(10001,100,10,true,['giga','spino','anky']);endgame.primeTrials=progress;
 const trial5=await practice(endgame,PRIME_TRIALS[4]);
 assert.ok(trial5.result.reports[0].wins>=10,'a fully prepared endgame pack should have a viable Rank 5 strategy');
});
