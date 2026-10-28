import {SANCTUARY_MISSIONS} from './missionCatalog.js';
import {normalizeMissions,missionSlots,missionReward,missionAwayIds,missionMastery,MISSION_SLOT_MILESTONES,timeOK} from './missionState.js';
import {fieldMissionReward} from './missionFieldRewards.js';
export function missionView(save,now=Date.now()){
 const catalogue=new Map(SANCTUARY_MISSIONS.map(m=>[m.id,m]));
 const state=normalizeMissions(save?.missions),slots=missionSlots(state.completed);
 const jobs=state.active.map(job=>({ ...job,mission:catalogue.get(job.missionId),reward:fieldMissionReward(missionReward(catalogue.get(job.missionId),job.bonus),job.fieldRoles),
  ready:timeOK(now)&&now>=job.readyAt,remaining:Math.max(0,job.readyAt-now),progress:Math.max(0,Math.min(100,(now-job.startedAt)/(job.readyAt-job.startedAt)*100)),mastery:missionMastery(state,job.missionId)}));
 return {...state,slots,free:slots-jobs.length,jobs,ready:jobs.filter(j=>j.ready),away:missionAwayIds(save),nextSlot:MISSION_SLOT_MILESTONES.find(n=>n>state.completed)??null};
}
