import {DISCOVERY_EPOCH,DISCOVERY_WINDOW,SEASON_DURATION,discoverySlot} from './explorationClock.js';
import {readExploration} from './explorationState.js';
import {WEEK_MS,weekStart} from './weeklyContractCore.js';

const DAY_MS=24*60*60*1000;
const REGION_MASK=(1<<20)-1;
const CADENCES=['daily','weekly'];
const FIELDS=['version','start','enrolled','receipts','dailyClaims','weeklyClaims'];
/** Format 36 readers reject a claim below its own period target. Format 37 keeps the same record and derives catch-up. */
const CATCH_UP_SAVE_FORMAT=37;
export const SEASON_CHALLENGE_LIMITS=Object.freeze({slots:113,dailyPeriods:29,weeklyPeriods:5});
export const SEASON_CHALLENGE_TARGETS=Object.freeze({daily:3,weekly:12});
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const exactKeys=(x,keys)=>object(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export const countSeasonChallengeBits=n=>{let count=0;while(n){n&=n-1;count++;}return count;};
const bad=()=>{throw Error('Invalid season challenge record. No progress changed.');};

/** Daily and weekly challenges share the existing fixed AEST game calendar.
 * No default device timestamp is accepted. */
export function seasonChallengePeriod(cadence,timestamp){
 if(!CADENCES.includes(cadence))throw Error('Choose a valid season challenge cadence.');
 if(!Number.isSafeInteger(timestamp)||timestamp<0||timestamp>=8000000000000000)throw Error('Invalid season challenge timestamp.');
 const week=weekStart(timestamp);
 return cadence==='weekly'?week:week+Math.floor((timestamp-week)/DAY_MS)*DAY_MS;
}

function segmentBounds(slot,index){
 const start=DISCOVERY_EPOCH+slot*DISCOVERY_WINDOW,end=start+DISCOVERY_WINDOW;
 const split=Math.min(end,seasonChallengePeriod('daily',start)+DAY_MS);
 return index===0?[start,split]:[split,end];
}

export function seasonChallengeCounts(state){
 const counts={daily:new Map(),weekly:new Map()};
 if(!state)return counts;
 for(const [slot,before,after] of state.receipts){
  for(const [index,mask] of [before,after].entries()){
   if(!mask)continue;
   const [start]=segmentBounds(slot,index),timestamp=Math.max(start,state.enrolled),count=countSeasonChallengeBits(mask);
   for(const cadence of CADENCES){
    const period=seasonChallengePeriod(cadence,timestamp);
    counts[cadence].set(period,(counts[cadence].get(period)||0)+count);
   }
  }
 }
 return counts;
}

function cadenceDuration(cadence){return cadence==='daily'?DAY_MS:WEEK_MS;}
function periodEnd(period,cadence,seasonEnd){return Math.min(period+cadenceDuration(cadence),seasonEnd);}

/** Eligible AEST periods from enrolment, inclusive, through the season end, exclusive. */
export function seasonChallengePeriods(enrolled,start,cadence){
 if(!CADENCES.includes(cadence)||!Number.isSafeInteger(enrolled)||!Number.isSafeInteger(start)||enrolled<0||enrolled>=start+SEASON_DURATION)return [];
 const end=start+SEASON_DURATION,last=seasonChallengePeriod(cadence,end-1),periods=[];
 for(let period=seasonChallengePeriod(cadence,enrolled),guard=0;period<=last&&guard<40;guard++,period+=cadenceDuration(cadence))
  if(Math.max(period,enrolled)<periodEnd(period,cadence,end))periods.push(period);
 return periods;
}

/** Surplus is only the receipts above a period's own target. The oldest missed periods consume it first.
 * `structural` counts every under-target period so a saved claim stays valid without a clock.
 * `clock` counts periods that have already ended. `evidence` counts periods proved over by a later receipt. */
export function seasonCatchUpPlan(state,{mode='evidence',now=null}={}){
 const empty=cadence=>({cadence,eligible:[],claimed:0,remaining:0,limit:cadence==='daily'?SEASON_CHALLENGE_LIMITS.dailyPeriods:SEASON_CHALLENGE_LIMITS.weeklyPeriods,surplus:0,offers:[],covered:[]});
 if(!state)return {daily:empty('daily'),weekly:empty('weekly')};
 const counts=seasonChallengeCounts(state),end=state.start+SEASON_DURATION,result={};
 for(const cadence of CADENCES){
  const target=SEASON_CHALLENGE_TARGETS[cadence],limit=cadence==='daily'?SEASON_CHALLENGE_LIMITS.dailyPeriods:SEASON_CHALLENGE_LIMITS.weeklyPeriods;
  const eligible=seasonChallengePeriods(state.enrolled,state.start,cadence),periodCounts=counts[cadence],claims=state[cadence+'Claims']||[];
  let surplus=0;
  for(const period of eligible)surplus+=Math.max(0,(periodCounts.get(period)||0)-target);
  const proved=new Set(mode==='evidence'?eligible.filter(period=>eligible.some(later=>later>period&&(periodCounts.get(later)||0)>0)):[]) ;
  const closed=period=>mode==='structural'?true:mode==='clock'?Number.isSafeInteger(now)&&now>=periodEnd(period,cadence,end):proved.has(period);
  const candidates=eligible.filter(period=>{
   if((periodCounts.get(period)||0)>=target)return false;
   return mode==='structural'||closed(period)||claims.includes(period);
  });
  const covered=[];
  let pool=surplus;
  for(const period of candidates){if(pool<target)break;pool-=target;covered.push(period);}
  let running=surplus;
  const offers=candidates.map(period=>{
   const shortfall=running>=target?0:target-running;
   running-=target;
   const isClosed=closed(period),claimed=claims.includes(period),isCovered=covered.includes(period);
   return {cadence,period,value:periodCounts.get(period)||0,claimed,covered:isCovered,closed:isClosed,shortfall,
    ready:isCovered&&!claimed&&isClosed,startsAt:Math.max(period,state.enrolled),endsAt:periodEnd(period,cadence,end)};
  });
  result[cadence]={cadence,eligible,claimed:claims.length,remaining:Math.max(0,Math.min(limit,eligible.length)-claims.length),limit,surplus,offers,covered};
 }
 return result;
}

/** A below-target claim is catch-up. It is premature until that period has ended on the server clock. */
export function seasonCatchUpClaimProblem(ledger,now){
 if(!ledger||!Number.isSafeInteger(now))return null;
 const end=ledger.start+SEASON_DURATION;
 for(const cadence of CADENCES){
  const counts=seasonChallengeCounts(ledger)[cadence],target=SEASON_CHALLENGE_TARGETS[cadence];
  for(const period of ledger[cadence+'Claims']){
   if((counts.get(period)||0)>=target)continue;
   if(!(now>=periodEnd(period,cadence,end)))return 'This upload would claim a season catch-up reward before that period closed. The existing cloud save was not changed.';
  }
 }
 return null;
}

/** Missing pre-W82 data deliberately earns no retrospective challenge credit. */
export function freshSeasonChallenges(exploration){
 const {season}=readExploration(exploration);
 return season?{version:1,start:season.start,enrolled:season.enrolled,receipts:[],dailyClaims:[],weeklyClaims:[]}:null;
}

/** Format 34 stores this separately from the unchanged format-33 season pilot.
 * A 28-day season touches at most 113 six-hour slots, 29 AEST days and 5 weeks.
 * A slot can cross AEST midnight (14:00 UTC), so its two disjoint masks preserve
 * the original dispatch day. Completed evidence and earned claims never expire.
 * Format 37 does not add fields. A claim below its own target is valid only when
 * oldest-first surplus covers that period. Format 36 and older still reject it. */
export function readSeasonChallenges(raw,exploration,format){
 const e=readExploration(exploration);
 if(raw===undefined||raw===null)return null;
 const season=e.season;
 if(!season||!exactKeys(raw,FIELDS)||raw.version!==1||raw.start!==season.start||raw.enrolled!==season.enrolled||
  !Array.isArray(raw.receipts)||raw.receipts.length>SEASON_CHALLENGE_LIMITS.slots||
  !Array.isArray(raw.dailyClaims)||raw.dailyClaims.length>SEASON_CHALLENGE_LIMITS.dailyPeriods||
  !Array.isArray(raw.weeklyClaims)||raw.weeklyClaims.length>SEASON_CHALLENGE_LIMITS.weeklyPeriods)bad();
 const end=season.start+SEASON_DURATION,firstSlot=discoverySlot(season.enrolled),lastSlot=discoverySlot(end-1);
 let previous=-1,total=0;
 for(const row of raw.receipts){
  if(!Array.isArray(row)||row.length!==3)bad();
  const [slot,before,after]=row;
  if(!integer(slot,firstSlot,lastSlot)||slot<=previous||slot>e.seen||
   !integer(before,0,REGION_MASK)||!integer(after,0,REGION_MASK)||!(before|after)||(before&after))bad();
  previous=slot;
  for(const [index,mask] of [before,after].entries()){
   if(!mask)continue;
   const [from,to]=segmentBounds(slot,index);
   if(Math.max(from,season.enrolled)>=Math.min(to,end))bad();
   total+=countSeasonChallengeBits(mask);
  }
  for(let region=0;region<20;region++)if(((before|after)&(1<<region))&&e.last[region]<slot)bad();
 }
 if(total>e.total)bad();
 const counts=seasonChallengeCounts(raw);
 const allowCatchUp=!Number.isSafeInteger(format)||format>=CATCH_UP_SAVE_FORMAT;
 const catchUp=allowCatchUp?seasonCatchUpPlan(raw,{mode:'structural'}):null;
 for(const cadence of CADENCES){
  let previousPeriod=-Infinity;
  const duration=cadence==='daily'?DAY_MS:WEEK_MS;
  const covered=new Set(catchUp?.[cadence].covered||[]);
  for(const period of raw[cadence+'Claims']){
   const own=counts[cadence].get(period)||0;
   if(!Number.isSafeInteger(period)||period<=previousPeriod||period!==seasonChallengePeriod(cadence,period)||
    Math.max(period,season.enrolled)>=Math.min(period+duration,end)||
    (own<SEASON_CHALLENGE_TARGETS[cadence]&&!covered.has(period)))bad();
   previousPeriod=period;
  }
 }
 return {version:1,start:raw.start,enrolled:raw.enrolled,receipts:raw.receipts.map(row=>[...row]),
  dailyClaims:[...raw.dailyClaims],weeklyClaims:[...raw.weeklyClaims]};
}

