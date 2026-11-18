import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {WEEKLY_CONTRACTS,weeklyView,claimWeekly} from '../src/weeklyContracts.js';
import {freshWeekly,weeklyReadyCount,WEEK_MS} from '../src/weeklyContractState.js';
import {WEEKLY_RULES} from '../src/weeklyContractRules.js';
import {weeklyView as stateView} from '../src/weeklyContractView.js';
import {claimWeekly as stateClaim} from '../src/weeklyContractActions.js';
const now=1794264000000;
test('all six original weekly descriptions, rewards and thresholds are unchanged',()=>{
 assert.deepEqual(WEEKLY_CONTRACTS,JSON.parse(fs.readFileSync(new URL('./fixtures/w72-weekly-contracts.json',import.meta.url))));
 assert.deepEqual(WEEKLY_RULES,WEEKLY_CONTRACTS.map(({id,key,target,reward,minStage})=>({id,key,target,...(minStage===undefined?{}:{minStage}),reward})));
});
test('state and player views and claims agree; metadata remains in the public facade',()=>{
 const save={stage:1001,bones:10,essence:0,shards:0,idle:{herbs:0,stones:0},weekly:freshWeekly(now,1001)};Object.keys(save.weekly.counters).forEach(k=>save.weekly.counters[k]=10000);
 const a=weeklyView(save,now),b=stateView(save,now);assert.equal(a.ready,b.ready);assert.deepEqual(a.state,b.state);
 for(const c of WEEKLY_CONTRACTS){assert.equal(a.contracts.find(x=>x.id===c.id).description,c.description);const x=claimWeekly(save,c.id,a.state.week,now),y=stateClaim(save,c.id,a.state.week,now);assert.deepEqual(x.save,y.save);assert.deepEqual(x.reward,y.reward);assert.equal(x.contract.name,c.name);}
});
test('startup navigation count agrees with full weekly goals across claims, stage gates and rollover',()=>{
 const ready={stage:1001,weekly:freshWeekly(now,1001)};
 for(const key of Object.keys(ready.weekly.counters))ready.weekly.counters[key]=10000;
 const claimed={...ready,weekly:{...ready.weekly,claimed:['trailblazer','anomaly']}};
 for(const save of [ready,claimed,{...ready,stage:1},{stage:1,weekly:freshWeekly(now,1)}]){
  for(const timestamp of [now,now-1,now+WEEK_MS,now-WEEK_MS])
   assert.equal(weeklyReadyCount(save,timestamp),stateView(save,timestamp).ready);
 }
});
