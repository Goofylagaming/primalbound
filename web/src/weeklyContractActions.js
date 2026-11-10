import {weeklyView} from './weeklyContractState.js';
const MAX_COUNT=1000000;
const validTime=n=>Number.isSafeInteger(n)&&n>=0&&n<8000000000000000;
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
