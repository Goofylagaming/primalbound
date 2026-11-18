import {WEEK_MS,weekStart,normalizeWeekly} from './weeklyContractCore.js';
import {WEEKLY_RULES} from './weeklyContractRules.js';

export function weeklyView(save,now=Date.now()) {
  const state=normalizeWeekly(save?.weekly,now,save?.stage);
  const blocked=state.week!==weekStart(now)||now<state.startedAt;
  const contracts=WEEKLY_RULES.map(c=>{
    const value=Math.min(c.target,state.counters[c.key]);
    const claimed=state.claimed.includes(c.id),locked=(save.stage||1)<(c.minStage||1);
    return {...c,value,claimed,locked,ready:!blocked&&!locked&&!claimed&&value>=c.target};
  });
  return {state,contracts,blocked,ready:contracts.filter(c=>c.ready).length,
    completed:contracts.filter(c=>c.claimed).length,resetAt:state.week+WEEK_MS,
    remainingMs:Math.max(0,state.week+WEEK_MS-now)};
}
