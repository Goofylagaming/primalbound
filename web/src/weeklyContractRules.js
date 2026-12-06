import {WEEKLY_TARGETS} from './weeklyContractCore.js';

// Resource grants load with the weekly activity; startup retains shared targets.
const rewards=[{bones:2500,essence:5},{bones:1200,herbs:8},{bones:1500,stones:10},
 {bones:2000,shards:5},{bones:2000,essence:5},{bones:5000,essence:8,shards:10}];
export const WEEKLY_RULES=WEEKLY_TARGETS.map((rule,index)=>({...rule,reward:rewards[index]}));
