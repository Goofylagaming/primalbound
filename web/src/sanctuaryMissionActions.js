import {SANCTUARY_MISSIONS} from './missionCatalog.js';
import {missionPayout} from './missionFieldRewards.js';
import {isSupplyWeekend} from './eventWeekend.js';
import {FIELD_SPECIALISATIONS} from './fieldSpecialisationState.js';
import {specialisationReason} from './specialisationState.js';
import {recordCompanionDeed} from './companionChronicle.js';
import {growthPercent} from './growth.js';
import {MISSION_MAX_SLOTS,validCrew,timeOK,normalizeMissions,missionSlots,missionCrewReason,missionMastery} from './missionState.js';
const catalogue=new Map(SANCTUARY_MISSIONS.map(m=>[m.id,m]));
/** Pure preview; confirmation compares the reviewed terms against the latest save. */
export function quoteMission(save,missionId,members,species,now=Date.now()){
 const mission=catalogue.get(missionId),state=normalizeMissions(save?.missions);
 if(!mission)return {ok:false,reason:'Unknown mission.'};
 if(!timeOK(now)||!timeOK(now+mission.minutes*60000))return {ok:false,reason:'The mission clock is unavailable.'};
 if(!Number.isSafeInteger(save?.stage)||save.stage<mission.stage)return {ok:false,reason:`Reach campaign stage ${mission.stage.toLocaleString('en-AU')} to unlock this route.`};
 if(state.completed<mission.requiredCompleted)return {ok:false,reason:`Complete ${mission.requiredCompleted} Sanctuary Missions to unlock this route.`};
 if(state.active.length>=missionSlots(state.completed))return {ok:false,reason:'All mission slots are occupied. Collect or recall a team first.'};
 if(state.next>999999999)return {ok:false,reason:'Mission record limit reached.'};
 if(!validCrew(members))return {ok:false,reason:'Choose one or two different reserve companions.'};
 const ids=[...members].sort(),crew=[];
 for(const id of ids){
  const reason=missionCrewReason(save,id,now);if(reason)return {ok:false,reason};
  const d=save.dinos.find(d=>d.id===id),s=species?.find(s=>s.id===(d.speciesId||d.id));
  if(!s)return {ok:false,reason:'This companion species is unavailable.'};
  if(FIELD_SPECIALISATIONS.includes(d.behaviour)&&((save.version??0)<28||specialisationReason(d,d.behaviour,()=>s)))return {ok:false,reason:'This mission field specialisation is unavailable.'};
  crew.push({...(FIELD_SPECIALISATIONS.includes(d.behaviour)?{fieldRole:d.behaviour}:{}),id,name:d.name||s.name,species:s.species,role:s.role,growth:growthPercent(d),specialist:mission.roles.includes(s.role)});
 }
 const growth=Math.floor(crew.reduce((n,d)=>n+d.growth,0)/crew.length/25)*5;
 const role=crew.filter(d=>d.specialist).length*5,team=crew.length===2?10:0,mastery=missionMastery(state,missionId),bonus=growth+role+team+mastery.bonus;
 const fieldRoles=crew.map(d=>d.fieldRole||null),hasFields=fieldRoles.some(Boolean),supplyWeekend=isSupplyWeekend(now),reward=missionPayout(mission,{bonus,fieldRoles,supplyWeekend,startedAt:now});
 const token=JSON.stringify([missionId,ids,crew.map(d=>[d.name,d.role,d.growth]),bonus,mastery.runs,state.completed,state.next,state.active.map(j=>j.id),missionSlots(state.completed),...(hasFields?[fieldRoles]:[]),...(supplyWeekend?[supplyWeekend]:[])]);
 return {ok:true,...(hasFields?{fieldRoles}:{}),mission,...(supplyWeekend?{supplyWeekend}:{}),crew,members:ids,bonus,mastery,breakdown:{growth,role,team,mastery:mastery.bonus},reward,durationMs:mission.minutes*60000,token};
}
export function dispatchMission(save,missionId,members,expected,species,now=Date.now()){
 const q=quoteMission(save,missionId,members,species,now);if(!q.ok)return q;
 if(typeof expected!=='string'||expected!==q.token)return {ok:false,reason:'The team or mission terms changed. Review the assignment again.'};
 const state=normalizeMissions(save.missions),job={id:`mission-${state.next}`,edition:q.fieldRoles?2:1,...(q.fieldRoles?{fieldRoles:q.fieldRoles}:{}),missionId,members:q.members,startedAt:now,readyAt:now+q.durationMs,bonus:q.bonus,...(q.supplyWeekend?{supplyWeekend:q.supplyWeekend}:{})};
 return {ok:true,job,reward:q.reward,save:{...save,missions:{...state,next:state.next+1,active:[...state.active,job]}}};
}
export const missionJobToken=job=>JSON.stringify([job?.id,job?.missionId,job?.members,job?.startedAt,job?.readyAt,job?.bonus,...(job?.edition===2?[job.fieldRoles]:[])]);
export function recallMission(save,id,expected,now=Date.now()){
 const state=normalizeMissions(save?.missions),job=state.active.find(j=>j.id===id);
 if(!job||expected!==missionJobToken(job))return {ok:false,reason:'This assignment changed. Review it again.'};
 if(!timeOK(now))return {ok:false,reason:'The mission clock is unavailable.'};
 if(now>=job.readyAt)return {ok:false,reason:'This team has returned. Collect its rewards instead.'};
 return {ok:true,save:{...save,missions:{...state,active:state.active.filter(j=>j.id!==id)}}};
}
export function collectMissions(save,selection,now=Date.now()){
 const input=typeof selection==='string'?[selection]:selection,state=normalizeMissions(save?.missions);
 if(!Array.isArray(input)||!input.length||input.length>MISSION_MAX_SLOTS||input.some(id=>typeof id!=='string')||!timeOK(now))return {ok:false,reason:'Choose returned mission teams.'};
 const ids=[...new Set(input)],jobs=ids.map(id=>state.active.find(j=>j.id===id));
 if(jobs.some(j=>!j))return {ok:false,reason:'A selected assignment was already collected or recalled. Nothing changed.'};
 if(jobs.some(j=>j.readyAt>now))return {ok:false,reason:'A selected team is still travelling. Nothing changed.'};
 if(jobs.some(j=>j.members.some(id=>!save.dinos?.some(d=>d.owned&&d.id===id)||(save.active||[]).includes(id))))return {ok:false,reason:'A mission companion is unavailable or conflicts with the active party. Nothing changed.'};
 const reward=jobs.reduce((r,j)=>{const payout=missionPayout(catalogue.get(j.missionId),j);for(const key of Object.keys(r))r[key]+=payout[key];return r;},{bones:0,herbs:0,stones:0});
 for(const [key,value] of Object.entries(reward)){
  const balance=key==='bones'?save.bones:save.idle?.[key];
  if(!Number.isFinite(balance)||balance<0||balance+value>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'Invalid resource balance. No rewards or companions were changed.'};
 }
 const routes={...state.routes};for(const job of jobs)routes[job.missionId]=Math.min(1000000,(routes[job.missionId]||0)+1);
 return {ok:true,count:jobs.length,reward,save:jobs.reduce((current,job)=>recordCompanionDeed(current,{kind:'missions',sourceId:job.id,target:catalogue.get(job.missionId).name,crew:job.members,at:now}),{...save,bones:save.bones+reward.bones,idle:{...save.idle,herbs:save.idle.herbs+reward.herbs,stones:save.idle.stones+reward.stones},
  missions:{...state,routes,completed:Math.min(1000000,state.completed+jobs.length),active:state.active.filter(j=>!ids.includes(j.id))}})};
}

/** Read after optional loading; validate current combat and state again when applying. */
export function missionAction({action,readSave,readContext=()=>({}),setSave,now=Date.now()}){
 const perform=save=>{
  const context=readContext();if(context.battleActive||context.battlePreparing)return {ok:false,reason:'Close the battle before managing Sanctuary Missions.'};
  return action.type==='dispatch'?dispatchMission(save,action.missionId,action.members,action.expected,action.species,now):action.type==='collect'?collectMissions(save,action.ids,now):action.type==='recall'?recallMission(save,action.id,action.expected,now):{ok:false,reason:'Unknown mission action.'};
 };
 const result=perform(readSave());if(!result.ok)return result;
 setSave(previous=>{const latest=perform(previous);return latest.ok?latest.save:previous;});
 return {...result,message:action.type==='dispatch'?'Team dispatched. Your active battle party is unchanged.':action.type==='recall'?'Companions recalled safely. No mission rewards were collected.':'Mission supplies collected. Companions are available again.'};
}
