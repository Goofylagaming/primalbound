/** Permanent, single-player goals. Pure previews never pay rewards.
 * This derives progress from existing records; cloud saves persist, not verify, it.
 */
import {growthPercent,isPrimeActive} from './growth.js';
import {SKILLS,skillProgress} from './campSkills.js';
import {equipmentSetBonuses,gearDefinition} from './equipmentCatalog.js';

export const JOURNEY_CHAPTERS=[
 {id:'frontier',name:'Into the Wilds',icon:'Compass',description:'Make your mark across all ten expeditions.'},
 {id:'sanctuary',name:'A Living Sanctuary',icon:'PawPrint',description:'Collect, raise and hatch your prehistoric companions.'},
 {id:'fieldwork',name:'Life at the Outpost',icon:'Pickaxe',description:'Turn patient fieldwork into lasting expertise.'},
 {id:'workshop',name:'Tools of the Trade',icon:'Hammer',description:'Craft provisions and care for the equipment you keep.'},
 {id:'guardians',name:'Against the Ancients',icon:'Shield',description:'Prepare your pack for the wilds’ greatest challenges.'}
];
const goal=(id,chapter,name,metric,target,description,activity,bones,essence=0,shards=0)=>
 ({id,chapter,name,metric,target,description,activity,reward:{bones,essence,shards}});
export const JOURNEY_GOALS=[
 goal('first-trail','frontier','First Trail','stages',10,'Clear 10 campaign stages.','world',150),
 goal('beyond-canopy','frontier','Beyond the Canopy','stages',50,'Clear the first 50 campaign stages.','world',450,1),
 goal('long-road','frontier','The Long Road','stages',250,'Clear 250 campaign stages.','world',1200,2),
 goal('expedition-veteran','frontier','Expedition Veteran','stages',1000,'Complete the first 1,000-stage expedition.','world',3000,5,3),
 goal('horizon-seeker','frontier','Horizon Seeker','stages',5000,'Clear five full expeditions.','world',8000,10,6),
 goal('wildlands-legend','frontier','Wildlands Legend','stages',10000,'Clear every stage across all ten expeditions.','world',15000,15,10),
 goal('new-faces','sanctuary','New Faces','species',5,'Own five different species; hatchlings of the same species count once.','roster',200),
 goal('sanctuary-keeper','sanctuary','Sanctuary Keeper','species',15,'Own 15 different species.','roster',650,1),
 goal('living-collection','sanctuary','A Living Collection','species',30,'Own 30 different species.','roster',1500,3),
 goal('fully-grown','sanctuary','Room to Grow','adults',1,'Raise an owned creature to 100% growth.','growth',400,1),
 goal('grown-pack','sanctuary','A Grown Pack','adults',3,'Raise three owned creatures to 100% growth.','growth',1000,3),
 goal('first-hatchling','sanctuary','A New Beginning','offspring',1,'Hatch and collect your first offspring.','hatchery',500,1),
 goal('field-apprentice','fieldwork','Field Apprentice','gathered',50,'Collect 50 completed gathering actions across your skills.','camp',200),
 goal('steady-hands','fieldwork','Steady Hands','gathered',250,'Collect 250 completed gathering actions.','camp',600,1),
 goal('seasoned-gatherer','fieldwork','Seasoned Gatherer','gathered',1000,'Collect 1,000 completed gathering actions.','camp',1500,3),
 goal('skill-ten','fieldwork','Know Your Craft','highestSkill',10,'Reach level 10 in any Outpost skill.','camp',400,1),
 goal('skill-twenty-five','fieldwork','Outpost Specialist','highestSkill',25,'Reach level 25 in any Outpost skill.','camp',1200,3),
 goal('skill-fifty','fieldwork','Master of the Outpost','highestSkill',50,'Reach level 50 in any Outpost skill.','camp',3000,5,3),
 goal('first-order','workshop','Made by Hand','crafted',1,'Complete and collect one crafted item.','camp',100),
 goal('working-workshop','workshop','A Working Workshop','crafted',10,'Collect 10 crafted items or upgrade units.','camp',350,1),
 goal('outpost-supplier','workshop','Outpost Supplier','crafted',50,'Collect 50 crafted items or upgrade units.','camp',1200,3),
 goal('honed-gear','workshop','A Sharper Edge','gearLevel',5,'Keep an equipment item upgraded to level 5.','equipment',400,1),
 goal('masterwork','workshop','Masterwork','gearLevel',10,'Keep an equipment item upgraded to level 10.','equipment',1200,3),
 goal('careful-keeper','workshop','Careful Keeper','lockedGear',3,'Protect three different equipment items with gear locks.','equipment',150),
 goal('battle-tested','guardians','Battle Tested','wins',100,'Win 100 campaign encounters; cleared-stage sweeps count.','world',800,2),
 goal('dungeon-delver','guardians','Dungeon Delver','dungeons',5,'Record five successful dungeon clears.','dungeons',1000,2,2),
 goal('titan-slayer','guardians','Titan Slayer','titans',1,'Defeat your first distinct biome Titan.','hunts',800,2,2),
 goal('titan-tracker','guardians','Titan Tracker','titans',5,'Defeat Titans in five different biomes.','hunts',2200,4,5),
 goal('anomaly-ally','guardians','An Unlikely Ally','hybrids',1,'Own a playable hybrid evolved through the DNA Lab.','genetics',1500,3,3),
 goal('complete-set','guardians','The Whole Set','completeSets',1,'Equip a full three-piece set on one owned creature.','equipment',1500,3,3)
];
const known=new Set(JOURNEY_GOALS.map(g=>g.id));
const finite=(n,cap=10000000)=>Number.isFinite(n)?Math.min(cap,Math.max(0,Math.floor(n))):0;
const cleanIds=raw=>Array.isArray(raw)?[...new Set(raw.filter(id=>typeof id==='string'&&known.has(id)))]:[];
export function normalizeJourney(raw){
 const claimed=cleanIds(raw?.claimed),earned=cleanIds([...(Array.isArray(raw?.earned)?raw.earned:[]),...claimed]);
 return {version:1,earned,claimed,pinned:known.has(raw?.pinned)&&!claimed.includes(raw.pinned)?raw.pinned:null};
}
export const freshJourney=()=>normalizeJourney(null);
export function journeyStats(save){
 const owned=(Array.isArray(save?.dinos)?save.dinos:[]).filter(d=>d?.owned===true);
 const unique=new Map(owned.filter(d=>typeof d.id==='string').map(d=>[d.id,d]));
 const creatures=[...unique.values()];
 const skills=SKILLS.map(s=>skillProgress(save?.campSkills?.skills?.[s.id]));
 const gear=(Array.isArray(save?.inventory?.items)?save.inventory.items:[]).filter(i=>i&&typeof i.uid==='string'&&gearDefinition(i.baseId));
 const inventory=[...new Map(gear.map(i=>[i.uid,i])).values()];
 const stages=Number.isFinite(save?.stage)?finite(save.stage-1,10000):0;
 return {stages,wins:finite(save?.wins),species:new Set(creatures.map(d=>d.speciesId||d.id)).size,
  adults:creatures.filter(d=>growthPercent(d)>=100).length,
  offspring:creatures.filter(d=>d.id.startsWith('bred-')&&typeof d.speciesId==='string').length,
  prime:creatures.filter(isPrimeActive).length,
  gathered:skills.slice(0,3).reduce((sum,s)=>sum+s.actions,0),
  crafted:skills[3].actions,highestSkill:Math.max(1,...skills.map(s=>s.level)),
  gearLevel:Math.max(0,...inventory.map(i=>finite(i.level,10))),
  lockedGear:inventory.filter(i=>i.locked===true).length,
  dungeons:Object.values(save?.dungeons?.clears||{}).reduce((sum,n)=>sum+finite(n),0),
  titans:Object.values(save?.titans?.clears||{}).filter(n=>Number.isFinite(n)&&n>0).length,
  hybrids:new Set(creatures.filter(d=>(d.speciesId||d.id).startsWith('hybrid-')).map(d=>d.speciesId||d.id)).size,
  completeSets:creatures.filter(d=>equipmentSetBonuses(d.id,save?.inventory).sets.some(s=>s.count===3)).length};
}
export function journeyView(save){
 const journal=normalizeJourney(save?.journey),stats=journeyStats(save);
 const goals=JOURNEY_GOALS.map(g=>{
  const value=Math.min(g.target,finite(stats[g.metric])),claimed=journal.claimed.includes(g.id);
  const earned=journal.earned.includes(g.id)||value>=g.target;
  return {...g,value,earned,claimed,ready:earned&&!claimed,pinned:journal.pinned===g.id,percent:earned?100:value/g.target*100};
 });
 const ready=goals.filter(g=>g.ready),complete=goals.filter(g=>g.earned).length;
 const nearest=goals.filter(g=>!g.earned).sort((a,b)=>b.percent-a.percent)[0]||null;
 return {journal,stats,goals,ready,complete,total:goals.length,
  focus:goals.find(g=>g.pinned)||ready[0]||nearest,
  reward:ready.reduce((r,g)=>({bones:r.bones+g.reward.bones,essence:r.essence+g.reward.essence,shards:r.shards+g.reward.shards}),{bones:0,essence:0,shards:0})};
}
/** Call on save transitions, not on a timer: achieved goals stay earned. */
export function observeJourney(save){
 if(!save||typeof save!=='object')return save;
 const view=journeyView(save),earned=view.goals.filter(g=>g.earned).map(g=>g.id);
 const next={...view.journal,earned};
 const old=save.journey;
 if(old?.version===1&&old.pinned===next.pinned&&Array.isArray(old.earned)&&Array.isArray(old.claimed)&&
    old.earned.length===next.earned.length&&old.earned.every((v,i)=>v===next.earned[i])&&
    old.claimed.length===next.claimed.length&&old.claimed.every((v,i)=>v===next.claimed[i]))return save;
 return {...save,journey:next};
}
export function pinJourney(save,id){
 if(id!==null&&!known.has(id))return {ok:false,reason:'Unknown journey milestone.'};
 const current=observeJourney(save),journal=normalizeJourney(current.journey);
 if(id&&journal.claimed.includes(id))return {ok:false,reason:'This milestone is already claimed.'};
 return {ok:true,save:{...current,journey:{...journal,pinned:id}}};
}
/** Explicit selections are validated against the latest save and paid atomically. */
export function claimJourney(save,selection){
 const ids=typeof selection==='string'?[selection]:selection;
 if(!Array.isArray(ids)||!ids.length||ids.length>JOURNEY_GOALS.length||ids.some(id=>!known.has(id)))return {ok:false,reason:'Choose valid journey rewards.'};
 const current=observeJourney(save),view=journeyView(current),chosen=[...new Set(ids)].map(id=>view.goals.find(g=>g.id===id));
 if(chosen.some(g=>g.claimed))return {ok:false,reason:'A selected journey reward was already claimed. Nothing changed.'};
 if(chosen.some(g=>!g.earned))return {ok:false,reason:'A selected milestone is not complete. Nothing changed.'};
 const reward=chosen.reduce((r,g)=>({bones:r.bones+g.reward.bones,essence:r.essence+g.reward.essence,shards:r.shards+g.reward.shards}),{bones:0,essence:0,shards:0});
 for(const key of ['bones','essence','shards']){
  const balance=current[key]??0;
  if(!Number.isFinite(balance)||balance<0||balance+reward[key]>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'Invalid resource balance. Nothing changed.'};
 }
 const claimed=[...view.journal.claimed,...chosen.map(g=>g.id)];
 return {ok:true,count:chosen.length,reward,save:{...current,bones:(current.bones??0)+reward.bones,
  essence:(current.essence??0)+reward.essence,shards:(current.shards??0)+reward.shards,
  journey:{...view.journal,claimed,pinned:claimed.includes(view.journal.pinned)?null:view.journal.pinned}}};
}
