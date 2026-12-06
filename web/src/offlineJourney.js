import {normalizeJourneyLimits} from './journeyAutomationState.js';
import {campaignJourneyDecision} from './journeyAutomation.js';
import {encounters,expeditionAscension} from './game.js';
import {settleStamina} from './progressionState.js';
import {combatPower} from './endgame.js';
import {createBattle,advanceBattle} from './combatV2.js';
import {awardCampaignVictory,firstClearGuardianGear,hasMutantLootCapacity,rollEncounterLoot} from './equipment.js';
import {trainingRandom,trainingStateKey} from './trainingGrounds.js';
import {formationOrder} from './packPresets.js';
import {missionAwayIds} from './missionState.js';
import {collectGathering} from './gatheringActions.js';
import {creditGatheringContracts} from './weeklyContractActions.js';

const minute=60000;
function fingerprint(save){
 const rules=[save.autoAdvance,save.autoMode,!!save.guardianStop,!!save.tierStop,save.staminaStop||0,!!save.storageStop,save.healthStop||0,!!save.journeyEquip,save.journeyGrowthReserve||0];
 const limits=normalizeJourneyLimits(save);
 const input=trainingStateKey(save)+JSON.stringify(rules)+(Object.keys(limits).length?JSON.stringify(limits):'');
 let hash=2166136261;
 for(let i=0;i<input.length;i++)hash=Math.imul(hash^input.charCodeAt(i),16777619);
 return hash>>>0;
}
const fail=reason=>({ok:false,reason});
export function armOfflineJourney(save,now){
 const ids=formationOrder(save),away=missionAwayIds(save);
 if(normalizeJourneyLimits(save).journeyStopStage&&save.stage>save.journeyStopStage)return fail('The target stage is already cleared. Choose a later target or disable the target stop.');
 if(!Number.isSafeInteger(now)||now<0||now>=8e15||save.offlineJourney||!save.autoAdvance||!encounters[save.stage-1]||!ids.length||ids.some(id=>away.has(id)||!save.dinos.some(d=>d.id===id&&d.owned&&!d.retired)))return fail('Enable Auto Advance and choose an available pack at an unfinished frontier.');
 return {ok:true,save:{...save,offlineJourney:{at:now,key:fingerprint(save),stamina:settleStamina(save.stamina,now)}}};
}
export function settleOfflineJourney(save,now){
 const pending=save.offlineJourney;
 if(!Number.isSafeInteger(now)||now<0||now>=8e15||!Number.isSafeInteger(pending?.at)||now<pending.at)return fail('The Offline Journey clock could not be verified. Nothing was settled.');
 if(!pending||pending.key!==fingerprint(save))return fail('The Journey setup changed. Cancel this run and prepare it again.');
 const capMs=432e5+72e5*Math.min(6,(save.stage/1000|0)),awayMs=now-pending.at;
 const attempts=Math.min(Math.floor(capMs/minute),Math.floor(awayMs/minute));
 if(attempts<1)return fail('Allow one minute before resolving an offline fight.');
 const {offlineJourney,...initial}=save;
 let current=initial,wins=0,reason=awayMs>=capMs?'Away cap reached. Time past the cap was not fought.':'Time allowance used.';
 for(let i=0;i<attempts;i++){
  const at=pending.at+(i+1)*minute,encounter=encounters[current.stage-1];
  if(!encounter||!hasMutantLootCapacity(current,encounter)){reason='No eligible next fight or insufficient gear space.';break;}
  const party=formationOrder(current).map(id=>current.dinos.find(d=>d.id===id));
  const power=combatPower(party,current.idle,current.inventory,current.titans,current)*expeditionAscension(current.stage);
  const random=trainingRandom((pending.key^pending.at^encounter.global)>>>0);
  let fight=createBattle(encounter,party,current);
  while(!fight.ended&&fight.turn<120)fight=advanceBattle(fight,encounter,random);
  if(!fight.victory){reason='The pack did not win its next fight.';break;}
  const drops=[...rollEncounterLoot(encounter,1,random,at),...firstClearGuardianGear(encounter,at)];
  const decision=campaignJourneyDecision(encounter.global,encounters[encounter.global],power,{...current,stamina:pending.stamina},at,drops.length,fight.units,i+1);
  current=awardCampaignVictory(current,encounter,fight,drops,at,now);
  wins++;
  if(!decision.next){reason=decision.reason;break;}
 }
 return {ok:true,save:current,wins,reason,attempts,capMs,awayMs,lostMs:Math.max(0,awayMs-capMs)};
}

/** Pays gathering and an armed Offline Journey together. Preview never calls this. */
export function collectAwayProgress(save,now=Date.now()){
 const gathered=creditGatheringContracts(save,collectGathering(save,now),now);
 const current=gathered.ok?gathered.save:save;
 const journey=current.offlineJourney?settleOfflineJourney(current,now):null;
 if(!gathered.ok&&!(journey&&journey.ok))return journey&&!journey.ok?journey:gathered;
 const parts=[];
 if(gathered.ok)parts.push('Collected '+gathered.preview.cycles+' cycles · +'+gathered.preview.xp+' skill XP');
 if(journey&&journey.ok)parts.push(journey.wins+' offline victories. '+journey.reason);
 if(journey&&!journey.ok)parts.push(journey.reason);
 return {ok:true,save:journey&&journey.ok?journey.save:current,message:parts.join(' · ')||'Collected.',
  gathering:gathered.ok?gathered.preview:null,
  journey:journey&&journey.ok?{wins:journey.wins,reason:journey.reason}:null};
}

/** Revalidate current battle state at the synchronous save commit boundary. */
export function requestOfflineJourney({action,readContext,commit,showMessage,now=Date.now()}){
 const result=commit(save=>{
  const context=readContext();
  if(context.battleActive||context.battlePreparing)return fail('Close the battle before managing Offline Journey.');
  if(action==='cancel'){const {offlineJourney,...rest}=save;return {ok:true,save:rest};}
  if(action==='arm')return armOfflineJourney(save,now);
  if(action==='settle')return settleOfflineJourney(save,now);
  if(action==='collect')return collectAwayProgress(save,now);
  return fail('Choose a valid Offline Journey action.');
 });
 showMessage(!result.ok?result.reason:result.message||(action==='arm'?'Offline Journey prepared.':action==='cancel'?'Offline Journey cancelled.':result.wins+' offline victories. '+result.reason));
 return result;
}
