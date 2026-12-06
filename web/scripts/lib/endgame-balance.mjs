import {newSave,encounters,species} from '../../src/game.js';
import {totalGrowthPercent} from '../../src/growth.js';
import {trainGrowthBulk,awakenPrime} from '../../src/growthActions.js';
import {trainPrimeGrowth} from '../../src/primeGrowth.js';
import {EQUIPMENT,upgradeGear} from '../../src/equipment.js';
import {assignTalent} from '../../src/legacySystems.js';
import {startCrafting,collectCrafting} from '../../src/crafting.js';
import {SET_EQUIPMENT} from '../../src/equipmentSets.js';
import {HYBRID_SPECIES} from '../../src/genetics.js';
import {createBattle,advanceBattle} from '../../src/combatV2.js';
import {DUNGEONS} from '../../src/dungeonCatalog.js';
import {reviewDungeonRun,beginDungeonRun,startDungeonFloor,createDungeonBattle,resolveDungeonFloor,collectDungeonRun} from '../../src/dungeonRuns.js';
import {ANCIENT_HUNTS,reviewAncientHunt,beginAncientHunt,startAncientBattle,resolveAncientBattle,collectAncientHunt} from '../../src/ancientHunts.js';
import {PRIME_TRIALS,beginPrimeTrial} from '../../src/primeTrials.js';
import {PRIME_FRONTIER_HUNTS,beginPrimeFrontier} from '../../src/primeFrontier.js';

export const BALANCE_CLOCK=Date.UTC(2026,9,27,4);
export const seededRandom=seed=>{let value=seed>>>0;return ()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};};
const requireOk=result=>{if(!result?.ok)throw Error(result?.reason||'Invalid balance preparation');return result;};

/** Synthetic preparation only: these fixtures are never exported as player saves. */
export function preparedBalanceSave({stage,ids=['tri','spino','rex'],level=100,primes=ids,gearLevel=5,primeGrowth=0,priorTrials=0}={}){
 let save=newSave(BALANCE_CLOCK);
 save.stage=stage;save.bones=100000000;save.essence=100000;
 save.active=[...ids];save.formation=[...ids];
 save.dinos=save.dinos.map(d=>({...d,owned:d.owned||ids.includes(d.id)}));
 for(let n=1;n<level;){const result=requireOk(trainGrowthBulk(save,ids,level-n>=10?10:1));save=result.save;n=save.dinos.find(d=>d.id===ids[0]).level;}
 for(const id of primes)save=requireOk(awakenPrime(save,id)).save;
 for(let n=0;n<priorTrials;n++)save.primeTrials.clears[PRIME_TRIALS[n].id]=1;
 if(priorTrials)save.primeTrials.activeMastery=PRIME_TRIALS[priorTrials-1].mastery;
 if(primeGrowth){while(save.dinos.find(d=>d.id==='rex').primeGrowth<primeGrowth)save=requireOk(trainPrimeGrowth(save,'rex',10,BALANCE_CLOCK)).save;}
 if(gearLevel){for(const id of ids){save.inventory.equipped[id]={};for(const slot of ['fang','hide','relic']){
  const gear=EQUIPMENT.filter(item=>!item.setId&&!item.ancientId&&item.slot===slot&&item.unlock<=stage-1).sort((a,b)=>(b.attack+b.hp*.1)-(a.attack+a.hp*.1))[0];
  if(!gear)throw Error('No already-unlocked '+slot+' for stage '+stage);
  const uid='balance-'+id+'-'+slot;save.inventory.items.push({uid,baseId:gear.id,level:gearLevel,obtainedAt:BALANCE_CLOCK});save.inventory.equipped[id][slot]=uid;
 }}}
 return save;
}

function fight(battle,encounter,random,limit=120){
 while(!battle.ended&&battle.turn<limit)battle=advanceBattle(battle,encounter,random);
 if(!Number.isFinite(battle.heroHP)||!Number.isFinite(battle.enemyHP))throw Error('Non-finite battle result');
 return battle;
}
const summary=(battle,rounds=battle.turn)=>({victory:battle.ended&&battle.victory===true,rounds,healthRemaining:Math.round(10000*battle.heroHP/battle.heroMax)/100});
const party=save=>save.formation.map(id=>save.dinos.find(d=>d.id===id));

export function campaignPreparation(original){
 let save={...original,idle:{...original.idle,herbs:10000,stones:10000}},clock=BALANCE_CLOCK;
 for(const id of save.active)for(const branch of [id==='tri'?'fortitude':'ferocity','instinct'])for(let rank=0;rank<5;rank++)save=requireOk(assignTalent(save,id,branch)).save;
 const equipped=new Set(Object.values(save.inventory.equipped).flatMap(slots=>Object.values(slots)));
 for(const uid of equipped)while(save.inventory.items.find(item=>item.uid===uid).level<10)save=requireOk(upgradeGear(save,uid)).save;
 for(const recipe of ['razor-claws','scale-guard'])for(let count=0;count<10;count++){
  const started=requireOk(startCrafting(save,recipe,1,clock));clock=started.job.readyAt;save=requireOk(collectCrafting(started.save,started.job.id,clock)).save;
 }
 return save;
}

export function balanceScenarios({preparedCampaign=true}={}){
 const scenarios=[];
 const add=(group,id,name,make,run,preparation)=>scenarios.push({group,id,name,make,run,preparation});
 const stages=[...new Set(Array.from({length:10},(_,i)=>[(i+1)*1000,...(i<9?[(i+1)*1000+1]:[])]).flat())].sort((a,b)=>a-b);
 for(const stage of stages)add('campaign','stage-'+stage,'Campaign stage '+stage,
  ()=>{const save=preparedBalanceSave({stage});return preparedCampaign?campaignPreparation(save):save;},
  (save,seed)=>summary(fight(createBattle(encounters[stage-1],party(save),save),encounters[stage-1],seededRandom(seed))),
  preparedCampaign?'100% natural Growth; three Primes; ordinary pre-clear gear level 10; earned talents invested; ten collected Razor Claws and Scale Guard orders each; no Prime Growth, mutations or Titan boosts.':'100% natural Growth; three Primes; ordinary pre-clear gear level 5; unspent talents and no workshop upgrades.');
 for(const dungeon of DUNGEONS){const level=Math.min(100,Math.max(10,Math.ceil(dungeon.minStage/5))),ids=dungeon.minStage>=120?['tri','spino','rex']:['tri','rex','raptor'];
  add('dungeon',dungeon.id,dungeon.name,
   ()=>preparedBalanceSave({stage:dungeon.minStage,ids,level,primes:level===100?ids:[],gearLevel:dungeon.tier>=2?5:3}),
   (save,seed)=>{
    const random=seededRandom(seed);let current=requireOk(beginDungeonRun(save,requireOk(reviewDungeonRun(save,dungeon.id,BALANCE_CLOCK,seededRandom(seed+10000))),BALANCE_CLOCK)).save,battle,rounds=0;
    for(let floor=0;floor<5;floor++){const run=current.dungeons.active,started=requireOk(startDungeonFloor(current,run.id));battle=fight(createDungeonBattle(run),run.encounters[floor],random);rounds+=battle.turn;if(!battle.victory)return summary(battle,rounds);current=requireOk(resolveDungeonFloor(started.save,run.id,floor,battle)).save;}
    const collected=requireOk(collectDungeonRun(current,current.dungeons.active.id,BALANCE_CLOCK));if(collected.save.dungeons.clears[dungeon.id]!==1)throw Error('Dungeon clear was not collected');return summary(battle,rounds);
   },'At unlock; ordinary already-cleared gear levels 3/5; natural Growth ≤100%; no Prime Growth or Ancient relics; carry Health through five floors and collect.');
 }
 for(const hunt of ANCIENT_HUNTS)add('ancient',hunt.id,hunt.name,()=>{
  const save=preparedBalanceSave({stage:hunt.minStage,gearLevel:10});save.ancientHunts.records[hunt.id]={surveyed:true,trails:1,analyzed:true,attempts:0,clears:0};
  save.researchArchive={insight:100,projects:{'ancient-studies':3},fossils:Object.fromEntries(species.slice(0,15).map(d=>[d.id,{skull:1,vertebra:1,limb:1,'rare-specimen':1}]))};return save;
 },(save,seed)=>{const entered=requireOk(beginAncientHunt(save,requireOk(reviewAncientHunt(save,hunt.id,BALANCE_CLOCK)),BALANCE_CLOCK)),started=requireOk(startAncientBattle(entered.save,entered.run.id)),battle=fight(started.battle,entered.run.encounter,seededRandom(seed));if(battle.victory){const resolved=requireOk(resolveAncientBattle(started.save,entered.run.id,battle));requireOk(collectAncientHunt(resolved.save,entered.run.id,BALANCE_CLOCK));}return summary(battle);},
 'At unlock; 100% natural Growth; three awakened Primes; ordinary pre-clear gear level 10; Support in centre; no Prime Growth, Ancient relics or talent points.');
 for(const trial of PRIME_TRIALS)add('trial',trial.id,trial.name,
  ()=>preparedBalanceSave({stage:10001,ids:['rex','tri','raptor'],primes:['rex'],gearLevel:0,priorTrials:trial.rank-1,primeGrowth:(trial.rank-1)*25}),
  (save,seed)=>{const begun=requireOk(beginPrimeTrial(save,trial.id,encounters,BALANCE_CLOCK));return summary(fight(createBattle(begun.encounter,party(save),begun.save),begun.encounter,seededRandom(seed),60));},
  'Original three recruits at 100% natural Growth; one awakened Prime; only earlier-trial Growth/mastery unlocks; starter equipment.');
 for(const hunt of PRIME_FRONTIER_HUNTS)add('frontier',hunt.id,hunt.name,()=>{
  const ids=hunt.rank===4?['rex','tri',HYBRID_SPECIES[1].id]:['rex','tri','raptor'];
  const save=preparedBalanceSave({stage:10001,ids,primes:['rex'],gearLevel:0,priorTrials:5,primeGrowth:100});save.primeFrontier=(1<<(hunt.rank-1))-1;
  if(hunt.rank===3){save.inventory.equipped.rex={};for(const item of SET_EQUIPMENT.filter(item=>item.expeditionTier===2&&item.setId==='ironhide')){const uid='balance-set-'+item.slot;save.inventory.items.push({uid,baseId:item.id,level:1,obtainedAt:BALANCE_CLOCK});save.inventory.equipped.rex[item.slot]=uid;}}
  if(hunt.rank===5)save.operations.primeTerritoryAncientTrailClears=1;return save;
 },(save,seed)=>{const begun=requireOk(beginPrimeFrontier(save,hunt.id,encounters,BALANCE_CLOCK));return summary(fight(createBattle(begun.encounter,party(save),begun.save),begun.encounter,seededRandom(seed),60));},
 'One Prime at 200% total Growth; starter equipment; only the required earlier-tier set/hybrid/route proof; no talents or paid boosts.');
 return scenarios;
}

export function runBalanceReport({seeds=20}={}){
 if(!Number.isInteger(seeds)||seeds<1||seeds>100)throw Error('Seed count must be an integer from 1 to 100.');
 const rows=balanceScenarios().map(scenario=>{
  const save=scenario.make(),maxTotalGrowth=Math.max(...party(save).map(totalGrowthPercent));
  if(maxTotalGrowth>200)throw Error(scenario.name+' exceeds the existing Growth cap');
  const results=Array.from({length:seeds},(_,index)=>scenario.run(save,index+1)),wins=results.filter(row=>row.victory).length;
  return {group:scenario.group,id:scenario.id,name:scenario.name,seeds,wins,passed:wins>=Math.ceil(seeds*.9),rounds:{min:Math.min(...results.map(r=>r.rounds)),max:Math.max(...results.map(r=>r.rounds))},lowestFinalHealthPercent:Math.min(...results.map(r=>r.healthRemaining)),maxTotalGrowth,preparation:scenario.preparation};
 });
 const campaignComparison=balanceScenarios({preparedCampaign:false}).filter(s=>s.group==='campaign').map(scenario=>{const save=scenario.make();return {id:scenario.id,seeds,wins:Array.from({length:seeds},(_,index)=>scenario.run(save,index+1)).filter(row=>row.victory).length,preparation:scenario.preparation};});
 return {kind:'synthetic-combat-balance-report',fixtureClock:new Date(BALANCE_CLOCK).toISOString(),seeds,scenarioCount:rows.length,passed:rows.every(row=>row.passed),limitations:['Combat feasibility with explicitly prepared loadouts, not a measurement of grind time or every possible team.','Does not read, write, import or export any player save.','Dungeon round counts span all five floors; the other counts describe one fight.','Campaign comparison deliberately leaves talents unspent, workshop upgrades at zero and ordinary gear at +5; its losses are retained, not hidden.'],summary:[...new Set(rows.map(row=>row.group))].map(group=>{const selected=rows.filter(row=>row.group===group);return {group,scenarios:selected.length,wins:selected.reduce((n,row)=>n+row.wins,0),runs:selected.length*seeds,passed:selected.every(row=>row.passed)};}),campaignComparison,rows};
}
