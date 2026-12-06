import assert from 'node:assert/strict';
import {encounters} from '../../src/game.js';
import {PRIME_ESSENCE_COST,totalGrowthPercent} from '../../src/growth.js';
import {awakenPrime} from '../../src/growthActions.js';
import {trainPrimeGrowth} from '../../src/primeGrowth.js';
import {autoEquipBest,unequipGear,upgradeGear} from '../../src/equipment.js';
import {PRIME_FRONTIER_HUNTS,primeFrontierEncounter} from '../../src/primeFrontier.js';
import {createBattle,advanceBattle} from '../../src/combatV2.js';

export const ASCENT_PROTOTYPES=Object.freeze([32,64,96,128,192].flatMap(healthFactor=>[50,100,200,400].map(attackFactor=>Object.freeze({healthFactor,attackFactor}))));
const randomFrom=seed=>{let value=seed>>>0;return()=>((value=(Math.imul(value,1664525)+1013904223)>>>0)/4294967296);};
const wallet=save=>({bones:save.bones,essence:save.essence,shards:save.shards,herbs:save.idle.herbs,stones:save.idle.stones});

/** Actual additional purchases on generated earned state, never arbitrary loadout grants. */
export function earnedCalibrationCohorts(session){
 if(session?.report?.stop!=='frontier-cleared'||session.save.primeFrontier!==31)throw Error('Complete the actual earned Frontier path before calibration');
 const cohorts=[];
 for(const id of ['proof-125','trained-150','trained-175','trained-200','equipped-200']){
  let save=structuredClone(session.save);const initial=wallet(save),actions=[];
  const apply=(kind,result,delta={})=>{if(!result?.ok)throw Error(kind+': '+result?.reason);for(const key of Object.keys(initial))assert.equal(wallet(result.save)[key],wallet(save)[key]+(delta[key]||0),kind+' '+key);save=result.save;actions.push({kind,delta});};
  if(id!=='proof-125')for(const member of save.formation){
   if(!save.dinos.find(d=>d.id===member).prime)apply('awaken-earned-hybrid',awakenPrime(save,member),{essence:-PRIME_ESSENCE_COST});
   const target=id==='trained-150'?50:id==='trained-175'?75:100;
   while((save.dinos.find(d=>d.id===member).primeGrowth||0)<target){const current=save.dinos.find(d=>d.id===member).primeGrowth||0,result=trainPrimeGrowth(save,member,target-current>=10?10:1,session.clock);apply('prime-growth',result,{bones:-result.cost});}
  }
  if(id==='equipped-200'){
   for(const[owner,slots]of Object.entries(save.inventory.equipped))if(!save.active.includes(owner))for(const slot of Object.keys(slots))apply('release-inactive-gear',unequipGear(save,owner,slot));
   const equipped=autoEquipBest(save,save.formation);if(equipped.ok)apply('conservative-auto-equip',equipped);
   for(const member of save.formation)for(const uid of Object.values(save.inventory.equipped[member]||{}))while(save.inventory.items.find(i=>i.uid===uid).level<10){const upgraded=upgradeGear(save,uid);if(!upgraded.ok)throw Error('Earned upgrade unavailable: '+upgraded.reason);apply('upgrade-earned-item',upgraded,{bones:-upgraded.cost.bones,stones:-upgraded.cost.stones});}
  }
  const final=wallet(save);for(const key of Object.keys(initial))assert.equal(final[key],initial[key]+actions.reduce((sum,a)=>sum+(a.delta[key]||0),0));
  const members=save.formation.map(member=>{const d=save.dinos.find(d=>d.id===member);return{id:member,totalGrowth:totalGrowthPercent(d),prime:d.prime,gear:Object.values(save.inventory.equipped[member]||{}).map(uid=>{const i=save.inventory.items.find(item=>item.uid===uid);return{baseId:i.baseId,level:i.level};})};});
  cohorts.push({id,save,summary:{id,members,initial,final,actions}});
 }
 return cohorts;
}

/** Prototype copies only: no actual encounters, save state, rewards or clears are changed. */
export function simulateAscentCandidate(save,huntId,{healthFactor,attackFactor},{seeds=10,roundLimit=120}={}){
 if(!Number.isFinite(healthFactor)||healthFactor<=0||healthFactor>10000||!Number.isFinite(attackFactor)||attackFactor<=0||attackFactor>10000)throw Error('Invalid prototype multiplier');
 if(!Number.isInteger(seeds)||seeds<1||seeds>100||!Number.isInteger(roundLimit)||roundLimit<1||roundLimit>120)throw Error('Invalid simulation limits');
 const original=primeFrontierEncounter(huntId,encounters);if(!original)throw Error('Unknown Frontier Hunt');
 const encounter={...original,primeFrontier:{...original.primeFrontier,healthMultiplier:original.primeFrontier.healthMultiplier*healthFactor,attackMultiplier:original.primeFrontier.attackMultiplier*attackFactor}},party=save.formation.map(id=>save.dinos.find(d=>d.id===id)),results=[];
 for(let seed=1;seed<=seeds;seed++){
  let battle=createBattle(encounter,party,save),warnings=0,signatureStrikes=0,warnedSignatures=0,enemyActionRounds=0,warningDueRound=null;
  const random=randomFrom(seed);
  while(!battle.ended&&battle.turn<roundLimit){
   battle=advanceBattle(battle,encounter,random);
   if(battle.last?.mechanicAbility){signatureStrikes++;if(warningDueRound===battle.turn)warnedSignatures++;}
   if(warningDueRound!==null&&battle.turn>=warningDueRound)warningDueRound=null;
   if(battle.telegraph){warnings++;warningDueRound=battle.turn+battle.telegraphLead;}
   if(battle.last?.reply>0)enemyActionRounds++;
  }
  assert.ok(Number.isFinite(battle.heroHP)&&Number.isFinite(battle.enemyHP));
  results.push({seed,victory:battle.ended&&battle.victory===true,timedOut:!battle.ended,rounds:battle.turn,healthPercent:Math.round(battle.heroHP/battle.heroMax*10000)/100,survivors:battle.units.filter(u=>u.hp>0).length,warnings,signatureStrikes,warnedSignatures,enemyActionRounds});
 }
 return {huntId,healthFactor,attackFactor,seeds,wins:results.filter(r=>r.victory).length,timeouts:results.filter(r=>r.timedOut).length,minRounds:Math.min(...results.map(r=>r.rounds)),maxRounds:Math.max(...results.map(r=>r.rounds)),minHealthPercent:Math.min(...results.map(r=>r.healthPercent)),minSurvivors:Math.min(...results.map(r=>r.survivors)),warnings:results.reduce((sum,r)=>sum+r.warnings,0),signatureStrikes:results.reduce((sum,r)=>sum+r.signatureStrikes,0),warnedSignatures:results.reduce((sum,r)=>sum+r.warnedSignatures,0),enemyActionRounds:results.reduce((sum,r)=>sum+r.enemyActionRounds,0),fightsWithWarnings:results.filter(r=>r.warnings>0).length,fightsWithSignatures:results.filter(r=>r.signatureStrikes>0).length,fightsWithWarnedSignatures:results.filter(r=>r.warnedSignatures>0).length,fightsWithEnemyActions:results.filter(r=>r.enemyActionRounds>0).length,results};
}

export function calibrateEarnedAscent(session,{seeds=10,prototypes=ASCENT_PROTOTYPES}={}){
 if(!Array.isArray(prototypes)||!prototypes.length||prototypes.length>256)throw Error('Invalid prototype matrix');
 const cohorts=earnedCalibrationCohorts(session),rows=[];
 for(const cohort of cohorts)for(const hunt of PRIME_FRONTIER_HUNTS)for(const prototype of prototypes)rows.push({cohort:cohort.id,...simulateAscentCandidate(cohort.save,hunt.id,prototype,{seeds})});
 return {kind:'earned-prime-ascent-calibration',campaignSeed:session.report.seed,cohorts:cohorts.map(c=>c.summary),rows,actualContentChanged:false,limitations:['Read-only prototype combat copies, not selected/live difficulty values.','Earned proof125%, trained150/175/200% and conservatively equipped200% are explicit policies, not an optimal-build guarantee.','Upgrades and hybrid awakening are actually paid; no imported/player saves, reward claims or synthetic grants.','Mechanic counters demonstrate engine exposure, not human readability or enjoyment.','Report deliberate losses and turn-limit timeouts as well as wins.']};
}
