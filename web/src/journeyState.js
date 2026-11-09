/** Permanent, single-player goals. Pure previews never pay rewards.
 * This derives progress from existing records; cloud saves persist, not verify, it.
 */
import {growthPercent,isPrimeActive} from './growth.js';
import {SKILLS,skillProgress} from './campSkills.js';
import {equipmentSetBonuses,gearDefinition} from './equipmentCatalog.js';

import {progressionStats} from './progressionStats.js';
import {HABITATS} from './sanctuaryHabitats.js';
export const JOURNEY_RULES=[["first-trail","stages",10,150,0,0],["beyond-canopy","stages",50,450,1,0],["long-road","stages",250,1200,2,0],["expedition-veteran","stages",1000,3000,5,3],["horizon-seeker","stages",5000,8000,10,6],["wildlands-legend","stages",10000,15000,15,10],["new-faces","species",5,200,0,0],["sanctuary-keeper","species",15,650,1,0],["living-collection","species",30,1500,3,0],["fully-grown","adults",1,400,1,0],["grown-pack","adults",3,1000,3,0],["first-hatchling","offspring",1,500,1,0],["field-apprentice","gathered",50,200,0,0],["steady-hands","gathered",250,600,1,0],["seasoned-gatherer","gathered",1000,1500,3,0],["skill-ten","highestSkill",10,400,1,0],["skill-twenty-five","highestSkill",25,1200,3,0],["skill-fifty","highestSkill",50,3000,5,3],["first-order","crafted",1,100,0,0],["working-workshop","crafted",10,350,1,0],["outpost-supplier","crafted",50,1200,3,0],["honed-gear","gearLevel",5,400,1,0],["masterwork","gearLevel",10,1200,3,0],["careful-keeper","lockedGear",3,150,0,0],["battle-tested","wins",100,800,2,0],["dungeon-delver","dungeons",5,1000,2,2],["titan-slayer","titans",1,800,2,2],["titan-tracker","titans",5,2200,4,5],["anomaly-ally","hybrids",1,1500,3,3],["complete-set","completeSets",1,1500,3,3],["legacy-two-expeditions","stages",2000,4000,8,4],["legacy-thousand-wins","wins",1000,3000,6,3],["legacy-rift-ten","riftBest",10,1500,3,2],["mastery-first-tracker","masteryField",1,250,1,0],["mastery-three-veterans","masteryVeterans",3,1500,3,2],["mastery-first-legend","masteryLegends",1,3000,6,3],["habitat-first-decoration","decoratedHabitats",1,350,1,0],["habitat-three-decorations","decoratedHabitats",3,1000,2,1],["habitat-all-decorations","decoratedHabitats",5,2000,4,2],["lineage-five-hatches","totalHatched",5,1500,3,1],["lineage-third-generation","lineageGeneration",3,2000,4,2],["lineage-twenty-hatches","totalHatched",20,4000,8,4],["collection-fifty-species","species",50,2500,5,3],["collection-hundred-species","species",100,6000,10,6],["collection-six-hybrids","hybrids",6,6000,12,6]].map(([id,metric,target,bones,essence,shards])=>({id,metric,target,reward:{bones,essence,shards}}));
const known=new Set(JOURNEY_RULES.map(g=>g.id));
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
 return {...progressionStats(save,HABITATS),stages,wins:finite(save?.wins),species:new Set(creatures.map(d=>d.speciesId||d.id)).size,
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
export function journeyStateView(save){
 const journal=normalizeJourney(save?.journey),stats=journeyStats(save);
 const goals=JOURNEY_RULES.map(g=>{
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
 const view=journeyStateView(save),earned=view.goals.filter(g=>g.earned).map(g=>g.id);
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
 if(!Array.isArray(ids)||!ids.length||ids.length>JOURNEY_RULES.length||ids.some(id=>!known.has(id)))return {ok:false,reason:'Choose valid journey rewards.'};
 const current=observeJourney(save),view=journeyStateView(current),chosen=[...new Set(ids)].map(id=>view.goals.find(g=>g.id===id));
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
