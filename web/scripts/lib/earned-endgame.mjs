import assert from 'node:assert/strict';
import {runEarnedProgressionSession} from './earned-progression.mjs';
import {encounters,biomes} from '../../src/game.js';
import {createBattle,advanceBattle} from '../../src/combatV2.js';
import {totalGrowthPercent} from '../../src/growth.js';
import {trainGrowth} from '../../src/growthActions.js';
import {fieldPerk} from '../../src/fieldSkills.js';
import {trainPrimeGrowth} from '../../src/primeGrowth.js';
import {PRIME_TRIALS,beginPrimeTrial,completePrimeTrial,selectPrimeMastery} from '../../src/primeTrials.js';
import {PRIME_FRONTIER_HUNTS,primeFrontierBoard,beginPrimeFrontier,completePrimeFrontier} from '../../src/primeFrontier.js';
import {STAMINA_REGEN_MS,settleStamina} from '../../src/progression.js';
import {gearDefinition,equipGear} from '../../src/equipment.js';
import {recoverPastDNA,forgeHybrid} from '../../src/geneticsTransactions.js';
import {togglePackMember} from '../../src/packPresets.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation,researchProject,RESEARCH_BRANCHES} from '../../src/expeditionOperations.js';
import {selectGatheringActivity,activeGathering,gatheringPreview,collectGathering} from '../../src/campSkills.js';

export const EARNED_ENDGAME_POLICIES=['natural','proof-only','maximum'];
const randomFrom=seed=>{let state=seed>>>0;return ()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);};
const balances=save=>({bones:save.bones,essence:save.essence,shards:save.shards,herbs:save.idle.herbs,stones:save.idle.stones});
const ok=result=>{if(!result?.ok)throw Error(result?.reason||'Missing action result');return result;};

/** Continue the actual generated campaign session; never prepare, import or export player saves. */
export function continueEarnedEndgame(session,options={}){return continueEarnedEndgameSession(session,options).report;}

/** Generated state remains in memory for subsequent read-only calibration. */
export function continueEarnedEndgameSession(session,{policy='proof-only',seed=1}={}){
 if(!EARNED_ENDGAME_POLICIES.includes(policy))throw Error('Invalid earned endgame policy');
 if(!Number.isSafeInteger(seed)||seed<0||seed>0xffffffff)throw Error('Invalid seed');
 let save=structuredClone(session.save),clock=session.clock;
 const initial=balances(save),actions=[],battles=[],purchases=[],party=()=>save.formation.map(id=>save.dinos.find(d=>d.id===id));
 const random=randomFrom(seed),ledger={bones:0,essence:0,shards:0,herbs:0,stones:0},acquisition={hybrid:null,surveys:0,researchInsightSpent:0,primeTerritoryNodes:0};
 const apply=(kind,result,delta={})=>{
  ok(result);const before=balances(save),after=balances(result.save);
  for(const key of Object.keys(initial)){assert.equal(after[key],before[key]+(delta[key]||0),kind+' '+key);assert.ok(Number.isSafeInteger(after[key])&&after[key]>=0);ledger[key]+=delta[key]||0;}
  save=result.save;actions.push({kind,at:clock,delta});
 };
 const train=(id,target)=>{
  while((save.dinos.find(d=>d.id===id).primeGrowth||0)<target){
   const before=save.dinos.find(d=>d.id===id).primeGrowth||0,steps=target-before>=10?10:1,result=trainPrimeGrowth(save,id,steps,clock);
   if(!result.ok)return result.reason;
   assert.ok(result.to>before&&result.to<=target);apply('prime-growth',result,{bones:-result.cost});purchases.push({id,from:before,to:result.to,cost:result.cost});
  }return null;
 };
 const fight=(group,entry,begin,complete)=>{
  const stamina=settleStamina(save.stamina,clock),wait=Math.max(0,entry.stamina-stamina.value)*STAMINA_REGEN_MS;
  if(wait){clock+=wait;actions.push({kind:'stamina-wait',ms:wait,at:clock});}
  const started=begin(save,entry.id,encounters,clock);if(!started.ok)return started.reason;
  apply('begin-'+group,started);let battle=createBattle(started.encounter,party(),save);
  while(!battle.ended&&battle.turn<120)battle=advanceBattle(battle,started.encounter,random);
  clock+=battle.turn*940;
  const row={group,id:entry.id,victory:battle.ended&&battle.victory===true,rounds:battle.turn,maxTotalGrowth:Math.max(...party().map(totalGrowthPercent)),remainingHealthPercent:Math.round(battle.heroHP/battle.heroMax*10000)/100};battles.push(row);
  if(!row.victory)return battle.ended?'combat-defeat':'battle-turn-limit';
  const collected=ok(complete(save,entry.id,encounters,clock));apply('collect-'+group,collected,collected.reward);return null;
 };
 const acquireHybrid=()=>{
  const recovered=recoverPastDNA(save,encounters);if(recovered.ok){apply('recover-earned-dna',recovered);actions.at(-1).amount=recovered.amount;}
  const id='hybrid-apex-chimera',forged=forgeHybrid(save,id);if(!forged.ok)return forged.reason;
  const dnaBefore=save.genetics.dna['apex-chimera'];apply('forge-hybrid',forged,{bones:-forged.cost.bones,shards:-forged.cost.shards});assert.equal(save.genetics.dna['apex-chimera'],dnaBefore-forged.cost.dna);
  acquisition.hybrid={id,cost:forged.cost,naturalGrowthCost:0};
  while(save.dinos.find(d=>d.id===id).level<100){const grown=trainGrowth(save,id);if(!grown.ok)return grown.reason;apply('hybrid-growth',grown,{bones:-grown.cost+Math.floor(grown.cost*fieldPerk(save,'beastcraft')/100)});acquisition.hybrid.naturalGrowthCost+=grown.cost;}
  const replaced=save.formation.at(-1);apply('remove-starter',togglePackMember(save,replaced));apply('deploy-hybrid',togglePackMember(save,id));return null;
 };
 const route=prime=>{
  if(prime)for(const[resource,activity]of[['herbs','fern-trail'],['stones','stone-ridge']]){
   if(save.idle[resource]>=1)continue;
   const selected=selectGatheringActivity(save,activity,clock);
   if(selected.ok)apply('gather-route-supplies',selected,selected.preview.reward);
   else if(activeGathering(save).activity.id!==activity)return selected.reason;
   while(save.idle[resource]<1){const preview=gatheringPreview(save,clock);if(!preview.cycles){assert.ok(preview.nextMs>0);clock+=preview.nextMs;}const collected=ok(collectGathering(save,clock));apply('gather-route-supplies',collected,collected.preview.reward);}
  }
  const review=operationReview(save,{typeId:prime?'ancient-trail':'survey',biomeId:biomes[0].id,modifierId:prime?'prime-territory':'none',supply:'none',crew:[...save.formation]},{biomes,encounters});if(!review.ok)return review.reason;
  const cost=review.review.costs;apply('dispatch-route',dispatchOperation(save,review,clock),{herbs:-cost.herbs,stones:-cost.stones});
  while(save.operations.active.status==='active'){
   const op=save.operations.active,started=startOperationNode(save,op.id);apply('start-route-node',started);let battle=createBattle(started.encounter,started.snapshot.party,started.snapshot.save);
   while(!battle.ended&&battle.turn<120)battle=advanceBattle(battle,started.encounter,random);clock+=battle.turn*940;
   if(!battle.ended||!battle.victory)return 'route-combat-defeat';
   apply('resolve-route-node',resolveOperationNode(save,op.id,true,op.cleared,op.token));Object.assign(actions.at(-1),{operationId:op.id,node:op.cleared,primeTerritory:prime});if(prime)acquisition.primeTerritoryNodes++;
  }
  const before=save.researchArchive?.insight||0,real=Date.now;let extracted;
  try{Date.now=()=>clock;extracted=ok(extractOperation(save,save.operations.active.id));}finally{Date.now=real;}
  assert.equal(extracted.save.researchArchive.insight,before+extracted.rewards.insight);apply('extract-route',extracted,{bones:extracted.rewards.bones});actions.at(-1).insight=extracted.rewards.insight;if(!prime)acquisition.surveys++;return null;
 };
 const acquireRoute=()=>{
  const branch=RESEARCH_BRANCHES.find(b=>b.id==='ancient-studies');
  for(let attempts=0;(save.researchArchive?.projects?.['ancient-studies']||0)<2;attempts++){
   if(attempts>=100)return 'research-acquisition-budget';
   const level=save.researchArchive?.projects?.['ancient-studies']||0,research=researchProject(save,'ancient-studies');
   if(research.ok){const cost=branch.costs[level];assert.equal(research.save.researchArchive.insight,save.researchArchive.insight-cost);apply('earned-research',research);acquisition.researchInsightSpent+=cost;}
   else {const reason=route(false);if(reason)return reason;}
  }
  const reason=route(true);if(reason)return reason;assert.equal(save.operations.primeTerritoryAncientTrailClears,1);return null;
 };
 let stop=save.stage<=encounters.length?'campaign-incomplete':null;
 if(!stop)for(const trial of PRIME_TRIALS){
  stop=fight('trial',trial,(s,id,_e,t)=>beginPrimeTrial(s,id,encounters,t),(s,id,_e,t)=>completePrimeTrial(s,id,t));if(stop)break;
  apply('mastery',selectPrimeMastery(save,trial.mastery,clock));
  if(policy==='maximum')for(const id of save.formation){const reason=train(id,Math.min(100,trial.rank*25));if(reason){stop=reason;break;}}
  if(stop)break;
 }
 if(!stop)for(const hunt of PRIME_FRONTIER_HUNTS){
  if(policy!=='natural'&&hunt.proof==='hybrid'){stop=acquireHybrid();if(stop)break;}
  if(policy!=='natural'&&hunt.proof==='route'){stop=acquireRoute();if(stop)break;}
  if(policy==='proof-only'&&hunt.proof==='prime-growth'){stop=train(save.formation.find(id=>save.dinos.find(d=>d.id===id)?.prime),25);if(stop)break;}
  if(policy!=='natural'&&hunt.proof==='set'){
   const equipped=new Set(Object.values(save.inventory.equipped).flatMap(s=>Object.values(s)));
   const sets=new Map();for(const item of save.inventory.items){const def=gearDefinition(item.baseId);if(!def?.setId||equipped.has(item.uid))continue;const slots=sets.get(def.setId)||{};if(!slots[def.slot]||slots[def.slot].level<item.level)slots[def.slot]=item;sets.set(def.setId,slots);}
   const complete=[...sets.entries()].filter(([,slots])=>['fang','hide','relic'].every(slot=>slots[slot])).sort(([a],[b])=>a.localeCompare(b))[0];
   if(complete)for(const slot of ['fang','hide','relic'])apply('equip-earned-set',equipGear(save,save.formation[0],complete[1][slot].uid));
  }
  const entry=primeFrontierBoard(save,encounters,clock).hunts.find(h=>h.id===hunt.id);
  if(!entry.unlocked){stop=entry.reason;break;}
  stop=fight('frontier',hunt,beginPrimeFrontier,completePrimeFrontier);if(stop)break;
 }
 const final=balances(save);for(const key of Object.keys(initial))assert.equal(final[key],initial[key]+ledger[key]);
 const report={kind:'earned-endgame-continuation',policy,seed,campaignCleared:session.report.cleared,stop:stop||'frontier-cleared',initial,final,ledger,acquisition,elapsedMs:clock-session.clock,trialClears:battles.filter(b=>b.group==='trial'&&b.victory).length,frontierClears:battles.filter(b=>b.group==='frontier'&&b.victory).length,purchases,battles,actions,
  limitations:['Generated campaign state only; no resource, creature, clear, gear or DNA grants.','One starter-crew campaign policy, not an estimate of optimal play or human grind time.','Real stamina regeneration waits and paid Prime Growth; selected highest earned Trial mastery.','Natural policy stops at the required125% proof. Other policies recover DNA only from actually cleared guardians, forge/train Veilstalker, earn Research Insight on surveys and extract the real five-node Prime Territory trail.','Canonical operation generation includes generated gear identities; exact route sequence may vary even with a fixed combat seed.','A missing or unaffordable path stops explicitly; no fabricated unlocks or balance-cap increases.']};
 return {report,save,clock};
}

export function runEarnedEndgame({seed=1,...campaignOptions}={}){
 const session=runEarnedProgressionSession({target:10000,maxBattles:25000,...campaignOptions,seed});
 return {kind:'earned-endgame-comparison',seed,campaign:{cleared:session.report.cleared,stop:session.report.stop,balances:session.report.balances,attempts:session.report.attempts,losses:session.report.losses},rows:EARNED_ENDGAME_POLICIES.map(policy=>continueEarnedEndgame(session,{policy,seed})),playerSavesAccessed:false};
}
