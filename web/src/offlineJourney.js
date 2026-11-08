import {encounters,expeditionAscension} from './game.js';
import {settleStamina} from './progression.js';
import {combatPower} from './endgame.js';
import {createBattle,advanceBattle,campaignAutoNext} from './combatV2.js';
import {awardCampaignVictory,firstClearGuardianGear,hasMutantLootCapacity,rollEncounterLoot} from './equipment.js';
import {trainingRandom,trainingStateKey} from './trainingGrounds.js';
import {formationOrder} from './packPresets.js';
import {missionAwayIds} from './missionState.js';

const minute=60000;
const limit=20;
function fingerprint(save){
 const rules=[save.autoAdvance,save.autoMode,!!save.guardianStop,!!save.tierStop,save.staminaStop||0,!!save.storageStop,save.healthStop||0,!!save.journeyEquip,save.journeyGrowthReserve||0];
 const input=trainingStateKey(save)+JSON.stringify(rules);
 let hash=2166136261;
 for(let i=0;i<input.length;i++)hash=Math.imul(hash^input.charCodeAt(i),16777619);
 return hash>>>0;
}
const fail=reason=>({ok:false,reason});
export function armOfflineJourney(save,now){
 const ids=formationOrder(save),away=missionAwayIds(save);
 if(!Number.isSafeInteger(now)||now<0||now>=8e15||save.offlineJourney||!save.autoAdvance||!encounters[save.stage-1]||!ids.length||ids.some(id=>away.has(id)||!save.dinos.some(d=>d.id===id&&d.owned&&!d.retired)))return fail('Enable Auto Advance and choose an available pack at an unfinished frontier.');
 return {ok:true,save:{...save,offlineJourney:{at:now,key:fingerprint(save),stamina:settleStamina(save.stamina,now)}}};
}
export function settleOfflineJourney(save,now){
 const pending=save.offlineJourney;
 if(!pending||pending.key!==fingerprint(save))return fail('The Journey setup changed. Cancel this run and prepare it again.');
 const attempts=Math.min(limit,Math.floor((now-pending.at)/minute));
 if(attempts<1)return fail('Allow one minute before resolving an offline fight.');
 const {offlineJourney,...initial}=save;
 let current=initial,wins=0,reason='Time allowance used.';
 for(let i=0;i<attempts;i++){
  const at=pending.at+(i+1)*minute,encounter=encounters[current.stage-1];
  if(!encounter||!hasMutantLootCapacity(current,encounter)){reason='No eligible next fight or insufficient gear space.';break;}
  const party=formationOrder(current).map(id=>current.dinos.find(d=>d.id===id));
  const power=combatPower(party,current.idle,current.inventory,current.titans)*expeditionAscension(current.stage);
  const random=trainingRandom((pending.key^pending.at^encounter.global)>>>0);
  let fight=createBattle(encounter,party,current);
  while(!fight.ended&&fight.turn<120)fight=advanceBattle(fight,encounter,random);
  if(!fight.victory){reason='The pack did not win its next fight.';break;}
  const drops=[...rollEncounterLoot(encounter,1,random,at),...firstClearGuardianGear(encounter,at)];
  const next=campaignAutoNext(encounter.global,encounters[encounter.global],power,{...current,stamina:pending.stamina},at,drops.length,fight.units);
  current=awardCampaignVictory(current,encounter,fight,drops,at,now);
  wins++;
  if(!next){reason='Auto Journey stopped before the next fight.';break;}
 }
 return {ok:true,save:current,wins,reason};
}
