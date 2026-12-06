import {REGIONAL_IDS} from './regionalConditionState.js';
import {DISCOVERY_EPOCH,DISCOVERY_WINDOW,SEASON_DURATION,discoverySlot} from './explorationClock.js';
export {REGIONAL_IDS};
export {DISCOVERY_EPOCH,DISCOVERY_WINDOW,SEASON_DURATION,discoverySlot} from './explorationClock.js';
export const DISCOVERY_KINDS=Object.freeze([
 {name:'Lost Survey',typeId:'survey',modifierId:'none'},
 {name:'Predator Migration',typeId:'hunt',modifierId:'predator-density'},
 {name:'Exposed Ruins',typeId:'recover',modifierId:'biome-adaptation'}
].map(Object.freeze));
export const RELIC_HUNTS=Object.freeze([
 {id:'wayfinder',name:'Wayfinder Compass',steps:[0,2,1],reward:{bones:500,essence:2,shards:1}},
 {id:'guardian',name:'Guardian Seal',steps:[1,0,2],reward:{bones:650,essence:3,shards:1}},
 {id:'firstlight',name:'Firstlight Tablet',steps:[2,1,0],reward:{bones:800,essence:4,shards:2}}
].map(Object.freeze));
export const SEASON_REWARDS=Object.freeze([
 {id:'trail-seeker',target:3,title:'Trail Seeker',reward:{bones:200,essence:0,shards:1}},
 {id:'discovery-keeper',target:9,title:'Discovery Keeper',reward:{bones:600,essence:2,shards:2}},
 {id:'season-zero-pathfinder',target:18,title:'Season Zero Pathfinder',reward:{bones:1500,essence:5,shards:3}}
].map(Object.freeze));
export function discoveryAt(slot,region){
 if(!Number.isSafeInteger(slot)||slot<0||slot>1000000||!Number.isInteger(region)||region<0||region>=REGIONAL_IDS.length)return null;
 let h=2166136261;for(const c of `discovery-v1:${slot}:${region}`)h=Math.imul(h^c.charCodeAt(0),16777619);
 const kind=(h>>>0)%DISCOVERY_KINDS.length;
 return {id:`discovery-v1-${slot}-${region}`,slot,region,biomeId:REGIONAL_IDS[region],kind,...DISCOVERY_KINDS[kind],startsAt:DISCOVERY_EPOCH+slot*DISCOVERY_WINDOW,endsAt:DISCOVERY_EPOCH+(slot+1)*DISCOVERY_WINDOW};
}
const uint=n=>Number.isSafeInteger(n)&&n>=0;
export function explorationCalendar(now,seasonStart=null){
 if(discoverySlot(now)<0)throw Error('Exploration clock is unavailable.');
 if(seasonStart!==null&&(!uint(seasonStart)||seasonStart<DISCOVERY_EPOCH||seasonStart>4102444800000))throw Error('Invalid Season Zero start.');
 return {version:1,now,slot:discoverySlot(now),season:seasonStart===null?null:{id:'season-zero',startsAt:seasonStart,endsAt:seasonStart+SEASON_DURATION}};
}
export function validateCalendar(c){
 try{
  const x=explorationCalendar(c?.now,c?.season?.startsAt??null);
  if(![1,2].includes(c?.version)||c.slot!==x.slot||Object.keys(c).length!==(c.version===1?4:5)||
   !(x.season===null?c.season===null:c.season.id===x.season.id&&c.season.endsAt===x.season.endsAt&&Object.keys(c.season).length===3))return false;
  if(c.version===1)return true;
  const control=c.control;
  return Boolean(control&&Object.keys(control).length===3&&uint(control.revision)&&
   typeof control.enrollmentOpen==='boolean'&&typeof control.enrollmentPaused==='boolean'&&
   (!control.enrollmentOpen||Boolean(c.season&&!control.enrollmentPaused&&c.now>=c.season.startsAt&&c.now<c.season.endsAt))&&
   (!control.enrollmentPaused||c.season));
 }catch{return false;}
}

/** A displayed clock may close an issued window, but cannot open one without a new server response. */
export function advanceCalendar(calendar,elapsed){
 const now=calendar.now+Math.max(0,Math.floor(elapsed)),next={...calendar,now,slot:discoverySlot(now)};
 if(calendar.version===2)next.control={...calendar.control,enrollmentOpen:Boolean(calendar.control.enrollmentOpen&&calendar.season&&now>=calendar.season.startsAt&&now<calendar.season.endsAt)};
 return next;
}
