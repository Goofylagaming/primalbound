import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore} from "../src/game.js";
import {LOGIN_REWARDS,loginRewardView,claimLoginReward,normalizeLoginRewards} from "../src/dailyLogin.js";
import {validateCloudSave} from "../../server/account-core.mjs";

const day1=Date.UTC(2026,9,25,0,30);
const nextDay=day1+24*60*60*1000;

test("new and migrated saves begin at day one with a claim ready",()=>{
 const fresh=newSave(day1),view=loginRewardView(fresh,day1);
 assert.equal(view.day,1);assert.equal(view.ready,true);
 const legacy={...fresh};delete legacy.loginRewards;
 const restored=restore(legacy,day1);
 assert.deepEqual(restored.loginRewards,normalizeLoginRewards(null));
 assert.equal(loginRewardView(restored,day1).ready,true);
 assert.equal(validateCloudSave(restored),null);
});
test("login reward rolls over at midnight AEST",()=>{
 const before=Date.UTC(2026,9,24,13,59),after=Date.UTC(2026,9,24,14,1);
 const first=claimLoginReward(newSave(before),before);assert.equal(first.ok,true);
 const second=claimLoginReward(first.save,after);assert.equal(second.ok,true);assert.equal(second.day,2);
});
test("daily reward can only be claimed once per AEST day",()=>{
 const save=newSave(day1),first=claimLoginReward(save,day1);
 assert.equal(first.ok,true);assert.equal(first.day,1);
 assert.equal(first.save.bones,save.bones+500);
 assert.equal(claimLoginReward(first.save,day1+60*60*1000).ok,false);
 assert.equal(loginRewardView(first.save,day1).claimedToday,true);
});
test("missing days never reset the seven-day sequence",()=>{
 let save=newSave(day1);
 save=claimLoginReward(save,day1).save;
 const fourDaysLater=day1+4*24*60*60*1000;
 const view=loginRewardView(save,fourDaysLater);
 assert.equal(view.day,2);assert.equal(view.ready,true);
 const second=claimLoginReward(save,fourDaysLater);
 assert.equal(second.ok,true);assert.equal(second.reward.herbs,8);
});
test("seven rewards advance in order and wrap safely to day one",()=>{
 let save=newSave(day1);
 for(let i=0;i<LOGIN_REWARDS.length;i++){
  const result=claimLoginReward(save,day1+i*24*60*60*1000);
  assert.equal(result.ok,true);assert.equal(result.day,i+1);save=result.save;
 }
 const next=loginRewardView(save,day1+7*24*60*60*1000);
 assert.equal(next.day,1);assert.equal(next.ready,true);
});
test("clock rollback cannot reopen an already claimed reward",()=>{
 const save=claimLoginReward(newSave(nextDay),nextDay).save;
 const rolled=loginRewardView(save,day1);
 assert.equal(rolled.blocked,true);assert.equal(rolled.ready,false);
 assert.equal(claimLoginReward(save,day1).ok,false);
});
test("mixed login rewards add exact resources without touching unrelated progress",()=>{
 let save=newSave(day1);
 save.loginRewards={version:1,index:5,lastClaimDay:""};
 const beforeStage=save.stage,beforeDinos=JSON.stringify(save.dinos);
 const result=claimLoginReward(save,day1);
 assert.equal(result.ok,true);assert.deepEqual(result.reward,{bones:1000,herbs:10,stones:15});
 assert.equal(result.save.bones,save.bones+1000);
 assert.equal(result.save.idle.herbs,save.idle.herbs+10);
 assert.equal(result.save.idle.stones,save.idle.stones+15);
 assert.equal(result.save.stage,beforeStage);assert.equal(JSON.stringify(result.save.dinos),beforeDinos);
});
