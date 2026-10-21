/** Single-player field contracts. Credits are emitted by successful game actions;
 * rendering never awards progress. This is not server-authoritative anti-cheat.
 */
export const WEEK_MS=7*24*60*60*1000;
const DAY_MS=24*60*60*1000;
const MONDAY_EPOCH=Date.UTC(1970,0,5);
const MAX_TIME=8e15;
export const WEEKLY_CONTRACTS=Object.freeze([
 {id:'trail-duty',key:'wins',name:'Trail Duty',category:'Expedition',target:30,icon:'Swords',tab:'world',description:'Win 30 campaign encounters.',detail:'Campaign battles and successful stamina sweep runs count. Dungeons and Titans have separate rules.',reward:{bones:1200,essence:3,shards:0}},
 {id:'guardian-watch',key:'guardians',name:'Guardian Watch',category:'Expedition',target:6,icon:'Shield',tab:'world',description:'Defeat 6 campaign guardians.',detail:'Any campaign boss, including mutant guardians. Cleared-boss replays and sweeps count.',reward:{bones:1800,essence:4,shards:2}},
 {id:'camp-provisions',key:'gathering',name:'Camp Provisions',category:'Fieldwork',target:180,icon:'Pickaxe',tab:'camp',description:'Collect 180 completed gathering actions.',detail:'All three gathering skills count. Only cycles completed during this contract week are credited.',reward:{bones:1000,essence:2,shards:1}},
 {id:'workshop-orders',key:'crafting',name:'Workshop Orders',category:'Fieldwork',target:10,icon:'Hammer',tab:'camp',description:'Craft and collect 10 items or upgrade tiers.',detail:'Each item in a collected order counts. Cancelled orders never count. Earlier weeks’ completed work is excluded.',reward:{bones:1400,essence:3,shards:1}},
 {id:'new-blood',key:'hatches',name:'New Blood',category:'Sanctuary',target:2,icon:'Egg',tab:'hatchery',description:'Hatch 2 new companions.',detail:'Hatch the eggs this week. Starting incubation alone does not count.',reward:{bones:2000,essence:4,shards:2}},
 {id:'anomaly-patrol',key:'mutants',name:'Anomaly Patrol',category:'Elite hunt',target:3,icon:'Dna',tab:'equipment',description:'Defeat 3 mutant guardians.',detail:'Mutants appear from Expedition Tier 2. Replays and cleared-stage sweeps count; no extra first-clear DNA is granted.',reward:{bones:2500,essence:5,shards:3}}
]);
export const WEEKLY_CACHE_REQUIRED=4;
export const WEEKLY_CACHE_REWARD=Object.freeze({bones:4000,essence:10,shards:4});
const validTime=n=>Number.isSafeInteger(n)&&n>=0&&n<=MAX_TIME;
const clamp=(n,max)=>Number.isSafeInteger(n)&&n>=0?Math.min(n,max):0;
const tierFor=stage=>Number.isFinite(Number(stage))?Math.max(1,Math.min(10,Math.floor((Number(stage)-1)/1000)+1)):1;
export function contractWeekStart(now=Date.now()){
 if(!validTime(now))throw new TypeError('Invalid contract timestamp.');
 return MONDAY_EPOCH+Math.floor((now-MONDAY_EPOCH)/WEEK_MS)*WEEK_MS;
}
const weekValid=n=>Number.isSafeInteger(n)&&n>=-3*DAY_MS&&n<=MAX_TIME&&(n-MONDAY_EPOCH)%WEEK_MS===0;
const emptyCounts=()=>Object.fromEntries(WEEKLY_CONTRACTS.map(c=>[c.key,0]));
export function freshWeeklyContracts(now=Date.now(),stage=1){
 return {version:1,weekStart:contractWeekStart(now),eligibleSince:now,rewardTier:tierFor(stage),counts:emptyCounts(),claimed:[],cacheClaimed:false,previous:null};
}
function normalizePrevious(raw){
 if(!weekValid(raw?.weekStart))return null;
 return {weekStart:raw.weekStart,claimed:clamp(raw.claimed,6),completed:clamp(raw.completed,6),cacheClaimed:raw.cacheClaimed===true};
}
export function weeklyForNow(raw,now=Date.now(),stage=1){
 const current=contractWeekStart(now);
 if(raw?.version!==1||!weekValid(raw.weekStart))return freshWeeklyContracts(now,stage);
 const counts=Object.fromEntries(WEEKLY_CONTRACTS.map(c=>[c.key,clamp(raw.counts?.[c.key],c.target)]));
 const claimed=[...new Set((Array.isArray(raw.claimed)?raw.claimed:[]).filter(id=>WEEKLY_CONTRACTS.some(c=>c.id===id)))];
 // Claim receipts survive normalisation even if a damaged counter is too small.
 const state={version:1,weekStart:raw.weekStart,eligibleSince:validTime(raw.eligibleSince)?Math.max(raw.weekStart,raw.eligibleSince):raw.weekStart,
  rewardTier:Math.max(1,Math.min(10,clamp(raw.rewardTier,10))),counts,claimed,cacheClaimed:raw.cacheClaimed===true,previous:normalizePrevious(raw.previous)};
 if(current<=state.weekStart)return state; // Never rewind a claimed week after a clock change.
 return {...freshWeeklyContracts(now,stage),eligibleSince:current,previous:{weekStart:state.weekStart,claimed:claimed.length,completed:WEEKLY_CONTRACTS.filter(c=>counts[c.key]>=c.target||claimed.includes(c.id)).length,cacheClaimed:state.cacheClaimed}};
}
export function weeklyView(save,now=Date.now()){
 const state=weeklyForNow(save.weeklyContracts,now,save.stage),clockAhead=state.weekStart>contractWeekStart(now)||now<state.eligibleSince;
 const contracts=WEEKLY_CONTRACTS.map(c=>({...c,value:state.counts[c.key],claimed:state.claimed.includes(c.id),ready:!clockAhead&&!state.claimed.includes(c.id)&&state.counts[c.key]>=c.target,reward:scaledReward(c.reward,state.rewardTier)}));
 return {state,contracts,clockAhead,ready:contracts.filter(c=>c.ready).length,completed:contracts.filter(c=>c.value>=c.target||c.claimed).length,
  claimed:state.claimed.length,cacheReady:!clockAhead&&!state.cacheClaimed&&state.claimed.length>=WEEKLY_CACHE_REQUIRED,
  cacheReward:scaledReward(WEEKLY_CACHE_REWARD,state.rewardTier),resetAt:state.weekStart+WEEK_MS,remainingMs:Math.max(0,state.weekStart+WEEK_MS-now)};
}
export function scaledReward(reward,tier){
 return {bones:reward.bones*tier,essence:reward.essence*tier,shards:reward.shards*tier};
}
export function creditWeekly(save,changes,now=Date.now()){
 const state=weeklyForNow(save.weeklyContracts,now,save.stage);
 if(state.weekStart>contractWeekStart(now)||now<state.eligibleSince)return save;
 const counts={...state.counts};
 for(const contract of WEEKLY_CONTRACTS){
  const amount=changes?.[contract.key];
  if(Number.isSafeInteger(amount)&&amount>0)counts[contract.key]=Math.min(contract.target,counts[contract.key]+Math.min(amount,contract.target));
 }
 return {...save,weeklyContracts:{...state,counts}};
}
/** The first completion can lie before this week. Exclude old/offline work
 * without consuming, delaying or changing the normal resource/XP reward. */
export function eligibleWeeklyActions(save,firstCompletion,unitMs,count,now=Date.now()){
 const state=weeklyForNow(save.weeklyContracts,now,save.stage);
 if(!validTime(firstCompletion)||!Number.isSafeInteger(unitMs)||unitMs<=0||!Number.isSafeInteger(count)||count<1||state.weekStart>contractWeekStart(now))return 0;
 const lower=Math.max(state.weekStart,state.eligibleSince),upper=Math.min(now,state.weekStart+WEEK_MS-1);
 const first=Math.max(0,Math.ceil((lower-firstCompletion)/unitMs));
 const last=Math.min(count-1,Math.floor((upper-firstCompletion)/unitMs));
 return Math.max(0,last-first+1);
}
export function creditCampaignContracts(save,encounter,runs=1,now=Date.now()){
 if(!encounter||!Number.isSafeInteger(encounter.global)||encounter.global<1||encounter.global>10000||!Number.isSafeInteger(runs)||runs<1||runs>10)return save;
 return creditWeekly(save,{wins:runs,guardians:encounter.boss?runs:0,mutants:encounter.boss&&encounter.mutation?runs:0},now);
}
function applyRewards(save,reward){
 for(const key of ['bones','essence','shards'])if(!Number.isFinite(save[key]??0)||(save[key]??0)<0||(save[key]??0)+reward[key]>Number.MAX_SAFE_INTEGER)return null;
 return {...save,bones:(save.bones??0)+reward.bones,essence:(save.essence??0)+reward.essence,shards:(save.shards??0)+reward.shards};
}
export function claimWeeklyContracts(save,ids,expectedWeek,now=Date.now()){
 const view=weeklyView(save,now);
 if(expectedWeek!==view.state.weekStart||view.clockAhead)return {ok:false,reason:'The contract week changed or the clock moved backwards. Review the board again.'};
 if(!Array.isArray(ids)||!ids.length||ids.length>6||ids.some(id=>typeof id!=='string'))return {ok:false,reason:'Choose ready weekly contracts.'};
 const selected=[...new Set(ids)].map(id=>view.contracts.find(c=>c.id===id));
 if(selected.some(c=>!c?.ready))return {ok:false,reason:'A selected contract is incomplete or already claimed. Nothing was paid.'};
 const reward=selected.reduce((sum,c)=>({bones:sum.bones+c.reward.bones,essence:sum.essence+c.reward.essence,shards:sum.shards+c.reward.shards}),{bones:0,essence:0,shards:0});
 const paid=applyRewards(save,reward);
 if(!paid)return {ok:false,reason:'Invalid resource balance. Rewards were not consumed.'};
 return {ok:true,reward,count:selected.length,save:{...paid,weeklyContracts:{...view.state,claimed:[...view.state.claimed,...selected.map(c=>c.id)]}}};
}
export function claimWeeklyCache(save,expectedWeek,now=Date.now()){
 const view=weeklyView(save,now);
 if(expectedWeek!==view.state.weekStart||!view.cacheReady)return {ok:false,reason:'Claim four different contracts this week before opening the cache. Each weekly cache can be opened once.'};
 const paid=applyRewards(save,view.cacheReward);
 if(!paid)return {ok:false,reason:'Invalid resource balance. Cache was preserved.'};
 return {ok:true,reward:view.cacheReward,save:{...paid,weeklyContracts:{...view.state,cacheClaimed:true}}};
}
