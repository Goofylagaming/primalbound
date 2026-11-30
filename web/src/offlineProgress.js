/** Welcome-back summary. Previews never pay; collection is a separate call. */
import {gatheringPreview} from './campSkills.js';

export function formatOfflineDuration(ms){
 const minutes=Math.max(0,Math.floor((Number(ms)||0)/60000));
 const hours=Math.floor(minutes/60),mins=minutes%60;
 const hourLabel=hours===1?'1 hour':hours+' hours';
 const minuteLabel=mins===1?'1 minute':mins+' minutes';
 if(hours&&mins)return hourLabel+' '+minuteLabel;
 return hours?hourLabel:minuteLabel;
}
function awayCapMs(save){return 432e5+72e5*Math.min(6,((save?.stage|0)/1000)|0);}
import {settleOfflineJourney} from './offlineJourney.js';
import {missionSummary} from './missionState.js';
import {SANCTUARY_MISSIONS} from './missionCatalog.js';
import {normalizeWorkshop, RECIPES} from './workshopState.js';
import {settleStamina} from './progressionState.js';

const missionsById=new Map(SANCTUARY_MISSIONS.map(mission=>[mission.id,mission]));
const recipesById=new Map(RECIPES.map(recipe=>[recipe.id,recipe]));
 const number=value=>Math.max(0,Math.round(value)||0).toLocaleString('en-AU');
const hourCap=ms=>{const hours=Math.round(ms/3600000);return (hours===1?'1-hour':hours+'-hour');};

function perHour(amount,countedMs){
 if(countedMs<=0||amount<=0)return 0;
 return amount/(countedMs/3600000);
}
function rateLabel(amount,countedMs){
 const rate=perHour(amount,countedMs);
 return amount>0&&countedMs>0?number(amount)+' · '+number(rate)+' per hour':number(amount);
}

export function offlineActivityReport(save,now,options={}){
 if(!Number.isSafeInteger(now)||now<0)throw new TypeError('Invalid away timestamp.');
 const capMs=awayCapMs(save);
 const gathering=options.gathering??gatheringPreview(save,now);
 const stamp=Number.isSafeInteger(save.idle?.last)&&save.idle.last>=0?save.idle.last:now;
 const awayMs=Math.max(0,now-stamp),lostMs=Math.max(0,awayMs-capMs),countedMs=Math.min(capMs,awayMs);
 const visitAwayMs=Number.isSafeInteger(options.previousVisitEndedAt)&&Number.isSafeInteger(options.visitStartedAt)&&options.visitStartedAt>=options.previousVisitEndedAt
  ?options.visitStartedAt-options.previousVisitEndedAt:null;
 const workshop=normalizeWorkshop(save.workshop);
 const readyOrders=workshop.queue.filter(job=>job.readyAt<=now).map(job=>({
  id:job.id,quantity:job.quantity,name:recipesById.get(job.recipeId)?.name||'Workshop order'
 }));
 const eggs=(save.hatchery?.eggs??[]).filter(egg=>egg.readyAt<=now);
 const missions=missionSummary(save,now).ready.map(job=>({
  id:job.id,name:missionsById.get(job.missionId)?.name||'Sanctuary mission'
 }));
 const before=Math.max(0,Math.min(100,Number(save.stamina?.value??100)||0));
 const stamina=settleStamina(save.stamina,now);
 const journey=save.offlineJourney?options.journeyResult??settleOfflineJourney(save,now):null;
 const resources=[
  ['bones','Bones',gathering.reward.bones],
  ['herbs','Herbs',gathering.reward.herbs],
  ['stones','Stone',gathering.reward.stones]
 ].map(([key,label,amount])=>({key,label,amount,perHour:perHour(amount,countedMs),text:label+': '+rateLabel(amount,countedMs)}));
 return {
  capMs,awayMs,countedMs,lostMs,visitAwayMs,
  timeAwayLabel:'Away for '+formatOfflineDuration(visitAwayMs??awayMs),
  gatheringAwayLabel:'Gathering has been uncollected for '+formatOfflineDuration(awayMs),
  lostLabel:lostMs>0?formatOfflineDuration(lostMs)+' past the '+hourCap(capMs)+' cap was not counted':'No time was lost past the cap',
  capLabel:'Current cap: '+formatOfflineDuration(capMs),
  gathering:{...gathering,resources,xpPerHour:perHour(gathering.xp,countedMs)},
  orders:readyOrders,
  eggs:eggs.length,
  missions,
  journey:journey?{
   armed:true,
   ok:journey.ok===true,
   wins:journey.wins||0,
   reason:journey.reason,
   lostMs:journey.lostMs||0,
   stoppedLabel:journey.ok?'Where it stopped: '+journey.reason:journey.reason
  }:{armed:false,ok:false,wins:0,reason:'Offline Journey was not armed, so the campaign did not fight.',lostMs:0,stoppedLabel:'Offline Journey was not armed, so the campaign did not fight.'},
  dailyNote:'Daily and weekly wins were not backdated. Only fights in the current AEST day or week count, and only after you collect.',
  staminaRecovered:Math.max(0,stamina.value-before),
  staminaLabel:'Stamina recovered: '+Math.max(0,stamina.value-before),
  canCollect:gathering.cycles>0||journey?.ok===true
 };
}
