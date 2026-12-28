import {biomes,encounters} from './game.js';
import {growthPercent} from './growth.js';
import {skillProgress} from './campSkills.js';
import {normalizeQuests} from './questState.js';
import {normalizeWorld} from './worldState.js';

/** Five chained quests per biome, built from one template, plus hand-written landmark quests. */
const STEPS=[
 {key:'scout',name:'Scout the {biome}',metric:'wins',target:10,pay:10,text:'Win 10 battles in the {biome}.'},
 {key:'trail',name:'Find the trail',metric:'cleared',target:25,pay:20,text:'Clear 25 stages of the {biome}.'},
 {key:'warden',name:'Face the Warden',metric:'titan',target:1,pay:0,essence:2,text:'Defeat a Titan of the {biome}.'},
 {key:'hunter',name:'Seasoned hunter',metric:'wins',target:100,pay:40,text:'Win 100 battles in the {biome}.'},
 {key:'master',name:'Master of the {biome}',metric:'cleared',target:250,pay:80,text:'Clear 250 stages of the {biome}.',finale:true}
];
const fill=(text,biome)=>text.replaceAll('{biome}',biome);
const globals=biomes.map((_,index)=>encounters.filter(e=>e.biome===index).map(e=>e.global));

export const BANNERS={
 'banner-trailblazer':{name:"Trailblazer's Flag",color:'#d98e4a'},
 'banner-tracker':{name:'Hunter’s Standard',color:'#7fb069'},
 'banner-beastcaller':{name:'Beastcaller Pennant',color:'#6aa5c8'},
 'banner-legend':{name:'Banner of the Wilds',color:'#e0c46a'},
 ...Object.fromEntries(biomes.map(b=>['banner-'+b.id,{name:b.name+' Banner',color:`hsl(${(biomes.indexOf(b)*47)%360} 55% 58%)`}]))
};
const LANDMARKS=[
 {id:'landmark-first-blood',name:'First Blood',text:'Win your first campaign battle.',metric:'wins',target:1,reward:{bones:100},title:'Newcomer'},
 {id:'landmark-pack-leader',name:'Pack Leader',text:'Recruit 6 companions.',metric:'owned',target:6,reward:{bones:500},title:'Pack Leader'},
 {id:'landmark-fully-grown',name:'Fully Grown',text:'Raise a companion to 100% growth.',metric:'grown',target:1,reward:{bones:2000},title:'Beastmaster'},
 {id:'landmark-prime-call',name:'Prime Awakening',text:'Awaken a companion to Prime.',metric:'prime',target:1,reward:{essence:5},title:'Primal Caller'},
 {id:'landmark-quarry-pride',name:'Gatherer’s Pride',text:'Reach level 25 in a gathering skill.',metric:'gatherer',target:25,reward:{bones:1500},title:'Quarry Master'},
 {id:'landmark-trail-eyes',name:'Eyes on the Trail',text:'Reach Tracking level 25.',metric:'tracking',target:25,reward:{bones:3000},title:'Tracker'},
 {id:'landmark-bond-wilds',name:'Bond of the Wilds',text:'Reach Beastcraft level 25.',metric:'beastcraft',target:25,reward:{bones:3000},title:'Beastcaller'},
 {id:'landmark-master-tracker',name:'Master Tracker',text:'Reach Tracking level 75.',metric:'tracking',target:75,reward:{essence:5},banner:'banner-tracker'},
 {id:'landmark-master-beastcaller',name:'Master Beastcaller',text:'Reach Beastcraft level 75.',metric:'beastcraft',target:75,reward:{essence:5},banner:'banner-beastcaller'},
 {id:'landmark-trailblazer',name:'Trailblazer',text:'Clear 1,000 campaign stages.',metric:'stages',target:1000,reward:{bones:10000},banner:'banner-trailblazer'},
 {id:'landmark-legend',name:'Legend of the Wilds',text:'Complete every biome chain.',metric:'chains',target:20,reward:{essence:20},title:'Legend of the Wilds',banner:'banner-legend'},
 {id:'landmark-primordial',name:'Primordial',text:'Clear all 10,000 campaign stages.',metric:'stages',target:10000,reward:{essence:50},title:'Primordial'}
];

export const QUEST_CHAINS=biomes.map((biome,index)=>{
 const base=encounters[globals[index][0]-1].reward;
 return {id:'biome-'+biome.id,biome:biome.id,name:biome.name,quests:STEPS.map((step,order)=>({
  id:`${biome.id}-${step.key}`,chain:'biome-'+biome.id,order,name:fill(step.name,biome.name),text:fill(step.text,biome.name),
  metric:step.metric,target:step.target,biome:biome.id,biomeIndex:index,
  reward:{bones:base*step.pay,essence:step.essence||0},
  ...(step.finale?{title:biome.name+' Warden',banner:'banner-'+biome.id}:{})
 }))};
});
export const QUESTS=[...QUEST_CHAINS.flatMap(c=>c.quests),...LANDMARKS.map(q=>({...q,chain:'landmarks',order:0}))];
const byId=new Map(QUESTS.map(q=>[q.id,q]));
export const questById=id=>byId.get(id)||null;

const GATHER=['fossils','forage','stone'];
export function questMetric(save,quest,claimedIds){
 const biomeId=quest.biome,skill=id=>skillProgress(save.campSkills?.skills?.[id]).level;
 switch(quest.metric){
  case 'wins':return biomeId?Number(save.mastery?.[biomeId]?.wins)||0:Number(save.wins)||0;
  case 'cleared':return globals[quest.biomeIndex].filter(g=>g<save.stage).length;
  case 'titan':return Number(save.titans?.clears?.[biomeId])||0;
  case 'owned':return (save.dinos||[]).filter(d=>d.owned).length;
  case 'grown':return (save.dinos||[]).filter(d=>d.owned&&growthPercent(d)>=100).length;
  case 'prime':return (save.dinos||[]).filter(d=>d.owned&&d.prime).length;
  case 'gatherer':return Math.max(...GATHER.map(skill));
  case 'tracking':case 'beastcraft':return skill(quest.metric);
  case 'stages':return Math.max(0,(Number(save.stage)||1)-1);
  case 'chains':return QUEST_CHAINS.filter(c=>c.quests.every(q=>claimedIds.has(q.id))).length;
  default:return 0;
 }
}
/** Titles from World's quests. They are worn the same way as the ones above. */
const WORLD_TITLES={'one-of-mosswatch':'Warden of the Verdant','your-own-cup':'Warden of the Ashes','the-dry-seat':'Warden of Three Lands','three-doors':'Keeper of Three Doors'};
/** Status of one quest: claimed, ready, active (the chain's current step), or locked behind an earlier step. */
export function questView(save){
 const quests=normalizeQuests(save.quests),claimed=new Set(quests.claimed);
 const rows=QUESTS.map(q=>{
  const have=Math.min(q.target,questMetric(save,q,claimed)),done=have>=q.target;
  const previous=q.order>0?QUEST_CHAINS.find(c=>c.id===q.chain).quests[q.order-1]:null;
  const open=!previous||claimed.has(previous.id);
  return {...q,have,done,claimed:claimed.has(q.id),open,status:claimed.has(q.id)?'claimed':!open?'locked':done?'ready':'active'};
 });
 const titles=[...rows.filter(q=>q.claimed&&q.title).map(q=>({id:q.id,name:q.title})),...normalizeWorld(save.world).done.filter(id=>WORLD_TITLES[id]).map(id=>({id,name:WORLD_TITLES[id]}))],banners=[...new Set(rows.filter(q=>q.claimed&&q.banner).map(q=>q.banner))];
 return {rows,claimed,titles,banners,title:titles.find(x=>x.id===quests.title)||null,banner:banners.includes(quests.banner)?quests.banner:null};
}
export function claimQuest(save,id){
 const quest=questById(id);
 if(!quest)return {ok:false,reason:'Choose a valid quest.'};
 const row=questView(save).rows.find(q=>q.id===id);
 if(row.claimed)return {ok:false,reason:'This quest reward was already claimed. Nothing changed.'};
 if(!row.open)return {ok:false,reason:'Finish the earlier quest in this chain first.'};
 if(!row.done)return {ok:false,reason:'This quest is not complete yet. Nothing changed.'};
 const reward={bones:quest.reward.bones||0,essence:quest.reward.essence||0};
 for(const key of ['bones','essence'])if(!Number.isFinite(save[key])||save[key]+reward[key]>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'Invalid resource balance. Nothing changed.'};
 const current=normalizeQuests(save.quests);
 return {ok:true,reward,quest,save:{...save,bones:save.bones+reward.bones,essence:save.essence+reward.essence,
  quests:{...current,claimed:[...current.claimed,id],title:current.title||(quest.title?quest.id:null),banner:current.banner||quest.banner||null}}};
}
export function equipQuestCosmetic(save,kind,value){
 const view=questView(save),current=normalizeQuests(save.quests);
 if(kind!=='title'&&kind!=='banner')return {ok:false,reason:'Choose a title or banner.'};
 const owned=kind==='title'?view.titles:view.banners;
 if(value!==null&&!(kind==='title'?owned.some(x=>x.id===value):owned.includes(value)))return {ok:false,reason:'Earn this reward first.'};
 return {ok:true,save:{...save,quests:{...current,[kind]:value}}};
}
