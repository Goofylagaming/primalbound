import {bossMechanicFor} from './encounterMilestones.js';
import {enemyAffinity,statusAffinityMultiplier} from './enemyAffinities.js';
import {bossPhaseAtHealth,bossPhasePlan} from './bossPhase.js';
const advice={
 lunge:'The signature focuses on one companion. A Frontline Tank or Guardian improves interception, but does not guarantee the target.',
 cleave:'The signature hits up to two living companions. Protect more than just your Frontline.',
 sunder:'The signature pierces half of pack-wide defence and ability guard. Health and other mitigation still matter.',
 faultline:'The pulse hits every living companion and leaves two rounds of unstable ground. Prepare pack-wide survival and healing.',
 apex:'Apex Verdict hits the pack and pierces part of its defence. Prepare for both Ascended and Enraged phases.'
};
/** Read-only information: no battle advance, random rolls, rewards, or save writes. */
export function bossTacticsView(encounter,combat=null){
 if(!encounter?.boss)return null;
 const mechanic=combat?.mechanic||encounter.primeTrial?.mechanic||encounter.primeFrontier?.mechanic||encounter.primeAscent?.mechanic||bossMechanicFor(encounter);
 if(!mechanic)return null;
 const period=Math.max(2,Number(mechanic.period)||4),turn=Number.isSafeInteger(combat?.turn)&&combat.turn>=0?combat.turn:0;
 const affinity=enemyAffinity(encounter),validHealth=Number.isFinite(combat?.enemyHP)&&Number.isFinite(combat?.enemyMax)&&combat.enemyMax>0;
 const phase=validHealth?bossPhaseAtHealth(true,mechanic.pattern,combat.enemyHP,combat.enemyMax,combat.bossPhase||'NORMAL'):'NORMAL';
 return {
  name:mechanic.name,description:mechanic.description,period,phase,
  phases:bossPhasePlan(mechanic.pattern),
  roundsUntilSignature:combat?.ended?null:period-turn%period,
  counterplay:advice[mechanic.pattern]||'Read this encounter’s signature description and use Training Grounds before risking an entry.',
  affinities:affinity?['Bleed','Poison'].map(status=>({status,multiplier:statusAffinityMultiplier(affinity,status)})).filter(x=>x.multiplier!==1):[],
  live:Boolean(combat),ended:Boolean(combat?.ended)
 };
}
