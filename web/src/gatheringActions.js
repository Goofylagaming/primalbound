import {creditGathered} from './worldCredits.js';
export {creditGatheringContracts} from './weeklyContractActions.js';
import {ACTIVITIES, SKILLS, activeGathering, gatheringPreview, skillProgress} from './campSkills.js';

function settleGathering(save,now){
 const preview=gatheringPreview(save,now);
 const balances=[save.bones,save.idle?.herbs??0,save.idle?.stones??0];
 const amounts=[preview.reward.bones,preview.reward.herbs,preview.reward.stones];
 if(balances.some((b,i)=>!Number.isFinite(b)||b<0||b+amounts[i]>Number.MAX_SAFE_INTEGER))return {ok:false,reason:'Invalid resource balances. Nothing was collected.'};
 const state=preview.state;
 return {ok:true,preview,save:{...creditGathered(save,preview.reward),bones:balances[0]+amounts[0],
  idle:{...save.idle,last:preview.last,herbs:balances[1]+amounts[1],stones:balances[2]+amounts[2]},
  campSkills:{...state,skills:{...state.skills,[preview.activity.skill]:preview.nextSkill},partial:{...state.partial,[preview.activity.id]:preview.remainder}}}};
}
export function collectGathering(save,now=Date.now()){
 const result=settleGathering(save,now);
 return result.ok&&!result.preview.cycles?{ok:false,reason:'No complete gathering cycles yet. Partial progress is kept.'}:result;
}
export function selectGatheringActivity(save,activityId,now=Date.now()){
 const target=ACTIVITIES.find(a=>a.id===activityId);
 if(!target)return {ok:false,reason:'Unknown gathering location.'};
 const initial=activeGathering(save);
 if(initial.activity.id===activityId)return {ok:false,reason:'This location is already active.'};
 const settled=settleGathering(save,now);
 if(!settled.ok)return settled;
 const state=settled.save.campSkills;
 if(skillProgress(state.skills[target.skill]).level<target.level)return {ok:false,reason:`Requires ${SKILLS.find(s=>s.id===target.skill).name} level ${target.level}.`};
 return {...settled,save:{...settled.save,idle:{...settled.save.idle,job:target.skill},campSkills:{...state,nodes:{...state.nodes,[target.skill]:target.id}}}};
}
