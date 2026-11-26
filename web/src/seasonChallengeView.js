import {SEASON_DURATION} from './explorationClock.js';
import {validateCalendar} from './explorationCatalog.js';
import {readExploration} from './explorationState.js';
import {WEEK_MS} from './weeklyContractCore.js';
import {readSeasonChallenges,freshSeasonChallenges,seasonChallengePeriod,seasonChallengeCounts,countSeasonChallengeBits,seasonCatchUpPlan} from './seasonChallengeState.js';
import {SEASON_CHALLENGE_RULES} from './seasonChallengeCatalog.js';

const DAY_MS=24*60*60*1000;
const catchUpOffers=plan=>plan?SEASON_CHALLENGE_RULES.flatMap(rule=>plan[rule.cadence].offers):[];
const catchUpReady=plan=>catchUpOffers(plan).filter(offer=>offer.ready).length;
function catchUpClaimed(rows,plan){
 const seen=new Set(rows.filter(row=>row.claimed).map(row=>row.cadence+':'+row.period));
 return catchUpOffers(plan).filter(offer=>offer.claimed&&!seen.has(offer.cadence+':'+offer.period)).length;
}

/** Presentation is imported by the on-demand discovery board, independently of
 * synchronous startup save validation. Retained rewards need only saved evidence.
 * Current-period cards require the validated server calendar; never Date.now(). */
export function seasonChallengeView(save,calendar){
 const exploration=readExploration(save?.operations?.exploration);
 const state=readSeasonChallenges(save?.operations?.seasonChallenges,exploration)||freshSeasonChallenges(exploration);
 const season=exploration.season,configured=calendar?.season;
 let clockReady=validateCalendar(calendar)&&calendar.slot>=exploration.seen;
 if(clockReady&&season&&calendar.now<season.enrolled)clockReady=false;
 const calendarMismatch=!!(clockReady&&season&&configured&&season.start!==configured.startsAt);
 const status=!clockReady||calendarMismatch?'unavailable':!configured?'unscheduled':calendar.now<configured.startsAt?'scheduled':
  calendar.now>=configured.endsAt?'closed':!season||season.start!==configured.startsAt?'not-enrolled':'active';
 const active=status==='active',counts=seasonChallengeCounts(state),current={daily:null,weekly:null},rows=[];
 const clockNow=clockReady&&!calendarMismatch&&Number.isSafeInteger(calendar?.now)?calendar.now:null;
 const catchUp=state?seasonCatchUpPlan(state,{mode:clockNow===null?'evidence':'clock',now:clockNow}):null;
 if(catchUp)for(const rule of SEASON_CHALLENGE_RULES)for(const offer of catchUp[rule.cadence].offers){
  offer.name=rule.name;offer.target=rule.target;offer.reward={...rule.reward};
 }
 for(const rule of SEASON_CHALLENGE_RULES){
  const cadence=rule.cadence,periods=new Set(counts[cadence].keys()),currentPeriod=active?seasonChallengePeriod(cadence,calendar.now):null;
  if(currentPeriod!==null)periods.add(currentPeriod);
  for(const period of [...periods].sort((a,b)=>b-a)){
   const value=Math.min(rule.target,counts[cadence].get(period)||0),claimed=state[cadence+'Claims'].includes(period);
   const row={cadence,period,name:rule.name,target:rule.target,value,reward:{...rule.reward},claimed,
    ready:!claimed&&value>=rule.target,startsAt:Math.max(period,state.enrolled),
    endsAt:Math.min(period+(cadence==='daily'?DAY_MS:WEEK_MS),state.start+SEASON_DURATION)};
   rows.push(row);
   if(period===currentPeriod)current[cadence]=row;
  }
 }
 return {state,status,enrolled:!!season,enrolledAt:season?.enrolled??null,clockReady,calendarMismatch,active,
  startsAt:season?.start??(clockReady?configured?.startsAt:null)??null,
  endsAt:season?season.start+SEASON_DURATION:(clockReady?configured?.endsAt:null)??null,
  current,history:rows.filter(row=>row!==current.daily&&row!==current.weekly),rows,catchUp,
  ready:rows.filter(row=>row.ready).length+catchUpReady(catchUp),
  claimed:rows.filter(row=>row.claimed).length+catchUpClaimed(rows,catchUp),
  totalDiscoveries:state?.receipts.reduce((sum,[,before,after])=>sum+countSeasonChallengeBits(before|after),0)||0};
}
