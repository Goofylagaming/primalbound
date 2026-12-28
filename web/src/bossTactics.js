import {bossMechanicFor} from './encounterMilestones.js';
import {enemyAffinity,statusAffinityMultiplier} from './enemyAffinities.js';
import {bossPhaseAtHealth,bossPhasePlan} from './bossPhase.js';
const advice={
 lunge:'Put a Tank or Guardian in the Frontline. It is more likely to take the hit, but not certain to.',
 cleave:'Give more than just your Frontline enough Health to survive a hit.',
 sunder:'Do not count on pack-wide defence alone. More Health helps too.',
 faultline:'Give every dinosaur enough Health to survive, and bring healing.',
 apex:'Bring plenty of Health and healing. The end of the fight is the hardest part.'
};
// Display text only. Saved fights compare the original mechanic record exactly, so its description must never change.
const plain={
 lunge:'A hard hit on one dinosaur.',
 cleave:'A hit on up to two of your dinosaurs at once.',
 sunder:'A hard hit that ignores half of your pack-wide defence and guard.',
 faultline:'A hit on your whole pack. The broken ground keeps hurting for two rounds.',
 apex:'A hit on your whole pack that ignores part of its defence.'
};
export function plainMechanic(mechanic){return plain[mechanic?.pattern]||mechanic?.description||'';}
/** Read-only information: no battle advance, random rolls, rewards, or save writes. */
export function bossTacticsView(encounter,combat=null){
 if(!encounter?.boss)return null;
 const mechanic=combat?.mechanic||encounter.primeTrial?.mechanic||encounter.primeFrontier?.mechanic||encounter.primeAscent?.mechanic||bossMechanicFor(encounter);
 if(!mechanic)return null;
 const period=Math.max(2,Number(mechanic.period)||4),turn=Number.isSafeInteger(combat?.turn)&&combat.turn>=0?combat.turn:0;
 const affinity=enemyAffinity(encounter),validHealth=Number.isFinite(combat?.enemyHP)&&Number.isFinite(combat?.enemyMax)&&combat.enemyMax>0;
 const phase=validHealth?bossPhaseAtHealth(true,mechanic.pattern,combat.enemyHP,combat.enemyMax,combat.bossPhase||'NORMAL'):'NORMAL';
 return {
  name:mechanic.name,description:plainMechanic(mechanic),period,phase,
  phases:bossPhasePlan(mechanic.pattern),
  roundsUntilSignature:combat?.ended?null:period-turn%period,
  counterplay:advice[mechanic.pattern]||'Try a free practice fight in Training Grounds first.',
  affinities:affinity?['Bleed','Poison'].map(status=>({status,multiplier:statusAffinityMultiplier(affinity,status)})).filter(x=>x.multiplier!==1):[],
  live:Boolean(combat),ended:Boolean(combat?.ended)
 };
}
