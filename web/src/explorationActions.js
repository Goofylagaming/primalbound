import {operationReview,dispatchOperation} from './expeditionOperations.js';
import {biomes,encounters} from './game.js';
import {readExploration} from './explorationState.js';
import {discoveryAt,RELIC_HUNTS,SEASON_REWARDS,SEASON_DURATION,validateCalendar} from './explorationCatalog.js';
import {sealDiscovery,same} from './discoveryReceipts.js';
import {gameApiPath} from './gameLocation.js';
import {reviewSeasonChallenge,applySeasonChallenge} from './seasonChallengeActions.js';
import {seasonTitleRecord} from './seasonTitleState.js';
const fail=reason=>({ok:false,reason});
export async function loadExplorationCalendar({fetcher=globalThis.fetch,pathname=globalThis.location?.pathname||'/'}={}){
 const response=await fetcher(gameApiPath(pathname,'/api/exploration/calendar'),{cache:'no-store',credentials:'same-origin',signal:AbortSignal.timeout(10000)});
 if(!response.ok)throw Error('Discovery calendar is unavailable. Existing cargo is safe.');
 const calendar=await response.json();if(!validateCalendar(calendar))throw Error('Invalid server calendar. Nothing changed.');return calendar;
}
export function reviewExploration(save,choice,calendar){
 try{
  const ledger=readExploration(save.operations?.exploration);
  if(!choice||!['dispatch','enroll','relic','season','challenge'].includes(choice.kind))return fail('Choose a valid exploration action.');
  if(save.operations?.active)return fail('Finish and extract your current operation first.');
  const kind=choice.kind;
  if(kind==='challenge'){
   const challenge=reviewSeasonChallenge(save,{cadence:choice.cadence,period:choice.period,...(Object.hasOwn(choice,'observedAt')?{observedAt:choice.observedAt}:{})});
   if(!challenge.ok)return challenge;
   return {ok:true,review:{choice:{kind,...challenge.review.choice},ledger,details:{title:challenge.review.name,reward:{...challenge.review.reward},challenge}}};
  }
  if(kind==='dispatch'||kind==='enroll'){
   if(!validateCalendar(calendar)||calendar.slot<ledger.seen)return fail('Refresh the server calendar before continuing.');
  }
  let details,canonical;
  if(kind==='dispatch'){
   const event=discoveryAt(calendar.slot,choice.region),hunt=choice.hunt??-1;
   if(!event||choice.slot!==calendar.slot||ledger.last[choice.region]>=calendar.slot)return fail('This discovery expired or was already completed. Refresh the board.');
   if(!Number.isInteger(hunt)||hunt< -1||hunt>2||hunt!==-1&&(ledger.steps[hunt]>=3||RELIC_HUNTS[hunt].steps[ledger.steps[hunt]]!==event.kind))return fail('This event does not match the next relic clue.');
   const operation=operationReview(save,{typeId:event.typeId,modifierId:event.modifierId,biomeId:event.biomeId,crew:choice.crew,supply:choice.supply},{biomes,encounters,now:calendar.now});
   if(!operation.ok)return operation;
   const s=ledger.season,seasonStart=s&&calendar.season?.startsAt===s.start&&calendar.now>=s.enrolled&&calendar.now<s.start+SEASON_DURATION?s.start:null;
   canonical={kind,slot:event.slot,region:event.region,hunt,crew:[...operation.review.crew],supply:operation.review.supply};
   details={event,operation,terms:{version:1,slot:event.slot,region:event.region,hunt,step:hunt<0?0:ledger.steps[hunt],seasonStart}};
  }else if(kind==='enroll'){
   const s=calendar.season;
   if(ledger.season)return fail('This save is already enrolled in Season Zero.');
   if(!s||calendar.now<s.startsAt||calendar.now>=s.endsAt)return fail('Season Zero is not currently open for enrollment.');
   if(calendar.version===2&&!calendar.control.enrollmentOpen)return fail(calendar.control.enrollmentPaused?'New Season Zero enrollment is paused. Existing progress and earned rewards are retained.':'Refresh the server calendar before joining Season Zero.');
   canonical={kind};details={season:s,...(calendar.version===2?{controlRevision:calendar.control.revision}:{})};
  }else{
   const i=choice.index,rows=kind==='relic'?RELIC_HUNTS:SEASON_REWARDS;
   if(!Number.isInteger(i)||i<0||i>=rows.length)return fail('Choose a valid reward.');
   const mask=kind==='relic'?ledger.relics:ledger.season?.claims||0;
   if(mask&(1<<i))return fail('This reward was already claimed.');
   if(kind==='relic'?ledger.steps[i]!==3:!ledger.season||ledger.season.points<rows[i].target)return fail('Complete the required discoveries first.');
   canonical={kind,index:i};details={reward:{...rows[i].reward},title:rows[i].name||rows[i].title};
  }
  return {ok:true,review:{choice:canonical,ledger,details}};
 }catch(error){return fail(error.message||'Unable to review exploration.');}
}
export function applyExploration(save,planned,calendar){
 if(!planned?.ok||!planned.review)return fail('Review this action first.');
 const latest=reviewExploration(save,planned.review.choice,calendar);
 if(!latest.ok)return latest;
 if(!same(latest.review,planned.review))return fail('Exploration terms changed. Review them again.');
 const {choice,details}=latest.review,ledger=readExploration(save.operations?.exploration);
 if(choice.kind==='challenge')return applySeasonChallenge(save,details.challenge);
 if(choice.kind==='dispatch'){
  const result=dispatchOperation(save,details.operation,calendar.now);if(!result.ok)return result;
  ledger.seen=Math.max(ledger.seen,calendar.slot);
  const active=result.save.operations.active;
  return {ok:true,message:'Discovery dispatched. Clear all three encounters and extract for evidence.',save:{...result.save,operations:{...result.save.operations,exploration:ledger,active:{...active,discovery:sealDiscovery(active,details.terms)}}}};
 }
 if(choice.kind==='enroll'){
  ledger.season={start:details.season.startsAt,enrolled:calendar.now,points:0,claims:0};ledger.seen=Math.max(ledger.seen,calendar.slot);
  return {ok:true,message:'Season Zero joined. No campaign progress was reset.',save:{...save,operations:{...save.operations,exploration:ledger}}};
 }
 const next={...save};for(const [key,amount] of Object.entries(details.reward)){
  if(!Number.isSafeInteger(save[key])||save[key]<0||!Number.isSafeInteger(save[key]+amount))return fail('Make room in your reward balances. Nothing was claimed.');
  next[key]=save[key]+amount;
 }
 if(choice.kind==='relic')ledger.relics|=1<<choice.index;else ledger.season.claims|=1<<choice.index;
 next.operations={...save.operations,exploration:ledger};
 if(choice.kind==='season')next.operations.seasonRewards=seasonTitleRecord(ledger.season,save.operations?.seasonRewards?.equipped??null);
 return {ok:true,message:details.title+' claimed once. Your record is permanent.',save:next};
}
