/** Local single-player skill progression. All rewards come from completed cycles.
 * Cloud accounts persist this state; they do not verify its economic history.
 */
export const SKILL_CAP=50;
export const IDLE_CAP_MS=8*60*60*1000;
export const SKILLS=[
 {id:'fossils',name:'Fossil Excavation',description:'Unearth the remains of the first giants.',icon:'Bone'},
 {id:'forage',name:'Foraging',description:'Follow the green paths and gather useful herbs.',icon:'Leaf'},
 {id:'stone',name:'Quarrying',description:'Work ancient stone into supplies for your outpost.',icon:'Pickaxe'},
 {id:'crafting',name:'Crafting',description:'Turn gathered materials into equipment and provisions.',icon:'Hammer'}
];
export const GATHERING=[
 {id:'fossil-quarry',skill:'fossils',name:'Fossil Quarry',level:1,amount:10,resource:'bones',ms:60000,xp:10,description:'Carefully brush the exposed bone beds.'},
 {id:'amber-bonebeds',skill:'fossils',name:'Amber Bonebeds',level:10,amount:15,resource:'bones',ms:60000,xp:15,description:'Excavate the remnants of a forest preserved in amber.'},
 {id:'titan-graveyard',skill:'fossils',name:'Titan Graveyard',level:25,amount:22,resource:'bones',ms:60000,xp:22,description:'Uncover the buried skeletons of prehistoric giants.'},
 {id:'forager-route',skill:'forage',name:'Forager’s Route',level:1,amount:1,resource:'herbs',ms:60000,xp:10,description:'Gather hardy leaves from a familiar woodland trail.'},
 {id:'fern-hollow',skill:'forage',name:'Fern Hollow',level:10,amount:2,resource:'herbs',ms:90000,xp:22,description:'Search a sheltered hollow for thick clusters of herbs.'},
 {id:'moonleaf-grove',skill:'forage',name:'Moonleaf Grove',level:25,amount:3,resource:'herbs',ms:90000,xp:32,description:'Harvest the rare growth beneath the ancient canopy.'},
 {id:'ancient-stone',skill:'stone',name:'Ancient Stone',level:1,amount:1,resource:'stones',ms:120000,xp:20,description:'Break usable stone from a weathered rock face.'},
 {id:'basalt-ridge',skill:'stone',name:'Basalt Ridge',level:10,amount:2,resource:'stones',ms:120000,xp:30,description:'Quarry the hard layers of a cooled lava flow.'},
 {id:'obsidian-cut',skill:'stone',name:'Obsidian Cut',level:25,amount:3,resource:'stones',ms:120000,xp:44,description:'Work deep seams with the precision of a master.'}
];
export const CRAFT_IDS=['field-tonic','bone-claws','stone-shell','fern-talisman','serrated-talons'];
export const MASTERY_TIERS=[
 {name:'Practised',actions:50,bonus:10,speed:5},
 {name:'Skilled',actions:250,bonus:20,speed:10},
 {name:'Master',actions:1000,bonus:30,speed:15}
];
export const xpForLevel=level=>25*level*(level-1);
const MAX_XP=xpForLevel(SKILL_CAP);
const safe=(value,max=1000000)=>Number.isFinite(Number(value))?Math.min(max,Math.max(0,Math.floor(Number(value)))):0;
const stamp=(value,fallback)=>Number.isFinite(Number(value))&&Number(value)>=0?Math.min(1e15,Number(value)):fallback;
const activityKeys=[...GATHERING.map(x=>x.id),...CRAFT_IDS];
export function skillLevel(xp){return Math.min(SKILL_CAP,Math.floor((1+Math.sqrt(1+4*safe(xp,MAX_XP)/25))/2));}
export function skillProgress(xp){
 xp=safe(xp,MAX_XP);const level=skillLevel(xp),floor=xpForLevel(level),next=xpForLevel(level+1);
 return {xp,level,max:level===SKILL_CAP,remaining:level===SKILL_CAP?0:next-xp,percent:level===SKILL_CAP?100:(xp-floor)/(next-floor)*100};
}
export function actionMastery(actions){return [...MASTERY_TIERS].reverse().find(t=>safe(actions)>=t.actions)||{name:'Novice',actions:0,bonus:0,speed:0};}
export function normalizeSkills(raw){
 const map=(keys,source,max)=>Object.fromEntries(keys.map(id=>[id,safe(source?.[id],max)]));
 return {version:1,xp:map(SKILLS.map(s=>s.id),raw?.xp,MAX_XP),actions:map(activityKeys,raw?.actions,1000000),
  progress:map(GATHERING.map(a=>a.id),raw?.progress,119999),remainders:map(GATHERING.map(a=>a.id),raw?.remainders,9),
  legacy:{bones:safe(raw?.legacy?.bones,4800),herbs:safe(raw?.legacy?.herbs,480),stones:safe(raw?.legacy?.stones,240)}};
}
export const freshSkills=()=>normalizeSkills(null);
export function activeGathering(save){
 const skills=normalizeSkills(save.skills);
 const selected=GATHERING.find(a=>a.id===save.idle?.activity);
 if(selected&&selected.skill===save.idle?.job&&skillLevel(skills.xp[selected.skill])>=selected.level)return selected;
 return GATHERING.find(a=>a.skill===save.idle?.job&&a.level===1)||GATHERING[0];
}
/** Keep unclaimed pre-update supplies, but start XP from the migration time. */
export function restoreCamp(raw,idle,now=Date.now()){
 const skills=normalizeSkills(raw),job=['fossils','forage','stone'].includes(idle?.job)?idle.job:'fossils';
 let last=Math.min(now,stamp(idle?.last,now));
 let activity=activeGathering({skills,idle:{...idle,job}});
 if(!raw||raw.version!==1){
  activity=GATHERING.find(a=>a.skill===job&&a.level===1);
  const elapsed=Math.min(IDLE_CAP_MS,Math.max(0,now-last)),cycles=Math.floor(elapsed/activity.ms);
  skills.legacy[activity.resource]=cycles*activity.amount;
  last=now-elapsed%activity.ms;
 }
 // A paused fraction is always shorter than its own action and cannot be replayed.
 for(const a of GATHERING)skills.progress[a.id]=Math.min(a.ms-1,skills.progress[a.id]);
 skills.progress[activity.id]=0;
 return {skills,idle:{job,activity:activity.id,last}};
}
export function previewGathering(save,now=Date.now()){
 const skills=normalizeSkills(save.skills),activity=activeGathering(save);
 const last=Math.min(now,stamp(save.idle?.last,now));
 const elapsed=Math.max(0,now-last),window=Math.min(IDLE_CAP_MS,elapsed);
 const cycles=Math.floor(window/activity.ms),partial=window%activity.ms;
 let units=0,count=skills.actions[activity.id],rem=skills.remainders[activity.id];
 for(let i=0;i<cycles;i++){
  const tenth=activity.amount*(10+actionMastery(count).bonus/10)+rem;
  units+=Math.floor(tenth/10);rem=tenth%10;count=Math.min(1000000,count+1);
 }
 const reward={...skills.legacy};reward[activity.resource]+=units;
 const xpGain=Math.min(MAX_XP-skills.xp[activity.skill],activity.xp*cycles);
 return {activity,cycles,partial,count,remainder:rem,xpGain,reward,
  ...reward,minutes:Math.floor(window/60000),capReached:elapsed>=IDLE_CAP_MS,
  cycle:elapsed>=IDLE_CAP_MS?100:partial/activity.ms*100,nextYield:elapsed>=IDLE_CAP_MS?0:activity.ms-partial,
  nextLast:elapsed>=IDLE_CAP_MS?now-partial:last+cycles*activity.ms,
  hasRewards:cycles>0||Object.values(reward).some(n=>n>0)};
}
export function collectGathering(save,now=Date.now()){
 const q=previewGathering(save,now);
 if(!q.hasRewards)return {ok:false,reason:'No completed gathering actions yet. Your partial progress is safe.'};
 const skills=normalizeSkills(save.skills);
 skills.xp[q.activity.skill]+=q.xpGain;skills.actions[q.activity.id]=q.count;skills.remainders[q.activity.id]=q.remainder;
 skills.legacy={bones:0,herbs:0,stones:0};
 return {ok:true,...q,save:{...save,bones:save.bones+q.bones,skills,
  idle:{...save.idle,activity:q.activity.id,job:q.activity.skill,last:q.nextLast,herbs:(save.idle.herbs||0)+q.herbs,stones:(save.idle.stones||0)+q.stones}}};
}
export function switchGathering(save,id,now=Date.now()){
 const target=GATHERING.find(a=>a.id===id);
 if(!target)return {ok:false,reason:'Unknown gathering location.'};
 const q=previewGathering(save,now),collected=collectGathering(save,now),current=collected.ok?collected.save:save;
 const skills=normalizeSkills(current.skills);
 if(skillLevel(skills.xp[target.skill])<target.level)return {ok:false,reason:`Requires ${SKILLS.find(s=>s.id===target.skill).name} level ${target.level}.`};
 if(target.id===q.activity.id)return {ok:false,reason:'Your gathering team is already working here.'};
 skills.progress[q.activity.id]=q.partial;
 const partial=Math.min(target.ms-1,skills.progress[target.id]);skills.progress[target.id]=0;
 return {ok:true,reward:q.reward,xpGain:q.xpGain,save:{...current,skills,idle:{...current.idle,job:target.skill,activity:target.id,last:now-partial}}};
}
export function awardSkill(skills,skill,action,count,xpEach){
 const next=normalizeSkills(skills);
 if(!SKILLS.some(s=>s.id===skill)||!activityKeys.includes(action)||!Number.isSafeInteger(count)||count<1)return next;
 next.xp[skill]=Math.min(MAX_XP,next.xp[skill]+count*xpEach);
 next.actions[action]=Math.min(1000000,next.actions[action]+count);return next;
}
