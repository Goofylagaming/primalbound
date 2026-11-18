import {DISCOVERY_EPOCH,DISCOVERY_WINDOW,SEASON_DURATION,discoverySlot} from './explorationClock.js';
import {readExploration} from './explorationState.js';
import {WEEK_MS,weekStart} from './weeklyContractCore.js';

const DAY_MS=24*60*60*1000;
const REGION_MASK=(1<<20)-1;
const CADENCES=['daily','weekly'];
const FIELDS=['version','start','enrolled','receipts','dailyClaims','weeklyClaims'];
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

/** Missing pre-W82 data deliberately earns no retrospective challenge credit. */
export function freshSeasonChallenges(exploration){
 const {season}=readExploration(exploration);
 return season?{version:1,start:season.start,enrolled:season.enrolled,receipts:[],dailyClaims:[],weeklyClaims:[]}:null;
}

/** Format 34 stores this separately from the unchanged format-33 season pilot.
 * A 28-day season touches at most 113 six-hour slots, 29 AEST days and 5 weeks.
 * A slot can cross AEST midnight (14:00 UTC), so its two disjoint masks preserve
 * the original dispatch day. Completed evidence and earned claims never expire. */
export function readSeasonChallenges(raw,exploration){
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
 for(const cadence of CADENCES){
  let previousPeriod=-Infinity;
  const duration=cadence==='daily'?DAY_MS:WEEK_MS;
  for(const period of raw[cadence+'Claims']){
   if(!Number.isSafeInteger(period)||period<=previousPeriod||period!==seasonChallengePeriod(cadence,period)||
    Math.max(period,season.enrolled)>=Math.min(period+duration,end)||(counts[cadence].get(period)||0)<SEASON_CHALLENGE_TARGETS[cadence])bad();
   previousPeriod=period;
  }
 }
 return {version:1,start:raw.start,enrolled:raw.enrolled,receipts:raw.receipts.map(row=>[...row]),
  dailyClaims:[...raw.dailyClaims],weeklyClaims:[...raw.weeklyClaims]};
}

