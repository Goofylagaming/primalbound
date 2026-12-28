import {WORLD_QUESTS} from './worldQuestData.js';
import {WORLD_JOBS} from './worldJobData.js';
import {normalizeWorld} from './worldState.js';
import {biomes,speciesForDino} from './game.js';
import {facilityTotal} from './facilityState.js';
import {normalizeQuests} from './questState.js';
import {addSkillActions,SKILLS} from './campSkills.js';
import {normalizeWorkshop} from './craftingState.js';
import {gearDefinition,inventoryCapacity} from './equipmentCatalog.js';
import {creditWorks,handOver,ITEMS} from './skillWorks.js';
import {TOWNS} from './worldTowns.js';

export {WORLD_QUESTS,WORLD_JOBS};
export const TRUST=[{name:'New here',wins:0},{name:'Known',wins:25},{name:'Trusted',wins:100},{name:'Friend',wins:200}];
const DUNGEONS=['fangwood-depths','sunken-catacombs','obsidian-trials'];
const camp=new Set(SKILLS.map(s=>s.id)),byId=new Map(WORLD_QUESTS.map(q=>[q.id,q]));
const n=v=>Number.isFinite(v)&&v>0?v:0;
const owned=save=>(save.dinos||[]).filter(d=>d.owned);
const sum=o=>Object.values(o||{}).reduce((a,b)=>a+n(b),0);
const winsIn=(save,region)=>n(save.mastery?.[biomes[region].id]?.wins);
export const trustLevel=(save,region)=>TRUST.findLastIndex(t=>winsIn(save,region)>=t.wins);
const reached=(save,region)=>save.stage>region*50;

/** One counter. "t." is the tally, "a." is a skill's finished actions, the rest is read straight from the save. */
function count(save,metric){
 const [kind,...rest]=metric.replace('=','').split('.'),key=rest[0],tally=save.world?.tally||{};
 switch(kind){
  case 't':return n(tally[key]);
  case 'a':return n((camp.has(key)?save.campSkills:save.skillWorks)?.skills?.[key]?.actions);
  case 'wins':return n(save.wins);
  case 'hatched':return n(save.hatchery?.totalHatched);
  case 'field':return sum(save.fieldOpportunities?.steps);
  case 'stage':return rest.filter(stage=>save.stage>Number(stage)).length;
  case 'clear':return n(save.dungeons?.clears?.[DUNGEONS[key]]);
  case 'titan':return n(save.titans?.clears?.[biomes[key].id]);
  case 'owned':return owned(save).length;
  case 'has':return owned(save).some(d=>speciesForDino(d)?.id===key)?1:0;
  case 'species':return new Set(owned(save).map(d=>speciesForDino(d)?.id)).size;
  case 'upgrades':return facilityTotal(save);
  case 'tools':return Object.keys(tally).filter(k=>k.startsWith('tool-')).length;
  case 'places':return (key?[key]:[0,1,2]).reduce((a,r)=>a+Math.min(3,n(tally['trip-explore-'+r])),0);
  case 'veteran':return n(save.difficultyLadder?.veteran);
  case 'jobs':return n(save.world?.jobs?.[key]?.done);
  case 'trust':return winsIn(save,Number(key));
  default:return 0;
 }
}
/** Work counts from when the quest opened. Anything the save already shows counts at once. */
const sinceOpen=metric=>/^(t\.|a\.|wins|hatched|field)/.test(metric);
const relative=quest=>quest.steps.filter(step=>sinceOpen(step[0]));
const doneIn=(world,town)=>WORLD_QUESTS.filter(q=>q.town===town&&world.done.includes(q.id)).length;
const isOpen=(save,world,quest)=>save.stage>quest.opens&&(quest.after||[]).every(id=>world.done.includes(id))&&(!quest.any||doneIn(world,quest.town)>=quest.any);
const jobOpen=(save,world,region,job)=>reached(save,region)&&trustLevel(save,region)>=job.level&&(!job.needs||(world.jobs[job.needs[0]]?.done||0)>=job.needs[1]);

/** Remember the counts when a quest or job opens. Safe to run after every change; returns the same save if nothing opened. */
export function observeWorldQuests(save){
 const world=normalizeWorld(save.world);let changed=false;
 for(const quest of WORLD_QUESTS){
  if(world.open[quest.id]||world.done.includes(quest.id)||!isOpen(save,world,quest))continue;
  world.open[quest.id]=relative(quest).map(step=>count(save,step[0]));changed=true;
 }
 WORLD_JOBS.forEach((person,region)=>{
  const state=world.jobs[region]||{done:0},job=person.jobs[state.done];
  if(!job?.step||!sinceOpen(job.step[0])||state.base!==undefined||!jobOpen(save,world,region,job))return;
  world.jobs[region]={...state,base:count(save,job.step[0])};changed=true;
 });
 return changed?{...save,world}:save;
}
export function questRow(save,quest,world=normalizeWorld(save.world)){
 const done=world.done.includes(quest.id),open=!done&&isOpen(save,world,quest),bases=world.open[quest.id];
 let index=0,before=true;
 const steps=quest.steps.map(([metric,need,text],i)=>{
  let have;
  if(metric==='tap')have=(world.taps[quest.id]||0)>>i&1;
  else if(sinceOpen(metric)){const total=count(save,metric);have=Math.max(0,total-(bases?.[index]??total));index++;}
  else have=count(save,metric);
  if(done)have=need;else if(!open)have=0;
  const complete=have>=need,step={text,need,have:Math.min(need,have),done:complete,tap:metric==='tap',canTap:open&&metric==='tap'&&!complete&&before};
  before=before&&complete;return step;
 });
 const missing=done||open?[]:[...(save.stage>quest.opens?[]:[`Clear stage ${quest.opens}`]),...(quest.after||[]).filter(id=>!world.done.includes(id)).map(id=>`Finish ${byId.get(id).name}`),...(quest.any&&doneIn(world,quest.town)<quest.any?[`Finish ${quest.any} ${TOWNS[quest.town].town} quests`]:[])];
 return {quest,steps,missing,status:done?'done':!open?'locked':steps.every(s=>s.done)?'ready':'active'};
}
export function worldQuestRows(save){const world=normalizeWorld(save.world);return WORLD_QUESTS.map(q=>questRow(save,q,world));}
export function tapQuestStep(save,id,index){
 const current=observeWorldQuests(save),quest=byId.get(id),step=quest&&questRow(current,quest).steps[index];
 if(!step?.canTap)return {ok:false,reason:'Finish the steps before this one first.'};
 const world=normalizeWorld(current.world);
 world.taps[id]=(world.taps[id]||0)|1<<index;
 return {ok:true,save:{...current,world}};
}

const fits=(a,b)=>Number.isFinite(a)&&a>=0&&a+b<=Number.MAX_SAFE_INTEGER;
/** Pays Bones, skill XP and items together, or nothing at all. */
function pay(save,{bones=0,xp={},items={}},uid,now){
 const {shards=0,tonic=0,...rest}=items,works={},goods={};
 if(!fits(save.bones,bones)||!fits(save.shards||0,shards))return {ok:false,reason:'Invalid resource balance. Nothing changed.'};
 let next={...save,bones:save.bones+bones,...(shards?{shards:(save.shards||0)+shards}:{})};
 if(tonic){
  const workshop=normalizeWorkshop(save.workshop);
  if(workshop.tonics+tonic>1000000)return {ok:false,reason:'Tonic storage is full. Your reward is waiting.'};
  next.workshop={...workshop,tonics:workshop.tonics+tonic};
 }
 for(const [id,amount] of Object.entries(rest)){
  if(ITEMS[id]){goods[id]=amount;continue;}
  const items=next.inventory?.items||[];
  if(!gearDefinition(id)||items.length+amount>inventoryCapacity(save))return {ok:false,reason:'Free a gear slot first. Your reward is waiting.'};
  next.inventory={...next.inventory,items:[...items,...Array.from({length:amount},(_,i)=>({uid:'quest-'+uid+'-'+i,baseId:id,level:1,obtainedAt:now}))]};
 }
 for(const [skill,amount] of Object.entries(xp))if(camp.has(skill))next.campSkills=addSkillActions(next.campSkills,skill,amount,0);else works[skill]=amount;
 if(Object.keys(works).length||Object.keys(goods).length)next=creditWorks(next,{xp:works,items:goods},now);
 return {ok:true,save:next};
}
export function claimWorldQuest(save,id,now=Date.now()){
 const current=observeWorldQuests(save),quest=byId.get(id);
 if(!quest)return {ok:false,reason:'Choose a valid quest.'};
 const {status}=questRow(current,quest);
 if(status!=='ready')return {ok:false,reason:status==='done'?'This quest is already finished. Nothing changed.':'This quest is not finished yet. Nothing changed.'};
 const {bones,xp,skills,items,title}=quest.reward;
 const paid=pay(current,{bones,items,xp:Object.fromEntries(skills.map(s=>[s,xp]))},id,now);
 if(!paid.ok)return paid;
 const world=normalizeWorld(paid.save.world),shown=normalizeQuests(paid.save.quests);
 world.done=[...world.done,id];delete world.open[id];delete world.taps[id];
 return {ok:true,quest,save:observeWorldQuests({...paid.save,world,...(title&&!shown.title?{quests:{...shown,title:id}}:{})})};
}

const pack=save=>(save.formation||save.active||[]).map(id=>owned(save).find(d=>d.id===id)).filter(Boolean);
function stock(save,item){
 if(item==='herbs'||item==='stones')return n(save.idle?.[item]);
 return item==='tonic'?normalizeWorkshop(save.workshop).tonics:n(save.skillWorks?.items?.[item]);
}
/** The job a townsperson has now, plus any message the player is carrying to them. */
export function townJobs(save,region){
 const world=normalizeWorld(save.world),person=WORLD_JOBS[region],state=world.jobs[region]||{done:0},job=person.jobs[state.done]||null,level=trustLevel(save,region);
 const letters=WORLD_JOBS.flatMap((p,from)=>{const j=p.jobs[world.jobs[from]?.done||0];return j?.to===region&&jobOpen(save,world,from,j)?[{from,job:j}]:[];});
 const view={level,wins:winsIn(save,region),nextTrust:TRUST[level+1]||null,done:state.done,total:person.jobs.length,letters,job,open:!!job&&jobOpen(save,world,region,job),have:0,need:1,text:'',ready:false};
 if(!job)return view;
 if(job.step){view.need=job.step[1];view.text=job.step[2];const total=count(save,job.step[0]);view.have=sinceOpen(job.step[0])?Math.max(0,total-(state.base??total)):total;}
 else if(job.give){view.need=job.give[1];view.text=job.give[2];view.have=stock(save,job.give[0]);}
 else if(job.show){view.text=job.showText;view.have=pack(save).some(d=>job.show.includes(speciesForDino(d)?.role))?1:0;}
 else {view.text=`Take a message to ${TOWNS[job.to].person} in ${TOWNS[job.to].town}`;view.letter=true;}
 view.have=Math.min(view.need,view.have);view.ready=view.open&&!view.letter&&view.have>=view.need;
 return view;
}
/** Finish the current job of `region`. A message is finished in the town it was sent to, so `at` says where the player stands. */
export function finishJob(save,region,at=region,now=Date.now()){
 let current=observeWorldQuests(save);
 if(!WORLD_JOBS[region])return {ok:false,reason:'Choose a valid job.'};
 const view=townJobs(current,region),{job}=view;
 if(!view.open)return {ok:false,reason:'This job is not open yet. Nothing changed.'};
 if(view.letter?at!==job.to||!reached(current,at):!view.ready)return {ok:false,reason:'This job is not finished yet. Nothing changed.'};
 if(job.give){
  const [item,amount]=job.give;
  if(item==='tonic'){const workshop=normalizeWorkshop(current.workshop);current={...current,workshop:{...workshop,tonics:workshop.tonics-amount}};}
  else {const given=handOver(current,item,amount,now);if(!given.ok)return given;current=given.save;}
 }
 const paid=pay(current,{bones:job.bones,xp:job.xp?{[job.xp[0]]:job.xp[1]}:{}},'job',now);
 if(!paid.ok)return paid;
 const world=normalizeWorld(paid.save.world);
 world.jobs[region]={done:view.done+1};
 return {ok:true,job,save:observeWorldQuests({...paid.save,world})};
}
/** Keepsakes are for show. They follow from finished jobs, so nothing extra is saved. */
export function keepsakes(save){
 const world=normalizeWorld(save.world);
 return WORLD_JOBS.flatMap((person,region)=>person.jobs.slice(0,world.jobs[region]?.done||0).filter(j=>j.keepsake).map(j=>({name:j.keepsake,from:TOWNS[region].person,town:TOWNS[region].town})));
}
export function readyWorldCount(save){return worldQuestRows(save).filter(r=>r.status==='ready').length;}
const TALLY_PLACE=[[/^(herbs|stones|tonic|made-)/,'camp'],[/^(foe-|solo|ring)/,'overview'],[/^(floor-|guard-)/,'dungeons'],[/^trip-/,'operations'],[/^/,'works']];
const PLACE={wins:'overview',hatched:'hatchery',field:'operations',stage:'overview',clear:'dungeons',titan:'hunts',owned:'roster',has:'roster',species:'codex',upgrades:'facilities',tools:'works',places:'operations',veteran:'world',jobs:'outpost',trust:'overview'};
/** The page where a step gets done, for its Go button. */
export function stepPlace(metric){
 const [kind,key]=metric.replace('=','').split('.');
 return kind==='t'?TALLY_PLACE.find(([match])=>match.test(key))[1]:kind==='a'?camp.has(key)?'camp':'works':PLACE[kind]||null;
}
