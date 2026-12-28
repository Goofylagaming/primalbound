import {creditBattles} from './worldTally.js';
import {biomes} from './game.js';
import {SWEEP_COUNTS} from './progressionState.js';
import {repeatStage,creditDaily} from './progressionActions.js';
import {awardGear,rollEncounterLoot} from './equipment.js';
import {recordMastery} from './legacySystems.js';
import {creditWeekly} from './weeklyContractActions.js';

export const MAX_SWEEP_BATCHES=5;

export function prepareSweepQueue(encounter,counts,now){
 if(!Array.isArray(counts)||counts.length<1||counts.length>MAX_SWEEP_BATCHES||!counts.every(count=>SWEEP_COUNTS.includes(count)))return null;
 let offset=0;
 return counts.map(count=>{
  const drops=rollEncounterLoot(encounter,count,Math.random,now+offset);
  offset+=count;
  return {count,drops};
 });
}

export function settleSweepQueue(save,encounter,batches,now){
 if(!batches)return {ok:false,reason:'Choose up to five sweep batches.'};
 let current=save,runs=0,bones=0,gear=0;
 for(const {count,drops} of batches){
  const batch=repeatStage(current,encounter,count,now);
  if(!batch.ok)return batch;
  current=creditWeekly({...recordMastery(awardGear(batch.save,drops),biomes[encounter.biome].id,count),
   daily:creditDaily(current.daily,{wins:count,sweeps:count},now)},
   {type:'battle',count,biome:encounter.biome,mutant:!!encounter.mutation},now);
  current=creditBattles(current,encounter,count);
  runs+=count;
  bones+=batch.reward.bones;
  gear+=drops.length;
 }
 return {ok:true,save:current,runs,bones,gear};
}
