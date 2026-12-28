/** M38 Skill Works: a second homestead crew for Fishing, Woodcraft, Cooking,
 * Firekeeping, Fletching and Smithing. Deterministic and single-player: progress
 * is settled from the saved timestamp, like camp gathering. Primalbound World
 * (scripts/m38/m38_skills.gd) uses the same table and numbers.
 */
import {xpForLevel,skillProgress,masteryProgress,SKILL_CAP,OFFLINE_CAP_MS} from './campSkills.js';
import {creditProduced,creditTool} from './worldCredits.js';
import {settleStamina,STAMINA_CAP} from './progressionState.js';

export const WORKS_VERSION=1;
export const WORKS_SKILLS=[
 {id:'fishing',name:'Fishing',kind:'gather',resource:'Fish'},
 {id:'woodcraft',name:'Woodcraft',kind:'gather',resource:'Logs'},
 {id:'cooking',name:'Cooking',kind:'make',resource:'Meals'},
 {id:'firekeeping',name:'Firekeeping',kind:'make',resource:'Faster workshop actions'},
 {id:'fletching',name:'Fletching',kind:'make',resource:'Arrows'},
 {id:'smithing',name:'Smithing',kind:'make',resource:'Bars'}
];
/** Sell prices are in Bones. Meals restore stamina (Web) or health (World). */
export const ITEMS={
 'reedfin':{name:'Reedfin',sell:4},'silverjaw':{name:'Silverjaw',sell:8},'lagoon-grouper':{name:'Lagoon Grouper',sell:14},'trenchscale':{name:'Trenchscale',sell:24},
 'mosswood-log':{name:'Mosswood Log',sell:3},'cedar-log':{name:'Cedar Log',sell:6},'ironbark-log':{name:'Ironbark Log',sell:11},'elderwood-log':{name:'Elderwood Log',sell:20},
 'grilled-reedfin':{name:'Grilled Reedfin',sell:10,meal:5},'silverjaw-skewer':{name:'Silverjaw Skewer',sell:20,meal:10},'grouper-stew':{name:'Grouper Stew',sell:36,meal:15},'trench-feast':{name:'Trenchscale Feast',sell:60,meal:25},
 'mosswood-arrows':{name:'Mosswood Arrows',sell:1},'cedar-arrows':{name:'Cedar Arrows',sell:2},'ironbark-bolts':{name:'Ironbark Bolts',sell:4},'elderwood-arrows':{name:'Elderwood Arrows',sell:7},
 'basalt-bar':{name:'Basalt Bar',sell:15},'ironstone-bar':{name:'Ironstone Bar',sell:30},'emberforged-bar':{name:'Emberforged Bar',sell:52},'ancient-alloy':{name:'Ancient Alloy',sell:90}
};
/** Inputs named 'stones' and 'herbs' come from the camp gathering stockpile. */
export const WORKS=[
 {id:'reed-shallows',skill:'fishing',name:'Reed Shallows',level:1,ms:60000,xp:10,output:{'reedfin':1}},
 {id:'silver-run',skill:'fishing',name:'Silver Run',level:10,ms:60000,xp:16,output:{'silverjaw':1}},
 {id:'lagoon-deeps',skill:'fishing',name:'Lagoon Deeps',level:25,ms:60000,xp:24,output:{'lagoon-grouper':1}},
 {id:'trench-line',skill:'fishing',name:'Trench Line',level:50,ms:90000,xp:40,output:{'trenchscale':1}},
 {id:'fern-thicket',skill:'woodcraft',name:'Fern Thicket',level:1,ms:60000,xp:10,output:{'mosswood-log':1}},
 {id:'cedar-stand',skill:'woodcraft',name:'Cedar Stand',level:10,ms:60000,xp:16,output:{'cedar-log':1}},
 {id:'ironbark-grove',skill:'woodcraft',name:'Ironbark Grove',level:25,ms:60000,xp:24,output:{'ironbark-log':1}},
 {id:'elderwood-hollow',skill:'woodcraft',name:'Elderwood Hollow',level:50,ms:90000,xp:40,output:{'elderwood-log':1}},
 {id:'grill-reedfin',skill:'cooking',name:'Grilled Reedfin',level:1,ms:30000,xp:8,input:{'reedfin':1},output:{'grilled-reedfin':1}},
 {id:'silverjaw-skewer',skill:'cooking',name:'Silverjaw Skewer',level:10,ms:30000,xp:14,input:{'silverjaw':1},output:{'silverjaw-skewer':1}},
 {id:'grouper-stew',skill:'cooking',name:'Grouper Stew',level:25,ms:40000,xp:22,input:{'lagoon-grouper':1,herbs:1},output:{'grouper-stew':1}},
 {id:'trench-feast',skill:'cooking',name:'Trenchscale Feast',level:50,ms:50000,xp:36,input:{'trenchscale':1,herbs:2},output:{'trench-feast':1}},
 {id:'burn-mosswood',skill:'firekeeping',name:'Mosswood Campfire',level:1,ms:20000,xp:6,input:{'mosswood-log':1},output:{}},
 {id:'burn-cedar',skill:'firekeeping',name:'Cedar Campfire',level:10,ms:20000,xp:11,input:{'cedar-log':1},output:{}},
 {id:'burn-ironbark',skill:'firekeeping',name:'Ironbark Campfire',level:25,ms:20000,xp:18,input:{'ironbark-log':1},output:{}},
 {id:'burn-elderwood',skill:'firekeeping',name:'Elderwood Campfire',level:50,ms:20000,xp:30,input:{'elderwood-log':1},output:{}},
 {id:'fletch-mosswood',skill:'fletching',name:'Mosswood Arrows',level:1,ms:30000,xp:8,input:{'mosswood-log':1,stones:1},output:{'mosswood-arrows':10}},
 {id:'fletch-cedar',skill:'fletching',name:'Cedar Arrows',level:10,ms:30000,xp:14,input:{'cedar-log':1,stones:1},output:{'cedar-arrows':10}},
 {id:'fletch-ironbark',skill:'fletching',name:'Ironbark Bolts',level:25,ms:40000,xp:22,input:{'ironbark-log':1,stones:2},output:{'ironbark-bolts':10}},
 {id:'fletch-elderwood',skill:'fletching',name:'Elderwood Arrows',level:50,ms:50000,xp:36,input:{'elderwood-log':1,stones:2},output:{'elderwood-arrows':10}},
 {id:'smelt-basalt',skill:'smithing',name:'Basalt Bar',level:1,ms:40000,xp:10,input:{stones:2},output:{'basalt-bar':1}},
 {id:'smelt-ironstone',skill:'smithing',name:'Ironstone Bar',level:10,ms:40000,xp:18,input:{stones:3},output:{'ironstone-bar':1}},
 {id:'smelt-emberforged',skill:'smithing',name:'Emberforged Bar',level:25,ms:50000,xp:28,input:{stones:4,'ironbark-log':1},output:{'emberforged-bar':1}},
 {id:'smelt-ancient',skill:'smithing',name:'Ancient Alloy',level:50,ms:60000,xp:45,input:{stones:5,'elderwood-log':1},output:{'ancient-alloy':1}}
];
/** Skill tools: +1 output per action and +5% XP while charges last. */
export const TOOL={cost:500,charges:500,level:10,xpPercent:5};
export const TOOL_NAMES={fishing:'Riverline Rod',woodcraft:'Keen Hatchet',cooking:'Ember Skillet',firekeeping:'Bellows Kit',fletching:'Feather Jig',smithing:'Forge Tongs'};
export const MEAL_COOLDOWN_MS=10*60*1000;
export const EXTERNAL=['stones','herbs'];
const MAX_ITEM=1e9,MAX_ACTIONS=10000000,MAX_CYCLES=10000;
const int=(v,max)=>Number.isFinite(v)?Math.max(0,Math.min(max,Math.floor(v))):0;
const work=id=>WORKS.find(w=>w.id===id);

export function freshSkillWorks(){
 return {version:WORKS_VERSION,skills:Object.fromEntries(WORKS_SKILLS.map(s=>[s.id,{xp:0,actions:0,carry:0}])),
  items:{},tools:{},job:null,last:0,partial:{},lastMeal:0};
}
export function normalizeSkillWorks(raw){
 const out=freshSkillWorks();
 if(!raw||typeof raw!=='object')return out;
 for(const s of WORKS_SKILLS){const r=raw.skills?.[s.id];out.skills[s.id]={xp:int(r?.xp,xpForLevel(SKILL_CAP)),actions:int(r?.actions,MAX_ACTIONS),carry:int(r?.carry,9)};}
 for(const id of Object.keys(ITEMS)){const n=int(raw.items?.[id],MAX_ITEM);if(n)out.items[id]=n;}
 for(const s of WORKS_SKILLS){const t=raw.tools?.[s.id];if(t&&typeof t==='object')out.tools[s.id]={charges:int(t.charges,TOOL.charges),auto:t.auto===true};}
 const job=work(raw.job);
 if(job&&skillProgress(out.skills[job.skill]).level>=job.level){out.job=job.id;out.last=int(raw.last,Number.MAX_SAFE_INTEGER);}
 for(const w of WORKS){const p=int(raw.partial?.[w.id],w.ms-1);if(p)out.partial[w.id]=p;}
 out.lastMeal=int(raw.lastMeal,Number.MAX_SAFE_INTEGER);
 return out;
}
export const worksLevel=(works,skill)=>skillProgress(works.skills[skill]).level;
/** Firekeeping makes every workshop action quicker: 1% per 5 levels, up to 19%. */
export const firekeepingPercent=works=>Math.floor(worksLevel(works,'firekeeping')/5);
export function actionMs(works,activity){
 if(WORKS_SKILLS.find(s=>s.id===activity.skill).kind==='gather')return activity.ms;
 const cut=masteryProgress(works.skills[activity.skill]).craftPercent+firekeepingPercent(works);
 return Math.max(5000,Math.floor(activity.ms*(100-cut)/100));
}
export const toolXp=xp=>xp+Math.ceil(xp*TOOL.xpPercent/100);
export function have(works,external,item){return EXTERNAL.includes(item)?int(external[item],Number.MAX_SAFE_INTEGER):works.items[item]||0;}

/** Settle the active job up to `now`. `external` holds {stones,herbs,bones}.
 * Production stops when inputs run out; unfinished time is kept per activity. */
export function settleWorks(rawWorks,rawExternal,now,cap=OFFLINE_CAP_MS){
 if(!Number.isSafeInteger(now)||now<0)throw new TypeError('Invalid works timestamp.');
 const works=normalizeSkillWorks(rawWorks),external={stones:0,herbs:0,bones:0,...rawExternal};
 const result={works,external,cycles:0,xp:0,produced:{},consumed:{},toolsBought:0,stalled:false,activity:work(works.job)||null,capReached:false,nextMs:0,cyclePercent:0};
 const activity=result.activity;
 if(!activity){works.last=now;return result;}
 const skill={...works.skills[activity.skill]},items={...works.items},tools={...works.tools},partial={...works.partial};
 const ms=actionMs(works,activity),stamp=Math.min(now,works.last||now),elapsed=Math.max(0,now-stamp);
 const worked=Math.min(cap,elapsed)+(partial[activity.id]||0);
 let cycles=Math.min(MAX_CYCLES,Math.floor(worked/ms));
 const gather=WORKS_SKILLS.find(s=>s.id===activity.skill).kind==='gather';
 const count=id=>EXTERNAL.includes(id)?external[id]:items[id]||0;
 let done=0;
 for(;done<cycles;done++){
  const input=activity.input||{};
  if(Object.entries(input).some(([id,n])=>count(id)<n)){result.stalled=true;break;}
  for(const [id,n] of Object.entries(input)){if(EXTERNAL.includes(id))external[id]-=n;else items[id]-=n;result.consumed[id]=(result.consumed[id]||0)+n;}
  let tool=tools[activity.skill];
  if(tool&&!tool.charges&&tool.auto&&external.bones>=TOOL.cost&&skillProgress(skill).level>=TOOL.level){external.bones-=TOOL.cost;tool={...tool,charges:TOOL.charges};result.toolsBought++;}
  const using=Boolean(tool?.charges);
  const rank=masteryProgress(skill).rank;
  for(const [id,n] of Object.entries(activity.output)){
   let amount=n;
   if(gather){const units=n*(10+rank)+skill.carry;amount=Math.floor(units/10);skill.carry=units%10;}
   if(using)amount+=1;
   items[id]=Math.min(MAX_ITEM,(items[id]||0)+amount);result.produced[id]=(result.produced[id]||0)+amount;
  }
  if(using)tools[activity.skill]={...tool,charges:tool.charges-1};
  else if(tool)tools[activity.skill]=tool;
  const gained=using?toolXp(activity.xp):activity.xp;
  const before=skill.xp;skill.xp=Math.min(xpForLevel(SKILL_CAP),skill.xp+gained);result.xp+=skill.xp-before;
  skill.actions=Math.min(MAX_ACTIONS,skill.actions+1);
 }
 for(const id of Object.keys(items))if(!items[id])delete items[id];
 result.cycles=done;
 const remainder=result.stalled?0:worked-done*ms;
 if(remainder>0&&remainder<ms)partial[activity.id]=remainder;else delete partial[activity.id];
 result.capReached=elapsed>=cap;
 result.nextMs=result.stalled||result.capReached?0:ms-(remainder%ms);
 result.cyclePercent=result.capReached?100:result.stalled?0:(remainder%ms)/ms*100;
 result.works={...works,skills:{...works.skills,[activity.skill]:skill},items,tools,partial,last:now,job:result.stalled?null:works.job};
 return result;
}

// --- Web save wrappers ---------------------------------------------------------
const awayCap=save=>OFFLINE_CAP_MS+2*36e5*Math.min(6,(save.stage/1000|0));
const externalOf=save=>({stones:Math.max(0,save.idle?.stones||0),herbs:Math.max(0,save.idle?.herbs||0),bones:Math.max(0,save.bones||0)});
function applySettled(save,r){
 const credited=creditProduced(r.toolsBought?creditTool(save,r.activity.skill):save,r.produced);
 return {...credited,bones:r.external.bones,idle:{...save.idle,stones:r.external.stones,herbs:r.external.herbs},skillWorks:r.works};
}
export function worksPreview(save,now=Date.now()){return settleWorks(save.skillWorks,externalOf(save),now,awayCap(save));}
export function collectWorks(save,now=Date.now()){
 const r=worksPreview(save,now);
 if(!r.cycles&&!r.stalled)return {ok:false,reason:'No finished actions yet. Partial progress is kept.'};
 return {ok:true,preview:r,save:applySettled(save,r)};
}
export function startWorks(save,activityId,now=Date.now()){
 const target=work(activityId);
 if(!target)return {ok:false,reason:'Unknown activity.'};
 const r=worksPreview(save,now),works=r.works;
 if(works.job===activityId)return {ok:false,reason:'This activity is already running.'};
 const skill=WORKS_SKILLS.find(s=>s.id===target.skill);
 if(worksLevel(works,target.skill)<target.level)return {ok:false,reason:`Requires ${skill.name} level ${target.level}.`};
 const external=r.external;
 const missing=Object.entries(target.input||{}).find(([id,n])=>have(works,external,id)<n);
 if(missing)return {ok:false,reason:`Not enough ${itemName(missing[0])} to start ${target.name}.`};
 return {ok:true,preview:r,save:applySettled(save,{...r,works:{...works,job:target.id,last:now}})};
}
export function stopWorks(save,now=Date.now()){
 const r=worksPreview(save,now);
 if(!r.works.job&&!r.stalled)return {ok:false,reason:'The works crew is already resting.'};
 return {ok:true,preview:r,save:applySettled(save,{...r,works:{...r.works,job:null}})};
}
export const itemName=id=>id==='stones'?'Stone':id==='herbs'?'Herbs':ITEMS[id]?.name||id;
export function sellItem(save,item,quantity,now=Date.now()){
 if(!ITEMS[item]||!Number.isSafeInteger(quantity)||quantity<1)return {ok:false,reason:'Choose something to sell.'};
 const r=worksPreview(save,now),owned=r.works.items[item]||0;
 if(owned<quantity)return {ok:false,reason:`You only have ${owned} ${ITEMS[item].name}.`};
 const gained=ITEMS[item].sell*quantity,items={...r.works.items,[item]:owned-quantity};
 if(!items[item])delete items[item];
 const next=applySettled(save,{...r,works:{...r.works,items}});
 return {ok:true,gained,save:{...next,bones:next.bones+gained}};
}
export function buyTool(save,skill,now=Date.now()){
 if(!WORKS_SKILLS.some(s=>s.id===skill))return {ok:false,reason:'Unknown skill.'};
 const r=worksPreview(save,now);
 if(worksLevel(r.works,skill)<TOOL.level)return {ok:false,reason:`Reach level ${TOOL.level} to use the ${TOOL_NAMES[skill]}.`};
 if(r.external.bones<TOOL.cost)return {ok:false,reason:`The ${TOOL_NAMES[skill]} costs ${TOOL.cost} Bones.`};
 const current=r.works.tools[skill]||{charges:0,auto:false};
 if(current.charges>0)return {ok:false,reason:'Use up the current charges first.'};
 const works={...r.works,tools:{...r.works.tools,[skill]:{...current,charges:TOOL.charges}}};
 return {ok:true,save:creditTool(applySettled(save,{...r,works,external:{...r.external,bones:r.external.bones-TOOL.cost}}),skill)};
}
export function setToolAuto(save,skill,auto,now=Date.now()){
 if(!WORKS_SKILLS.some(s=>s.id===skill))return {ok:false,reason:'Unknown skill.'};
 const r=worksPreview(save,now),current=r.works.tools[skill]||{charges:0,auto:false};
 return {ok:true,save:applySettled(save,{...r,works:{...r.works,tools:{...r.works.tools,[skill]:{...current,auto:auto===true}}}})};
}
/** Give items to a townsperson. Finished work is collected first, so the crew never loses inputs it already used. */
export function handOver(save,item,quantity,now=Date.now()){
 if(!EXTERNAL.includes(item)&&!ITEMS[item]||!Number.isSafeInteger(quantity)||quantity<1)return {ok:false,reason:'Choose something to hand over.'};
 const r=worksPreview(save,now),owned=have(r.works,r.external,item);
 if(owned<quantity)return {ok:false,reason:`You only have ${owned} ${itemName(item)}.`};
 if(EXTERNAL.includes(item))return {ok:true,save:applySettled(save,{...r,external:{...r.external,[item]:r.external[item]-quantity}})};
 const items={...r.works.items,[item]:owned-quantity};if(!items[item])delete items[item];
 return {ok:true,save:applySettled(save,{...r,works:{...r.works,items}})};
}
/** Quest and job rewards. Running work is settled at the old level first. */
export function creditWorks(save,{xp={},items={}},now=Date.now()){
 const r=worksPreview(save,now),skills={...r.works.skills},stock={...r.works.items};
 for(const [id,amount] of Object.entries(xp))skills[id]={...skills[id],xp:Math.min(xpForLevel(SKILL_CAP),skills[id].xp+amount)};
 for(const [id,amount] of Object.entries(items))stock[id]=Math.min(MAX_ITEM,(stock[id]||0)+amount);
 return applySettled(save,{...r,works:{...r.works,skills,items:stock}});
}
export const mealReadyIn=(save,now=Date.now())=>Math.max(0,normalizeSkillWorks(save.skillWorks).lastMeal+MEAL_COOLDOWN_MS-now);
export function eatMeal(save,item,now=Date.now()){
 const meal=ITEMS[item]?.meal;
 if(!meal)return {ok:false,reason:'Choose a cooked meal.'};
 const r=worksPreview(save,now),owned=r.works.items[item]||0;
 if(!owned)return {ok:false,reason:`No ${ITEMS[item].name} left. Cook some first.`};
 if(mealReadyIn(save,now)>0)return {ok:false,reason:'Your crew is still full. Wait for the meal cooldown.'};
 const stamina=settleStamina(save.stamina,now),gained=Math.min(meal,STAMINA_CAP-stamina.value);
 if(!gained)return {ok:false,reason:'Stamina already full. The meal was kept.'};
 const items={...r.works.items,[item]:owned-1};if(!items[item])delete items[item];
 const next=applySettled(save,{...r,works:{...r.works,items,lastMeal:now}});
 const value=stamina.value+gained;
 return {ok:true,gained,save:{...next,stamina:{value,updatedAt:value===STAMINA_CAP?now:stamina.updatedAt}}};
}
