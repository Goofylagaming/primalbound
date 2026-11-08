/** Reserve-companion assignments. Client-side save rules, not multiplayer authority.
 * Edition-one durations/rewards are immutable so an in-flight job keeps its terms.
 */
import {validFieldRoles} from './fieldSpecialisationState.js';
export const MISSION_CREW_CAP=2;
export const MISSION_MAX_SLOTS=3;
export const MISSION_SLOT_MILESTONES=[0,5,20];
export const MISSION_MASTERY_THRESHOLDS=[5,15,30];
export const MISSION_SCHEDULES=Object.freeze([["fernwood-foraging",15],["fossil-recovery",30],["supply-run",60],["guardian-recon",120],["amber-survey",240],["ancient-quarry",480],["riftwatch-patrol",240],["prime-frontier",480]].map(row=>Object.freeze(row)));
const catalogue=new Map(MISSION_SCHEDULES.map(([id,minutes])=>[id,{id,minutes}]));
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=100&&!/[\u0000-\u001f\u007f]/.test(id);
export const validCrew=ids=>Array.isArray(ids)&&ids.length>=1&&ids.length<=MISSION_CREW_CAP&&ids.every(validId)&&new Set(ids).size===ids.length;
const int=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
export const timeOK=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e14;
export const missionSlots=completed=>1+(int(completed,1000000)>=5?1:0)+(int(completed,1000000)>=20?1:0);
export const missionReward=(mission,bonus)=>Object.fromEntries(Object.entries(mission.reward).map(([key,n])=>[key,Math.floor(n*(100+bonus)/100)]));
export function normalizeMissions(raw){
 const completed=int(raw?.completed,1000000),seen=new Set(),crew=new Set(),active=[];
 const routes=Object.fromEntries(MISSION_SCHEDULES.map(([id])=>[id,int(raw?.routes?.[id],1000000)]));
 let highest=0;
 for(const job of (Array.isArray(raw?.active)?raw.active:[]).slice(0,30)){
  const serial=typeof job?.id==='string'&&/^mission-[1-9][0-9]{0,8}$/.test(job.id)?Number(job.id.slice(8)):0;
  highest=Math.max(highest,serial);
  const mission=catalogue.get(job?.missionId);
  if(!serial||!mission||seen.has(job.id)||![1,2].includes(job.edition)||!validCrew(job.members)||
   (job.edition===2?!validFieldRoles(job.fieldRoles,job.members):job.fieldRoles!==undefined)||
   !timeOK(job.startedAt)||job.readyAt!==job.startedAt+mission.minutes*60000||!timeOK(job.readyAt)||
   !Number.isSafeInteger(job.bonus)||job.bonus<0||job.bonus>(job.members.length===1?40:55)||job.bonus%5!==0||
   job.members.some(id=>crew.has(id))||active.length>=missionSlots(completed))continue;
  seen.add(job.id);job.members.forEach(id=>crew.add(id));
  const supplyWeekend=job.supplyWeekend===true;
  active.push({id:job.id,edition:job.edition,...(job.edition===2?{fieldRoles:[...job.fieldRoles]}:{}),missionId:job.missionId,members:[...job.members],startedAt:job.startedAt,readyAt:job.readyAt,bonus:job.bonus,...(supplyWeekend?{supplyWeekend}:{})});
 }
 return {version:1,completed,next:Math.max(1,int(raw?.next,1000000000),highest+1),routes,active};
}
export const freshMissions=()=>normalizeMissions(null);
/** Bad imported assignments never steal the active party or create rewards. */
export function restoreMissions(raw,dinos,active){
 const state=normalizeMissions(raw),owned=new Set(dinos.filter(d=>d.owned).map(d=>d.id)),party=new Set(active);
 return {...state,active:state.active.filter(job=>job.members.every(id=>owned.has(id)&&!party.has(id)))};
}
export const missionAwayIds=save=>new Set(normalizeMissions(save?.missions).active.flatMap(j=>j.members));
export function missionMastery(stateOrSave,missionId){
 const state=stateOrSave?.missions?normalizeMissions(stateOrSave.missions):normalizeMissions(stateOrSave);
 const runs=int(state.routes?.[missionId],1000000),rank=MISSION_MASTERY_THRESHOLDS.filter(n=>runs>=n).length;
 return {runs,rank,bonus:rank*5,next:MISSION_MASTERY_THRESHOLDS.find(n=>n>runs)??null};
}
export const missionPartyConflict=save=>(save?.active||[]).some(id=>missionAwayIds(save).has(id));
export function missionCrewReason(save,id,now=Date.now()){
 const matches=(save?.dinos||[]).filter(d=>d?.owned&&d.id===id);
 if(matches.length!==1)return 'Recruit this companion first.';
 if(matches[0].retired)return 'Retired companion. Return them in their Sanctuary profile first.';
 if((save.active||[]).includes(id))return 'In your active battle party.';
 if(missionAwayIds(save).has(id))return 'Away on a Sanctuary Mission.';
 if((save.hatchery?.cooldowns?.[id]||0)>now)return 'Resting after breeding.';
 return '';
}
export function missionSummary(save,now=Date.now()){const jobs=normalizeMissions(save?.missions).active;return {jobs,ready:jobs.filter(j=>timeOK(now)&&now>=j.readyAt)};}
