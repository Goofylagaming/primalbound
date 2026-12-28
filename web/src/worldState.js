/**
 * Everything World's quests and town jobs keep in the save, under `world`. This is part of save
 * format 38 and is only added once there is something to remember. Restoring a save keeps the field
 * as it is, like skillWorks; it is tidied here whenever it is used, so start-up stays small.
 *  tally: lifetime counts of what quests and jobs ask for (worldTally.js writes them)
 *  open:  counts at the moment each quest opened, so only later work is credited
 *  taps:  which one-tap steps are done, as bits; done: finished quests
 *  jobs:  per town, finished jobs and the count when the current one opened
 */
const TALLY=/^[a-z0-9-]{1,40}$/,ID=/^[a-z0-9-]{3,48}$/,MAX=1e9;
const object=x=>x&&typeof x==='object'&&!Array.isArray(x)?x:{};
const int=(v,max=MAX)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
export const freshWorld=()=>({version:1,tally:{},open:{},taps:{},done:[],jobs:{}});
export function normalizeWorld(raw){
 const out=freshWorld(),r=object(raw);
 for(const [key,value] of Object.entries(object(r.tally)).slice(0,200))if(TALLY.test(key)&&int(value))out.tally[key]=int(value);
 for(const [id,value] of Object.entries(object(r.open)).slice(0,200))if(ID.test(id)&&Array.isArray(value))out.open[id]=value.slice(0,12).map(n=>int(n));
 for(const [id,value] of Object.entries(object(r.taps)).slice(0,200))if(ID.test(id)&&int(value,4095))out.taps[id]=int(value,4095);
 if(Array.isArray(r.done))out.done=[...new Set(r.done.filter(id=>typeof id==='string'&&ID.test(id)))].slice(0,400);
 for(const [region,value] of Object.entries(object(r.jobs)))if(/^1?\d$/.test(region)){
  const done=int(object(value).done,20),base=object(value).base;
  if(done||Number.isFinite(base))out.jobs[region]={done,...(Number.isFinite(base)?{base:int(base)}:{})};
 }
 return out;
}
