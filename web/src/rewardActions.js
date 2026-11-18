import {assignTalent,claimMastery} from './legacySystems.js';
import {claimJourney,pinJourney} from './journeyState.js';
import {claimLoginReward} from './dailyLogin.js';
import {claimWeekly,claimAllWeekly} from './weeklyContracts.js';
import {claimDaily,claimAllDaily} from './progressionActions.js';
import {claimExpeditionCache,claimReadyExpeditionCaches} from './expeditionRewards.js';
import {money} from './game.js';
export function investTalent({save,setSave,showMessage},dinoId,branchId){
  const outcome=assignTalent(save,dinoId,branchId);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const updated=assignTalent(previous,dinoId,branchId);return updated.ok?updated.save:previous;});
  showMessage(outcome.branch.name+" has gained a rank!");
 }
export function claimBiomeMastery({save,setSave,showMessage},biomeId,threshold){
  const outcome=claimMastery(save,biomeId,threshold);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(previous=>{const updated=claimMastery(previous,biomeId,threshold);return updated.ok?updated.save:previous;});
  showMessage("Biome mastery achieved! +"+money(outcome.reward.bones)+" Bones, +"+outcome.reward.shards+" Shards");
 }
export function claimJourneyRewards({save,setSave,showMessage},selection){
  const result=claimJourney(save,selection);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimJourney(previous,selection);return latest.ok?latest.save:previous;});
  showMessage(result.count+" journey reward(s) claimed · +"+money(result.reward.bones)+" Bones.");
 }
export function trackJourney({save,setSave,showMessage},id){
  const result=pinJourney(save,id);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=pinJourney(previous,id);return latest.ok?latest.save:previous;});
  showMessage(id?"Journey goal pinned to your Outpost.":"Journey goal unpinned.");
 }
export function claimDailyLogin({save,setSave,showMessage}){
  const now=Date.now(),result=claimLoginReward(save,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimLoginReward(previous,now);return latest.ok?latest.save:previous;});
  const parts=Object.entries(result.reward).map(([key,value])=>value+" "+({bones:"Bones",essence:"Prime",shards:"Shards",herbs:"Herbs",stones:"Stone"}[key]||key));
  showMessage("Day "+result.day+" login reward claimed · "+parts.join(" · "));
 }
export function claimContract({save,setSave,showMessage},id,week){
  const now=Date.now(),result=claimWeekly(save,id,week,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimWeekly(previous,id,week,now);return latest.ok?latest.save:previous;});
  showMessage(result.contract.name+" — weekly reward claimed!");
 }
export function claimContracts({save,setSave,showMessage},week){
  const now=Date.now(),result=claimAllWeekly(save,week,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimAllWeekly(previous,week,now);return latest.ok?latest.save:previous;});
  showMessage(result.count+" weekly rewards claimed!");
 }
export function claimMission({save,setSave,showMessage},id){
  const outcome=claimDaily(save,id,Date.now());
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(s=>{const latest=claimDaily(s,id,Date.now());return latest.ok?latest.save:s;});
  showMessage("Daily mission completed! +"+money(outcome.reward.bones)+" Bones");
 }
export function claimReadyDaily({save,setSave,showMessage}){
  const now=Date.now(),result=claimAllDaily(save,now);
  if(!result.ok){showMessage(result.reason);return;}
  setSave(previous=>{const latest=claimAllDaily(previous,now);return latest.ok?latest.save:previous;});
  const parts=Object.entries(result.reward).map(([key,value])=>"+"+money(value)+" "+(key==="bones"?"Bones":key==="essence"?"Prime":"Shards"));
  showMessage(result.count+" daily rewards claimed · "+parts.join(" · "));
 }
export function claimTierReward({save,setSave,showMessage},tierId){
  const outcome=claimExpeditionCache(save,tierId);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(current=>{const claimed=claimExpeditionCache(current,tierId);return claimed.ok?claimed.save:current;});
  showMessage("Expedition Tier "+tierId+" cache claimed: +"+money(outcome.reward.bones)+" Bones, +"+money(outcome.reward.essence)+" Prime, +"+money(outcome.reward.shards)+" Shards!");
 }
export function claimReadyTierRewards({save,setSave,showMessage}){
  const outcome=claimReadyExpeditionCaches(save);
  if(!outcome.ok){showMessage(outcome.reason);return;}
  setSave(current=>{const latest=claimReadyExpeditionCaches(current);return latest.ok?latest.save:current;});
  const totals=outcome.rewards.reduce((sum,reward)=>({bones:sum.bones+reward.bones,essence:sum.essence+reward.essence,shards:sum.shards+reward.shards}),{bones:0,essence:0,shards:0});
  showMessage("Collected "+outcome.rewards.length+" tier caches: +"+money(totals.bones)+" Bones, +"+money(totals.essence)+" Prime, +"+money(totals.shards)+" Shards!");
 }
