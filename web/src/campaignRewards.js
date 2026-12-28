import {creditBattles} from './worldTally.js';
import {applyTracking} from './fieldSkills.js';
import {trainGrowthBulk} from './growthActions.js';
import {awardGear,autoEquipBest} from './equipment.js';
import {recordCompanionDeed} from './companionChronicle.js';
import {grantMutantDNA} from './genetics.js';
import {creditWeekly} from './weeklyContractActions.js';
import {recordMastery} from './legacySystems.js';
import {todayKey} from './progressionState.js';
import {creditDaily} from './progressionActions.js';
import {biomes,species} from './game.js';
import {recordSpeciesVictory} from './speciesMastery.js';
import {livingEventCalendar} from './livingEvents.js';

export function campaignSpotlightBones(encounter,battle,frontier,now){
 if(encounter.global!==frontier)return 0;
 const event=livingEventCalendar(now)[0];
 return event?.state==='active'&&event.speciesId&&battle.units.some(unit=>unit.speciesId===event.speciesId&&unit.hp>0)
  ?Math.floor(encounter.reward/4):0;
}
/** Apply the finished campaign battle against the current pre-reward frontier. */
export function awardCampaignVictory(save,e,battle,drops,at,settledAt=at){
 const won=awardCampaignVictoryBase(save,e,battle,drops,at,settledAt);
 return won===save?save:creditBattles(applyTracking(save,won,e),e,1,battle.units.length);
}
function awardCampaignVictoryBase(save,e,battle,drops,at,settledAt=at){
 if(battle?.ladder||e?.difficultyChallenge||!battle?.ended||!battle.victory||battle.index!==e.global||e.global>save.stage)return save;
 const first=e.global===save.stage,bonus=first?e.firstClear:{bones:0,essence:0,shards:0};
 const spotlightBones=campaignSpotlightBones(e,battle,save.stage,at);
 const speciesMastery=recordSpeciesVictory(save.speciesMastery,battle.units,species);
 const rewarded=awardGear({...save,...(Object.keys(speciesMastery).length?{speciesMastery}:{}),wins:save.wins+1,stage:Math.max(save.stage,e.global+1),bones:save.bones+e.reward+bonus.bones+spotlightBones,essence:save.essence+e.essence+bonus.essence,shards:(save.shards||0)+e.shards+bonus.shards,daily:creditDaily(save.daily,{wins:todayKey(at)===todayKey(settledAt)?1:0},settledAt)},drops);
 const dna=first?grantMutantDNA(rewarded,e):{ok:false};
 const settled=recordCompanionDeed(creditWeekly(recordMastery(dna.ok?dna.save:rewarded,biomes[e.biome].id,1),{type:'battle',count:1,biome:e.biome,mutant:!!e.mutation,completedAt:at},settledAt),{kind:'campaign',sourceId:e.global+':'+(save.wins+1),target:e.enemy,crew:battle.units.map(u=>u.id),guardian:!!e.boss,bonded:first,at});
 if(!first||!save.autoAdvance)return settled;
 const participants=battle.units.map(unit=>unit.id);
 const reserve=save.journeyGrowthReserve;
 let result=settled;
 if(Number.isSafeInteger(reserve)&&reserve>0){
  const growth=trainGrowthBulk(result,participants);
  if(growth.ok&&growth.save.bones>=reserve)result=growth.save;
 }
 if(!save.journeyEquip)return result;
 const equipped=autoEquipBest(result,participants);
 return equipped.ok?equipped.save:result;
}
