/** Local weekly field contracts. Progress is credited by successful game actions,
 * not rendering, currency balances or lifetime totals. Cloud saves persist this
 * state; this module is not a server-authoritative multiplayer economy. */
export const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const AEST_OFFSET_MS=10*60*60*1000;
const MONDAY_EPOCH = Date.UTC(1970, 0, 4, 14); // Monday 00:00 AEST.
const LEGACY_UTC_MONDAY_EPOCH = Date.UTC(1970, 0, 5);
const MAX_COUNT = 1_000_000;
const KEYS = ['wins', 'gather', 'craft', 'hatches', 'survey', 'mutants'];
export const WEEKLY_CONTRACTS = [
  {id:'trailblazer', name:'Trails of the Wild', key:'wins', target:20, activity:'world',
    description:'Win 20 campaign encounters. Cleared-stage sweeps count.', reward:{bones:2500,essence:5}},
  {id:'supply-line', name:'Stock the Outpost', key:'gather', target:120, activity:'camp',
    description:'Collect 120 completed gathering cycles earned this week.', reward:{bones:1200,herbs:8}},
  {id:'workshop', name:'Tools of Survival', key:'craft', target:8, activity:'camp',
    description:'Collect 8 items from crafting orders completed this week.', reward:{bones:1500,stones:10}},
  {id:'new-life', name:'A New Bloodline', key:'hatches', target:1, activity:'hatchery',
    description:'Hatch one egg. Creating an egg alone does not count.', reward:{bones:2000,shards:5}},
  {id:'survey', name:'The Weekly Survey', key:'survey', target:10, activity:'world',
    description:'Win 10 encounters in your featured biome. Sweeps count.', reward:{bones:2000,essence:5}},
  {id:'anomaly', name:'Anomaly Watch', key:'mutants', target:2, minStage:1001, activity:'equipment',
    description:'Defeat two mutated campaign guardians. Replays and sweeps count.', reward:{bones:5000,essence:8,shards:10}}
];
const count = n => Number.isSafeInteger(n) ? Math.max(0,Math.min(MAX_COUNT,n)) : 0;
const validTime = n => Number.isSafeInteger(n) && n>=0 && n<8_000_000_000_000_000;
export function weekStart(now=Date.now()) {
  if (!validTime(now)) throw new TypeError('Invalid contract timestamp.');
  return MONDAY_EPOCH + Math.floor((now-MONDAY_EPOCH)/WEEK_MS)*WEEK_MS;
}
function biomeForWeek(week,stage) {
  const unlocked = Math.max(1, Math.min(20, stage>=1001 ? 20 : Math.floor((Math.max(1,Number(stage)||1)-1)/50)+1));
  return ((Math.floor((week-MONDAY_EPOCH)/WEEK_MS)%unlocked)+unlocked)%unlocked;
}
export function freshWeekly(now=Date.now(),stage=1,startedAt=now) {
  const week=weekStart(now);
  return {version:2,week,startedAt:Math.max(week,Math.min(now,startedAt)),biome:biomeForWeek(week,stage),
    counters:Object.fromEntries(KEYS.map(k=>[k,0])),claimed:[]};
}
export function normalizeWeekly(raw,now=Date.now(),stage=1) {
  const current=weekStart(now);
  const validCurrentWeek=Number.isSafeInteger(raw?.week) && raw.week>=-259200000 && raw.week<8_000_000_000_000_000 && (raw.week-MONDAY_EPOCH)%WEEK_MS===0;
  const validLegacyWeek=Number.isSafeInteger(raw?.week) && raw.week>=-259200000 && raw.week<8_000_000_000_000_000 && (raw.week-LEGACY_UTC_MONDAY_EPOCH)%WEEK_MS===0;
  let week=raw?.week,startedAt=raw?.startedAt;
  if(raw?.version===1&&validLegacyWeek){
    // Old weeks began Monday 00:00 UTC (10:00 AEST). Preserve this week's progress
    // when moving to Monday 00:00 AEST instead of discarding counters/claims.
    if(Math.abs(raw.week-current)<=AEST_OFFSET_MS){
      week=current;
      if(validTime(startedAt))startedAt=Math.max(current,startedAt);
    }else return freshWeekly(now,stage,current);
  }else if(raw?.version!==2||!validCurrentWeek)return freshWeekly(now,stage);
  if(week<current)return freshWeekly(now,stage,current);
  // Never roll back a stored week. A backwards clock cannot reopen old rewards.
  const ids=new Set(WEEKLY_CONTRACTS.map(c=>c.id));
  return {version:2,week,
    startedAt:validTime(startedAt)?Math.max(week,Math.min(week+WEEK_MS-1,startedAt)):week,
    biome:Number.isInteger(raw.biome)&&raw.biome>=0&&raw.biome<20?raw.biome:biomeForWeek(week,stage),
    counters:Object.fromEntries(KEYS.map(k=>[k,count(raw.counters?.[k])])),
    claimed:[...new Set((Array.isArray(raw.claimed)?raw.claimed:[]).filter(id=>ids.has(id)))]};
}
export function weeklyView(save,now=Date.now()) {
  const state=normalizeWeekly(save?.weekly,now,save?.stage);
  const blocked=state.week!==weekStart(now)||now<state.startedAt;
  const contracts=WEEKLY_CONTRACTS.map(c=>{
    const value=Math.min(c.target,state.counters[c.key]);
    const claimed=state.claimed.includes(c.id),locked=(save.stage||1)<(c.minStage||1);
    return {...c,value,claimed,locked,ready:!blocked&&!locked&&!claimed&&value>=c.target};
  });
  return {state,contracts,blocked,ready:contracts.filter(c=>c.ready).length,
    completed:contracts.filter(c=>c.claimed).length,resetAt:state.week+WEEK_MS,
    remainingMs:Math.max(0,state.week+WEEK_MS-now)};
}
/** Event batches are completion-timestamped so an old offline backlog cannot
 * become this week's progress. Successful operations provide the event data. */
export function creditWeekly(save,event,now=Date.now()) {
  const view=weeklyView(save,now),state=view.state;
  if(view.blocked||!event||!Number.isSafeInteger(event.count)||event.count<1||event.count>MAX_COUNT) return save;
  const keys=event.type==='battle'?['wins',...(event.biome===state.biome?['survey']:[]),...(event.mutant===true?['mutants']:[])]:
    event.type==='gather'?['gather']:event.type==='craft'?['craft']:event.type==='hatch'?['hatches']:[];
  if(!keys.length) return save;
  const first=event.completedAt??now;
  if(!validTime(first)||first>now) return save;
  const interval=event.intervalMs??0;
  if(!Number.isSafeInteger(interval)||interval<0) return save;
  const cutoff=Math.max(state.week,state.startedAt);
  let accepted=0;
  if(interval===0)accepted=first>=cutoff?event.count:0;
  else{
    const start=Math.max(0,Math.ceil((cutoff-first)/interval));
    const end=Math.min(event.count,Math.floor((now-first)/interval)+1);
    accepted=Math.max(0,end-start);
  }
  const counters={...state.counters};
  for(const key of keys)counters[key]=Math.min(MAX_COUNT,counters[key]+accepted);
  return {...save,weekly:{...state,counters}};
}
export function creditGatheringContracts(previous,result,now=Date.now()) {
  if(!result?.ok||!result.preview?.cycles)return result;
  const p=result.preview,a=p.activity;
  const partial=p.state.partial[a.id]||0;
  const stamp=Number.isSafeInteger(previous.idle.last)&&previous.idle.last>=0?previous.idle.last:now;
  return {...result,save:creditWeekly(result.save,{type:'gather',count:p.cycles,
    completedAt:stamp+a.ms-partial,intervalMs:a.ms},now)};
}
export function claimWeekly(save,id,expectedWeek,now=Date.now()) {
  const view=weeklyView(save,now),contract=view.contracts.find(c=>c.id===id);
  if(view.blocked)return {ok:false,reason:'Your device clock is behind this saved contract week. Correct it before claiming.'};
  if(view.state.week!==expectedWeek)return {ok:false,reason:'The weekly board refreshed. Review the new contracts.'};
  if(!contract?.ready)return {ok:false,reason:'This contract is locked, incomplete or already claimed.'};
  const top=['bones','essence','shards'],idle=['herbs','stones'],reward=contract.reward;
  for(const key of [...top,...idle]){
    const balance=top.includes(key)?save[key]??0:save.idle?.[key]??0;
    if(!Number.isFinite(balance)||balance<0||balance+(reward[key]||0)>Number.MAX_SAFE_INTEGER)
      return {ok:false,reason:'Invalid resource balance. Reward was not claimed.'};
  }
  const next={...save,idle:{...save.idle},weekly:{...view.state,claimed:[...view.state.claimed,id]}};
  for(const key of top)if(reward[key])next[key]=(save[key]||0)+reward[key];
  for(const key of idle)if(reward[key])next.idle[key]=(save.idle?.[key]||0)+reward[key];
  return {ok:true,save:next,reward,contract};
}
export function claimAllWeekly(save,expectedWeek,now=Date.now()) {
  const view=weeklyView(save,now);
  if(view.blocked||view.state.week!==expectedWeek||!view.ready)return {ok:false,reason:'No rewards are ready on this weekly board.'};
  let current=save;const reward={};
  const ready=view.contracts.filter(c=>c.ready);
  for(const c of ready){
    const next=claimWeekly(current,c.id,expectedWeek,now);
    if(!next.ok)return next; // Atomic: the original save has not been mutated.
    current=next.save;
    for(const [key,value] of Object.entries(next.reward))reward[key]=(reward[key]||0)+value;
  }
  return {ok:true,save:current,reward,count:ready.length};
}
