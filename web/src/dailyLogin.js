import {todayKey} from "./progression.js";

export const LOGIN_REWARDS=Object.freeze([
 {day:1,label:"Trail Supplies",reward:Object.freeze({bones:500})},
 {day:2,label:"Herbal Cache",reward:Object.freeze({herbs:8})},
 {day:3,label:"Quarry Bundle",reward:Object.freeze({stones:12})},
 {day:4,label:"Prime Spark",reward:Object.freeze({essence:3})},
 {day:5,label:"Mutation Cache",reward:Object.freeze({shards:5})},
 {day:6,label:"Outpost Bundle",reward:Object.freeze({bones:1000,herbs:10,stones:15})},
 {day:7,label:"Expedition Cache",reward:Object.freeze({bones:2000,essence:6,shards:10})}
]);

const validDay=value=>typeof value==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(value);
export const freshLoginRewards=()=>({version:1,index:0,lastClaimDay:""});

export function normalizeLoginRewards(raw){
 const index=Number.isSafeInteger(raw?.index)?Math.max(0,Math.min(LOGIN_REWARDS.length-1,raw.index)):0;
 return {version:1,index,lastClaimDay:validDay(raw?.lastClaimDay)?raw.lastClaimDay:""};
}

export function loginRewardView(save,now=Date.now()){
 const state=normalizeLoginRewards(save?.loginRewards),today=todayKey(now);
 const blocked=Boolean(state.lastClaimDay&&today<state.lastClaimDay);
 const claimedToday=state.lastClaimDay===today;
 const current=LOGIN_REWARDS[state.index];
 return {state,today,current,day:current.day,ready:!blocked&&!claimedToday,claimedToday,blocked,
  nextDay:LOGIN_REWARDS[(state.index+1)%LOGIN_REWARDS.length].day,
  cycle:LOGIN_REWARDS.map((entry,index)=>({...entry,current:index===state.index,claimed:index<state.index&&!claimedToday}))};
}

export function claimLoginReward(save,now=Date.now()){
 const view=loginRewardView(save,now);
 if(view.blocked)return {ok:false,reason:"Your device date is behind the last claimed login reward. Correct it before claiming again."};
 if(view.claimedToday)return {ok:false,reason:"Today's login reward has already been claimed."};
 const reward=view.current.reward;
 const next={...save,idle:{...save.idle},loginRewards:{version:1,index:(view.state.index+1)%LOGIN_REWARDS.length,lastClaimDay:view.today}};
 for(const key of ["bones","essence","shards"]){
  const amount=reward[key]||0,balance=Number(save[key]||0);
  if(!Number.isFinite(balance)||balance<0||balance+amount>Number.MAX_SAFE_INTEGER)return {ok:false,reason:"Invalid resource balance. Reward was not claimed."};
  if(amount)next[key]=balance+amount;
 }
 for(const key of ["herbs","stones"]){
  const amount=reward[key]||0,balance=Number(save.idle?.[key]||0);
  if(!Number.isFinite(balance)||balance<0||balance+amount>Number.MAX_SAFE_INTEGER)return {ok:false,reason:"Invalid resource balance. Reward was not claimed."};
  if(amount)next.idle[key]=balance+amount;
 }
 return {ok:true,day:view.day,label:view.current.label,reward,save:next};
}
