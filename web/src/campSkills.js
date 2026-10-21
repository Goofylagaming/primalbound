import {creditWeekly,eligibleWeeklyActions} from "./weeklyContracts.js";
/** Deterministic, single-player camp progression. Preview never changes a save.
 * Only completed gathering cycles / claimed crafting orders grant experience.
 */
export const SKILL_CAP=50;
export const OFFLINE_CAP_MS=8*60*60*1000;
export const SKILLS=[
 {id:'fossils',name:'Fossil Excavation',resource:'Bones',description:'Unearth the remains of the first giants.',icon:'Bone'},
 {id:'forage',name:'Foraging',resource:'Herbs',description:'Find useful plants in the wilds.',icon:'Leaf'},
 {id:'stone',name:'Quarrying',resource:'Stone',description:'Shape ancient rock into outpost supplies.',icon:'Pickaxe'},
 {id:'crafting',name:'Crafting',resource:'Equipment & supplies',description:'Turn gathered supplies into useful tools.',icon:'Hammer'}
];
export const ACTIVITIES=[
 {id:'bonefield',skill:'fossils',name:'Fossil Quarry',level:1,ms:60000,amount:10,xp:10,resource:'bones',description:'Carefully brush the exposed bone beds.'},
 {id:'amber-bed',skill:'fossils',name:'Amber Bonebeds',level:10,ms:60000,amount:15,xp:16,resource:'bones',description:'Follow amber seams to denser fossil deposits.'},
 {id:'titan-grave',skill:'fossils',name:'Titan Graveyard',level:25,ms:60000,amount:22,xp:24,resource:'bones',description:'Excavate the resting place of ancient giants.'},
 {id:'fern-trail',skill:'forage',name:'Forager’s Route',level:1,ms:60000,amount:1,xp:10,resource:'herbs',description:'Collect hardy ferns along the camp trail.'},
 {id:'moss-garden',skill:'forage',name:'Moonmoss Grove',level:10,ms:60000,amount:2,xp:16,resource:'herbs',description:'Harvest medicinal growth beneath the canopy.'},
 {id:'bloom-basin',skill:'forage',name:'Ancient Bloom Basin',level:25,ms:60000,amount:3,xp:24,resource:'herbs',description:'Gather rare blooms in a sheltered valley.'},
 {id:'stone-ridge',skill:'stone',name:'Ancient Stone',level:1,ms:120000,amount:1,xp:20,resource:'stones',description:'Split weathered stone from the nearby ridge.'},
 {id:'basalt-cut',skill:'stone',name:'Basalt Cut',level:10,ms:120000,amount:2,xp:32,resource:'stones',description:'Work the rich seams of a cooled lava flow.'},
 {id:'deep-quarry',skill:'stone',name:'Deepwild Quarry',level:25,ms:120000,amount:3,xp:48,resource:'stones',description:'Recover dense stone from the deep outcrops.'}
];
export const MASTERY=[{actions:50,name:'Practised',gatherPercent:10,craftPercent:5},{actions:250,name:'Skilled',gatherPercent:20,craftPercent:10},{actions:1000,name:'Master',gatherPercent:30,craftPercent:15}];
const MAX_ACTIONS=10000000;
const int=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
export const xpForLevel=level=>25*(level-1)*level;
export function skillProgress(raw){
 const xp=int(raw?.xp,xpForLevel(SKILL_CAP)),actions=int(raw?.actions,MAX_ACTIONS);
 let level=1;while(level<SKILL_CAP&&xp>=xpForLevel(level+1))level++;
 const floor=xpForLevel(level),next=level<SKILL_CAP?xpForLevel(level+1):floor;
 return {xp,actions,level,floor,next,remaining:next-xp,percent:level===SKILL_CAP?100:(xp-floor)/(next-floor)*100};
}
export function masteryProgress(raw){
 const actions=int(raw?.actions,MAX_ACTIONS),rank=MASTERY.filter(x=>actions>=x.actions).length;
 return {actions,rank,name:rank?MASTERY[rank-1].name:'Novice',next:MASTERY[rank]||null,gatherPercent:rank*10,craftPercent:rank*5};
}
export function freshCampSkills(){
 return {version:1,skills:Object.fromEntries(SKILLS.map(s=>[s.id,{xp:0,actions:0,carry:0}])),nodes:{fossils:'bonefield',forage:'fern-trail',stone:'stone-ridge'},partial:{}};
}
export function normalizeCampSkills(raw){
 const result=freshCampSkills();
 for(const s of SKILLS){const r=raw?.skills?.[s.id];result.skills[s.id]={xp:int(r?.xp,xpForLevel(SKILL_CAP)),actions:int(r?.actions,MAX_ACTIONS),carry:int(r?.carry,9)};}
 for(const key of ['fossils','forage','stone']){
  const candidate=ACTIVITIES.find(a=>a.id===raw?.nodes?.[key]&&a.skill===key);
  if(candidate&&skillProgress(result.skills[key]).level>=candidate.level)result.nodes[key]=candidate.id;
 }
 for(const a of ACTIVITIES){const p=int(raw?.partial?.[a.id],a.ms-1);if(p)result.partial[a.id]=p;}
 return result;
}
export function activeGathering(save){
 const state=normalizeCampSkills(save.campSkills);
 const skill=['fossils','forage','stone'].includes(save.idle?.job)?save.idle.job:'fossils';
 return {state,activity:ACTIVITIES.find(a=>a.id===state.nodes[skill])};
}
export function addSkillActions(state,skill,xp,actions){
 const normalized=normalizeCampSkills(state);
 if(!SKILLS.some(s=>s.id===skill)||!Number.isSafeInteger(xp)||xp<0||!Number.isSafeInteger(actions)||actions<0)throw new TypeError('Invalid skill credit.');
 const previous=normalized.skills[skill];
 return {...normalized,skills:{...normalized.skills,[skill]:{...previous,xp:Math.min(xpForLevel(SKILL_CAP),previous.xp+xp),actions:Math.min(MAX_ACTIONS,previous.actions+actions)}}};
}
export function gatheringPreview(save,now=Date.now()){
 if(!Number.isSafeInteger(now)||now<0)throw new TypeError('Invalid gathering timestamp.');
 const {state,activity}=activeGathering(save),current={...state.skills[activity.skill]};
 const stamp=Number.isSafeInteger(save.idle?.last)&&save.idle.last>=0?save.idle.last:now;
 const elapsed=Math.max(0,now-stamp),worked=Math.min(OFFLINE_CAP_MS,elapsed)+(state.partial[activity.id]||0);
 const cycles=Math.floor(worked/activity.ms),remainder=worked%activity.ms,fromLevel=skillProgress(current).level;
 let amount=0;
 // Bounded at 480 cycles. Applying mastery per action makes one long claim
 // identical to many short claims, including mastery-threshold crossings.
 for(let i=0;i<cycles;i++){
  const rank=masteryProgress(current).rank;
  const units=activity.amount*(10+rank)+current.carry;
  amount+=Math.floor(units/10);current.carry=units%10;
  current.actions=Math.min(MAX_ACTIONS,current.actions+1);
  current.xp=Math.min(xpForLevel(SKILL_CAP),current.xp+activity.xp);
 }
 const reward={bones:0,herbs:0,stones:0,[activity.resource]:amount};
 return {activity,state,cycles,reward,xp:current.xp-state.skills[activity.skill].xp,fromLevel,toLevel:skillProgress(current).level,
  nextSkill:current,remainder,last:Math.max(stamp,now),minutes:Math.floor(Math.min(OFFLINE_CAP_MS,elapsed)/60000),
  capReached:elapsed>=OFFLINE_CAP_MS,cyclePercent:elapsed>=OFFLINE_CAP_MS?100:remainder/activity.ms*100,
  nextMs:elapsed>=OFFLINE_CAP_MS?0:activity.ms-remainder};
}
function settleGathering(save,now){
 const preview=gatheringPreview(save,now);
 const balances=[save.bones,save.idle?.herbs??0,save.idle?.stones??0];
 const amounts=[preview.reward.bones,preview.reward.herbs,preview.reward.stones];
 if(balances.some((b,i)=>!Number.isFinite(b)||b<0||b+amounts[i]>Number.MAX_SAFE_INTEGER))return {ok:false,reason:'Invalid resource balances. Nothing was collected.'};
 const state=preview.state;
 const next={...save,bones:balances[0]+amounts[0],
  idle:{...save.idle,last:preview.last,herbs:balances[1]+amounts[1],stones:balances[2]+amounts[2]},
  campSkills:{...state,skills:{...state.skills,[preview.activity.skill]:preview.nextSkill},partial:{...state.partial,[preview.activity.id]:preview.remainder}}};
 const stamp=Number.isSafeInteger(save.idle?.last)&&save.idle.last>=0?save.idle.last:now;
 const firstCompletion=stamp+preview.activity.ms-(state.partial[preview.activity.id]||0);
 const eligible=eligibleWeeklyActions(save,firstCompletion,preview.activity.ms,preview.cycles,now);
 return {ok:true,preview,save:creditWeekly(next,{gathering:eligible},now)};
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
