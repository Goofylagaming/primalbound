/** Reserve-companion assignments. Client-side save rules, not multiplayer authority.
 * Edition-one durations/rewards are immutable so an in-flight job keeps its terms.
 */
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
export const validCrew=ids=>Array.isArray(ids)&&ids.length>=1&&ids.length<=MISSION_CREW_CAP&&ids.every(validId)&&new Set(ids).size===ids.length;
const int=(n,max)=>Number.isSafeInteger(n)?Math.max(0,Math.min(max,n)):0;
export const timeOK=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e14;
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
 if(matches[0].retired)return 'Retired companion. Return them in their Sanctuary profile first.';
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
