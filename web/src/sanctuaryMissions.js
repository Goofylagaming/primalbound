import {recordCompanionDeed} from "./companionChronicle.js";
/** Reserve-companion assignments. Client-side save rules, not multiplayer authority.
 * Edition-one durations/rewards are immutable so an in-flight job keeps its terms.
 */
import {growthPercent} from './growth.js';
export const MISSION_CREW_CAP=2;
export const MISSION_MAX_SLOTS=3;
export const MISSION_SLOT_MILESTONES=[0,5,20];
export const MISSION_MASTERY_THRESHOLDS=[5,15,30];
export const SANCTUARY_MISSIONS=Object.freeze([
 {id:'fernwood-foraging',name:'Fernwood Foraging',icon:'Leaf',stage:1,requiredCompleted:0,minutes:15,roles:['Support','Forager','Scout'],reward:{bones:40,herbs:6,stones:0},description:'Follow sheltered fern trails and bring useful herbs back to the outpost.'},
 {id:'fossil-recovery',name:'Fossil Recovery',icon:'Pickaxe',stage:51,requiredCompleted:0,minutes:30,roles:['Tank','Brawler','Guardian'],reward:{bones:120,herbs:0,stones:4},description:'Help the excavation team recover bones and workable stone from a shallow dig.'},
 {id:'supply-run',name:'Outpost Supply Run',icon:'Backpack',stage:251,requiredCompleted:0,minutes:60,roles:['Defender','Guardian','Support'],reward:{bones:240,herbs:12,stones:6},description:'Escort a supply caravan along an established route through the wilds.'},
 {id:'guardian-recon',name:'Guardian Reconnaissance',icon:'Compass',stage:1001,requiredCompleted:0,minutes:120,roles:['Hunter','Ambusher','Scout'],reward:{bones:600,herbs:16,stones:12},description:'Survey the edges of guardian territory. Return with supplies, not boss loot or first-clear DNA.'},
 {id:'amber-survey',name:'Amber Trail Survey',icon:'Compass',stage:2001,requiredCompleted:10,minutes:240,roles:['Scout','Support','Hunter'],reward:{bones:1200,herbs:30,stones:18},description:'Map long amber trails and recover supplies from the deeper expedition routes.'},
 {id:'ancient-quarry',name:'Ancient Quarry Expedition',icon:'Pickaxe',stage:4001,requiredCompleted:20,minutes:480,roles:['Guardian','Tank','Brawler'],reward:{bones:2800,herbs:20,stones:48},description:'Escort an extended excavation into ancient stone beds beyond the safe frontier.'},
 {id:'riftwatch-patrol',name:'Riftwatch Patrol',icon:'Backpack',stage:6001,requiredCompleted:35,minutes:240,roles:['Defender','Ambusher','Striker'],reward:{bones:3600,herbs:36,stones:30},description:'Patrol unstable territory and return with recovered field supplies before the rift shifts again.'},
 {id:'prime-frontier',name:'Prime Frontier Expedition',icon:'Compass',stage:8001,requiredCompleted:50,minutes:480,roles:['Apex','Hunter','Guardian'],reward:{bones:8000,herbs:50,stones:60},description:'Lead a long-range expedition to the edge of Prime territory. No boss DNA or exclusive gear is recovered here.'}
].map(m=>Object.freeze({...m,roles:Object.freeze(m.roles),reward:Object.freeze(m.reward)})));
const catalogue=new Map(SANCTUARY_MISSIONS.map(m=>[m.id,m]));
const validId=id=>typeof id==='string'&&id.length>0&&id.length<=100&&!/[\u0000-\u001f\u007f]/.test(id);
const validCrew=ids=>Array.isArray(ids)&&ids.length>=1&&ids.length<=MISSION_CREW_CAP&&ids.every(validId)&&new Set(ids).size===ids.length;
const int=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
const timeOK=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e14;
export const missionSlots=completed=>1+(int(completed,1000000)>=5?1:0)+(int(completed,1000000)>=20?1:0);
export const missionReward=(mission,bonus)=>Object.fromEntries(Object.entries(mission.reward).map(([key,n])=>[key,Math.floor(n*(100+bonus)/100)]));
export function normalizeMissions(raw){
 const completed=int(raw?.completed,1000000),seen=new Set(),crew=new Set(),active=[];
 const routes=Object.fromEntries(SANCTUARY_MISSIONS.map(m=>[m.id,int(raw?.routes?.[m.id],1000000)]));
 let highest=0;
 for(const job of (Array.isArray(raw?.active)?raw.active:[]).slice(0,30)){
  const serial=typeof job?.id==='string'&&/^mission-[1-9][0-9]{0,8}$/.test(job.id)?Number(job.id.slice(8)):0;
  highest=Math.max(highest,serial);
  const mission=catalogue.get(job?.missionId);
  if(!serial||!mission||seen.has(job.id)||job.edition!==1||!validCrew(job.members)||
   !timeOK(job.startedAt)||job.readyAt!==job.startedAt+mission.minutes*60000||!timeOK(job.readyAt)||
   !Number.isSafeInteger(job.bonus)||job.bonus<0||job.bonus>(job.members.length===1?40:55)||job.bonus%5!==0||
   job.members.some(id=>crew.has(id))||active.length>=missionSlots(completed))continue;
  seen.add(job.id);job.members.forEach(id=>crew.add(id));
  active.push({id:job.id,edition:1,missionId:job.missionId,members:[...job.members],startedAt:job.startedAt,readyAt:job.readyAt,bonus:job.bonus});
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
 if((save.active||[]).includes(id))return 'In your active battle party.';
 if(missionAwayIds(save).has(id))return 'Away on a Sanctuary Mission.';
 if((save.hatchery?.cooldowns?.[id]||0)>now)return 'Resting after breeding.';
 return '';
}
export function missionView(save,now=Date.now()){
 const state=normalizeMissions(save?.missions),slots=missionSlots(state.completed);
 const jobs=state.active.map(job=>({ ...job,mission:catalogue.get(job.missionId),reward:missionReward(catalogue.get(job.missionId),job.bonus),
  ready:timeOK(now)&&now>=job.readyAt,remaining:Math.max(0,job.readyAt-now),progress:Math.max(0,Math.min(100,(now-job.startedAt)/(job.readyAt-job.startedAt)*100)),mastery:missionMastery(state,job.missionId)}));
 return {...state,slots,free:slots-jobs.length,jobs,ready:jobs.filter(j=>j.ready),away:missionAwayIds(save),nextSlot:MISSION_SLOT_MILESTONES.find(n=>n>state.completed)??null};
}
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
  crew.push({id,name:d.name||s.name,species:s.species,role:s.role,growth:growthPercent(d),specialist:mission.roles.includes(s.role)});
 }
 const growth=Math.floor(crew.reduce((n,d)=>n+d.growth,0)/crew.length/25)*5;
 const role=crew.filter(d=>d.specialist).length*5,team=crew.length===2?10:0,mastery=missionMastery(state,missionId),bonus=growth+role+team+mastery.bonus;
 const reward=missionReward(mission,bonus);
 const token=JSON.stringify([missionId,ids,crew.map(d=>[d.name,d.role,d.growth]),bonus,mastery.runs,state.completed,state.next,state.active.map(j=>j.id),missionSlots(state.completed)]);
 return {ok:true,mission,crew,members:ids,bonus,mastery,breakdown:{growth,role,team,mastery:mastery.bonus},reward,durationMs:mission.minutes*60000,token};
}
export function dispatchMission(save,missionId,members,expected,species,now=Date.now()){
 const q=quoteMission(save,missionId,members,species,now);if(!q.ok)return q;
 if(typeof expected!=='string'||expected!==q.token)return {ok:false,reason:'The team or mission terms changed. Review the assignment again.'};
 const state=normalizeMissions(save.missions),job={id:`mission-${state.next}`,edition:1,missionId,members:q.members,startedAt:now,readyAt:now+q.durationMs,bonus:q.bonus};
 return {ok:true,job,reward:q.reward,save:{...save,missions:{...state,next:state.next+1,active:[...state.active,job]}}};
}
export const missionJobToken=job=>JSON.stringify([job?.id,job?.missionId,job?.members,job?.startedAt,job?.readyAt,job?.bonus]);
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
 const reward=jobs.reduce((r,j)=>{const payout=missionReward(catalogue.get(j.missionId),j.bonus);for(const key of Object.keys(r))r[key]+=payout[key];return r;},{bones:0,herbs:0,stones:0});
 for(const [key,value] of Object.entries(reward)){
  const balance=key==='bones'?save.bones:save.idle?.[key];
  if(!Number.isFinite(balance)||balance<0||balance+value>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'Invalid resource balance. No rewards or companions were changed.'};
 }
 const routes={...state.routes};for(const job of jobs)routes[job.missionId]=Math.min(1000000,(routes[job.missionId]||0)+1);
 return {ok:true,count:jobs.length,reward,save:jobs.reduce((current,job)=>recordCompanionDeed(current,{kind:'missions',sourceId:job.id,target:catalogue.get(job.missionId).name,crew:job.members,at:now}),{...save,bones:save.bones+reward.bones,idle:{...save.idle,herbs:save.idle.herbs+reward.herbs,stones:save.idle.stones+reward.stones},
  missions:{...state,routes,completed:Math.min(1000000,state.completed+jobs.length),active:state.active.filter(j=>!ids.includes(j.id))}})};
}
