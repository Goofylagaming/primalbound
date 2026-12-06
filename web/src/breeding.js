import {recessiveForecast,inheritedRecessives} from './recessiveGenetics.js';
import {savedRecessiveGenome,recessiveBonuses} from './recessiveState.js';
import {sanctuaryCareReduction} from './sanctuaryHabitats.js';
import {savedRetirement} from './retirementState.js';
import {hatchlingPattern,inheritedPattern,savedPattern} from './hatchlingPatterns.js';
import {nurseryReduction} from "./facilityState.js";
import {missionAwayIds} from "./missionState.js";
/**
 * Breeding & Hatchery: locally saved single-player system.
 * Baby creatures are independently growable, trainable, equipable and battle-ready.
 * Parent eligibility uses growth milestones; breeding itself never sells in-game currency.
 */
export const HATCHERY_EGG_CAP=2;
export const HATCHERY_OFFSPRING_CAP=20;
export const BREED_GROWTH=25;
export const BREED_COST_BONES=1400;
export const BREED_COST_HERBS=3;
export const BREED_COOLDOWN_MS=6*60*60*1000;
export const INCUBATION_MS=45*60*1000;
export const GENES=[
 {id:"apex",name:"Apex Instinct",description:"+8% attack",attack:.08,hp:0},
 {id:"shell",name:"Ancient Hide",description:"+10% health",attack:0,hp:.10},
 {id:"adapt",name:"Adaptive Nature",description:"+4% attack and health",attack:.04,hp:.04}
];
const isUid=id=>typeof id==="string"&&id.startsWith("bred-")&&id.length<=100;
const validEggId=id=>typeof id==="string"&&id.startsWith("egg-")&&id.length<=100;
const clamp=(value,limit)=>Math.min(limit,Math.max(0,Number.isFinite(Number(value))?Math.floor(Number(value)):0));
const ids=new Set(GENES.map(x=>x.id));
const newId=prefix=>prefix+(typeof globalThis.crypto?.randomUUID==="function"?globalThis.crypto.randomUUID():Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,14));
export function speciesIdOf(dino){return dino?.speciesId||dino?.id;}
/** Return the same weighted gene entries used by the breeding outcome forecast. */
export function heritableGenePool(dino,speciesCatalog){
 if(Array.isArray(dino?.genes)&&dino.genes.length)return dino.genes;
 const diet=speciesCatalog.find(s=>s.id===speciesIdOf(dino))?.diet;
 return [diet==="Herbivore"?"shell":diet==="Carnivore"?"apex":"adapt"];
}
export function heritableGeneOdds(dino,speciesCatalog){
 const counts=new Map(),pool=heritableGenePool(dino,speciesCatalog);
 for(const id of pool)counts.set(id,(counts.get(id)||0)+1);
 return [...counts].map(([id,count])=>({id,chance:count/pool.length}));
}
export function heritableGeneDetails(dino,speciesCatalog){
 return heritableGeneOdds(dino,speciesCatalog).map(({id,chance})=>{
  const gene=GENES.find(entry=>entry.id===id);
  return {id,chance,name:gene?.name||"Ancient Gene",description:gene?.description||"Effect not recorded"};
 });
}
function ancestorDistances(dino,byId){
 const distances=new Map([[dino.id,0]]),queue=[dino];
 while(queue.length){
  const current=queue.shift(),depth=distances.get(current.id);
  if(depth>=2)continue;
  for(const parentId of Array.isArray(current.parents)?current.parents:[]){
   if(typeof parentId!=="string"||!parentId)continue;
   const nextDepth=depth+1,previous=distances.get(parentId);
   if(previous!==undefined&&previous<=nextDepth)continue;
   distances.set(parentId,nextDepth);
   const parent=byId.get(parentId);
   if(parent)queue.push(parent);
  }
 }
 return distances;
}
/** List recorded ancestors shared within the existing two-generation breeding limit. */
export function sharedBreedingAncestors(roster,first,second){
 if(!first?.id||!second?.id||first.id===second.id)return [];
 const byId=new Map((Array.isArray(roster)?roster:[]).filter(d=>d?.id).map(d=>[d.id,d]));
 const firstAncestors=ancestorDistances(first,byId),secondAncestors=ancestorDistances(second,byId);
 return [...firstAncestors].flatMap(([ancestor,firstDepth])=>{
  const secondDepth=secondAncestors.get(ancestor);
   if(secondDepth===undefined||firstDepth+secondDepth>4)return [];
   return [{id:ancestor,dino:byId.get(ancestor)||null,firstDepth,secondDepth}];
  }).sort((a,b)=>a.firstDepth+a.secondDepth-(b.firstDepth+b.secondDepth)||a.id.localeCompare(b.id));
}
/** Block pairings that share a parent or grandparent in the saved lineage. */
export function areCloseBreedingRelatives(roster,first,second){
 return sharedBreedingAncestors(roster,first,second).length>0;
}
export function geneBonuses(dino){
 const inherited=recessiveBonuses(dino);
 const genes=Array.isArray(dino?.genes)?dino.genes:[];
 return genes.reduce((acc,geneId)=>{
  const g=GENES.find(x=>x.id===geneId);
  if(g){acc.attack+=g.attack;acc.hp+=g.hp;}
  return acc;
 },{attack:1+inherited.attack,hp:1+inherited.hp});
}
export const freshHatchery=()=>({eggs:[],cooldowns:{},totalHatched:0,favorites:[]});
export function normalizeHatchery(raw,validDinoIds){
 const base=freshHatchery();
 if(!raw||typeof raw!=="object")return base;
 const seen=new Set();
 const eggs=(Array.isArray(raw.eggs)?raw.eggs:[]).filter(egg=>{
  if(!egg||!validEggId(egg.id)||seen.has(egg.id)||!validDinoIds.has(egg.parentA)||!validDinoIds.has(egg.parentB)||egg.parentA===egg.parentB)return false;
  seen.add(egg.id);return true;
 }).slice(0,HATCHERY_EGG_CAP).map(egg=>({
   id:egg.id,parentA:egg.parentA,parentB:egg.parentB,...savedRecessiveGenome(egg),
   speciesId:typeof egg.speciesId==="string"?egg.speciesId:"",
   startedAt:clamp(egg.startedAt,1e15),readyAt:clamp(egg.readyAt,1e15),
   genes:Array.isArray(egg.genes)?egg.genes.filter(x=>ids.has(x)).slice(0,2):[],
   inheritedMutation:typeof egg.inheritedMutation==="string"?egg.inheritedMutation:null,
   generation:Math.min(20,Math.max(1,clamp(egg.generation,20)))
 }));
 const cooldowns=Object.fromEntries(Object.entries(raw.cooldowns&&typeof raw.cooldowns==="object"?raw.cooldowns:{}).filter(([id])=>validDinoIds.has(id)).map(([id,end])=>[id,clamp(end,1e15)]));
 const favorites=[...new Set((Array.isArray(raw.favorites)?raw.favorites:[]).filter(id=>validDinoIds.has(id)))].slice(0,12);
 return {eggs,cooldowns,totalHatched:clamp(raw.totalHatched,100000),favorites};
}
export function normalizeOffspring(rawDinos,speciesCatalog,allowedMutationIds=[],primeGrowthCap=0){
 const catalog=new Map(speciesCatalog.map(s=>[s.id,s])),seen=new Set();
 return (Array.isArray(rawDinos)?rawDinos:[]).filter(d=>d&&isUid(d.id)&&!seen.has(d.id)&&catalog.has(d.speciesId)&&(seen.add(d.id),true))
  .slice(0,HATCHERY_OFFSPRING_CAP).map(d=>{
   const s=catalog.get(d.speciesId);
   const rawLevel=Math.min(100,Math.max(1,clamp(d.level,100)));
   const genes=Array.isArray(d.genes)?d.genes.filter(g=>ids.has(g)).slice(0,2):[];
   const inheritedMutation=Array.isArray(d.mutations)?[...new Set(d.mutations.filter(id=>allowedMutationIds.includes(id)))].slice(0,3):[];
   return {id:d.id,speciesId:s.id,...savedRecessiveGenome(d),name:typeof d.name==="string"&&d.name.trim()?d.name.slice(0,40):s.name+" Hatchling",level:rawLevel,primeGrowth:!!d.prime&&rawLevel===100?clamp(d.primeGrowth,primeGrowthCap):0,
    atk:Math.max(s.atk,Math.min(50000,clamp(d.atk,50000))),hp:Math.max(s.hp,Math.min(500000,clamp(d.hp,500000))),
    owned:true,prime:!!d.prime,mutations:inheritedMutation,
    talents:typeof d.talents==="object"&&d.talents?d.talents:{},genes,
    generation:Math.max(1,Math.min(20,clamp(d.generation,20))),
    parents:Array.isArray(d.parents)?d.parents.filter(x=>typeof x==="string").slice(0,2):[],
    hatchedAt:clamp(d.hatchedAt,1e15)};
  });
}
/** An exact, non-random preview of the existing breeding rules. */
export function breedingPlan(save,parentAId,parentBId,speciesCatalog,now=Date.now()){
 const issues=[];
 if([parentAId,parentBId].some(id=>missionAwayIds(save).has(id)))issues.push("A parent is away on a Sanctuary Mission. Collect or recall the team first.");
 const base={cost:{bones:BREED_COST_BONES,herbs:BREED_COST_HERBS},restMs:BREED_COOLDOWN_MS};
 const a=save.dinos?.find(d=>d.id===parentAId),b=save.dinos?.find(d=>d.id===parentBId);
 if(!a?.owned||!b?.owned||a.id===b.id)return {...base,ok:false,reason:"Choose two different owned dinosaurs."};
 if(a.retired||b.retired)return {...base,ok:false,reason:'Return retired parents in their Sanctuary profiles before breeding.'};
 const archetypeA=speciesCatalog.find(s=>s.id===speciesIdOf(a)),archetypeB=speciesCatalog.find(s=>s.id===speciesIdOf(b));
 if(!archetypeA||!archetypeB||archetypeA.diet!==archetypeB.diet)return {...base,ok:false,reason:"Parents must share the same diet."};
 const sharedAncestors=sharedBreedingAncestors(save.dinos,a,b).map(ancestor=>({
  id:ancestor.id,
  name:ancestor.dino?.name||speciesCatalog.find(s=>s.id===speciesIdOf(ancestor.dino))?.species||"Recorded ancestor"
 }));
 if(sharedAncestors.length)issues.push("These dinosaurs share close ancestry within two generations and cannot be bred together.");
 if(Math.min(a.level,b.level)<BREED_GROWTH)issues.push("Both parents need at least 25% growth.");
 const hatchery=save.hatchery||freshHatchery();
 if(hatchery.eggs.length>=HATCHERY_EGG_CAP)issues.push("Hatchery is full (2 eggs maximum).");
 const babies=(save.dinos||[]).filter(d=>isUid(d.id));
 if(babies.length+hatchery.eggs.length>=HATCHERY_OFFSPRING_CAP)issues.push("Nursery is full (20 offspring maximum).");
 if((hatchery.cooldowns[a.id]||0)>now||(hatchery.cooldowns[b.id]||0)>now)issues.push("A parent is still resting after breeding.");
 if(save.bones<BREED_COST_BONES)issues.push("Need "+BREED_COST_BONES+" Bones.");
 if((save.idle?.herbs||0)<BREED_COST_HERBS)issues.push("Need "+BREED_COST_HERBS+" Herbs from the Homestead.");
 const parentGrowth=Math.floor((a.level+b.level)/2);
 const baseDuration=Math.max(15*60*1000,INCUBATION_MS-Math.floor(parentGrowth/25)*5*60*1000);
 const facilityPercent=nurseryReduction(save),carePercent=sanctuaryCareReduction(save),duration=Math.max(15*60*1000,Math.ceil(baseDuration*(100-facilityPercent)/100*(100-carePercent)/100));
 const poolA=heritableGenePool(a,speciesCatalog),poolB=heritableGenePool(b,speciesCatalog),pairs=new Map(),outcomes=new Map();
 for(const ga of poolA)for(const gb of poolB){
  const genes=[ga,gb].sort(),key=genes.join('|');
  const old=pairs.get(key),chance=1/(poolA.length*poolB.length);
  pairs.set(key,{genes,chance:(old?.chance||0)+chance,bonus:geneBonuses({genes})});
 }
 for(const archetype of [archetypeA,archetypeB]){
  const old=outcomes.get(archetype.id);
  outcomes.set(archetype.id,{id:archetype.id,name:archetype.species,chance:(old?.chance||0)+.5});
 }
 const pool=[...(a.mutations||[]),...(b.mutations||[])].filter(id=>typeof id==='string');
 const mutations=[...new Set(pool)].map(id=>({id,chance:.28*pool.filter(x=>x===id).length/pool.length}));
  return {...base,ok:issues.length===0,hasForecast:true,reason:issues[0]||"",issues,parents:[a,b],sharedAncestors,speciesOutcomes:[...outcomes.values()],geneOutcomes:[...pairs.values()],
  mutations,noMutationChance:pool.length?.72:1,recessiveOutcomes:recessiveForecast(a,b),carePercent,duration,baseDuration,facilityPercent,readyAt:now+duration,
  generation:Math.min(20,Math.max(a.generation||0,b.generation||0)+1),
  eggSlots:HATCHERY_EGG_CAP-hatchery.eggs.length,offspringSlots:HATCHERY_OFFSPRING_CAP-babies.length-hatchery.eggs.length};
}
export function breedEgg(save,parentAId,parentBId,speciesCatalog,now=Date.now(),random=Math.random){
 const plan=breedingPlan(save,parentAId,parentBId,speciesCatalog,now);
 if(!plan.ok)return {ok:false,reason:plan.reason};
 const [a,b]=plan.parents;
 const archetypeA=speciesCatalog.find(s=>s.id===speciesIdOf(a)),archetypeB=speciesCatalog.find(s=>s.id===speciesIdOf(b));
 const pick=arr=>arr[Math.min(arr.length-1,Math.floor(Math.max(0,Math.min(.999999,Number(random()))) * arr.length))];
 const naturalGene=d=>d.genes?.length?pick(d.genes):speciesCatalog.find(x=>x.id===speciesIdOf(d))?.diet==="Herbivore"?"shell":speciesCatalog.find(x=>x.id===speciesIdOf(d))?.diet==="Carnivore"?"apex":"adapt";
 const genes=[naturalGene(a),naturalGene(b)];
 const offspringSpecies=pick([archetypeA,archetypeB]);
 const compatibleMutations=[...(a.mutations||[]),...(b.mutations||[])].filter((id)=>typeof id==="string");
 const inheritedMutation=compatibleMutations.length&&random()<.28?pick(compatibleMutations):null;
 const duration=plan.duration;
 const eggId=newId("egg-c1-");
 const egg={id:eggId,parentA:a.id,parentB:b.id,speciesId:offspringSpecies.id,
  startedAt:now,readyAt:now+duration,genes,inheritedMutation,
  generation:Math.min(20,Math.max(a.generation||0,b.generation||0)+1),...savedPattern(inheritedPattern(eggId,[a,b])),...inheritedRecessives(a,b,random)};
 return {ok:true,egg,save:commitBreedingEgg(save,egg)};
}
/** Internal commit: callers must first validate the current breeding plan. */
export function commitBreedingEgg(save,egg){
 const hatchery=save.hatchery||freshHatchery();return {...save,bones:save.bones-BREED_COST_BONES,idle:{...save.idle,herbs:save.idle.herbs-BREED_COST_HERBS},hatchery:{...hatchery,eggs:[...hatchery.eggs,egg],cooldowns:{...hatchery.cooldowns,[egg.parentA]:egg.startedAt+BREED_COOLDOWN_MS,[egg.parentB]:egg.startedAt+BREED_COOLDOWN_MS}}};
}

export function hatchEgg(save,eggId,speciesCatalog,now=Date.now(),reservedChildId){
 const hatchery=save.hatchery||freshHatchery();
 const egg=hatchery.eggs.find(e=>e.id===eggId);
 if(!egg)return {ok:false,reason:"Egg not found."};
 if(egg.readyAt>now)return {ok:false,reason:"This egg is still incubating."};
 const s=speciesCatalog.find(x=>x.id===egg.speciesId);
 if(!s)return {ok:false,reason:"This egg has an invalid species."};
 if(save.dinos.filter(d=>isUid(d.id)).length>=HATCHERY_OFFSPRING_CAP)return {ok:false,reason:"Nursery is full."};
 const bonus=geneBonuses(egg);
 const childId=reservedChildId??newId("bred-");
 if(!isUid(childId)||save.dinos.some(d=>d.id===childId))return {ok:false,reason:"This hatchling identity is already in use. Check the Hatchery again."};
 const child={id:childId,speciesId:s.id,name:s.name+" Gen "+egg.generation,
  level:1,primeGrowth:0,atk:s.atk,hp:s.hp,owned:true,prime:false,
  genes:egg.genes,generation:egg.generation,parents:[egg.parentA,egg.parentB],hatchedAt:now,
  ...savedPattern(hatchlingPattern(egg)),...savedRecessiveGenome(egg),
  mutations:egg.inheritedMutation?[egg.inheritedMutation]:[],talents:{ferocity:0,fortitude:0,instinct:0}};
 const next={...save,dinos:[...save.dinos,child],hatchery:{...hatchery,
   eggs:hatchery.eggs.filter(e=>e.id!==eggId),totalHatched:hatchery.totalHatched+1}};
 return {ok:true,child,bonus,save:next};
}

/** Hatchlings have persistent identities and may be renamed without affecting lineage or stats. */
export function renameOffspring(save,offspringId,rawName){
 const d=save.dinos?.find(x=>x.id===offspringId&&x.owned&&isUid(x.id));
 if(!d)return {ok:false,reason:"Only your own hatched dinosaurs can be renamed."};
 const name=typeof rawName==="string"?rawName.trim().replace(/\s+/g," "):"";
 if(name.length<2||name.length>24)return {ok:false,reason:"Choose a name between 2 and 24 characters."};
 if(/[<>\u0000-\u001f\u007f]/.test(name))return {ok:false,reason:"This name contains unsupported characters."};
 return {ok:true,save:{...save,dinos:save.dinos.map(x=>x.id===offspringId?{...x,name}:x)}};
}


/** Favorite breeding stock is a local convenience flag; it changes no stats or odds. */
export function toggleBreedingFavorite(save,dinoId){
 const dino=save.dinos?.find(d=>d?.owned&&d.id===dinoId);
 if(!dino)return {ok:false,reason:"Choose an owned dinosaur."};
 const hatchery=save.hatchery||freshHatchery(),favorites=[...(hatchery.favorites||[])],index=favorites.indexOf(dinoId);
 if(index>=0)favorites.splice(index,1);
 else{
  if(favorites.length>=12)return {ok:false,reason:"Companion favourites are limited to 12 dinosaurs, shared with the Hatchery."};
  favorites.push(dinoId);
 }
 return {ok:true,favorite:index<0,save:{...save,hatchery:{...hatchery,favorites}}};
}

/** Read-only family record derived from the parent IDs already stored on hatchlings. */
export function lineageRecord(save,dinoId){
 const roster=(Array.isArray(save?.dinos)?save.dinos:[]).filter(d=>d?.owned&&typeof d.id==="string"),byId=new Map(roster.map(d=>[d.id,d]));
 const dino=byId.get(dinoId);if(!dino)return null;
 const parentIds=Array.isArray(dino.parents)?dino.parents.filter(id=>byId.has(id)).slice(0,2):[],parents=parentIds.map(id=>byId.get(id));
 const children=roster.filter(d=>Array.isArray(d.parents)&&d.parents.includes(dinoId));
 const parentSet=new Set(parentIds),siblings=parentIds.length?roster.filter(d=>d.id!==dinoId&&Array.isArray(d.parents)&&d.parents.some(id=>parentSet.has(id))):[];
 const grandparents=[...new Set(parents.flatMap(p=>Array.isArray(p.parents)?p.parents:[]).filter(id=>byId.has(id)))].map(id=>byId.get(id));
 const closeRelatives=roster.filter(other=>other.id!==dinoId&&areCloseBreedingRelatives(roster,dino,other));
 return {dino,generation:Math.max(0,Math.min(20,Number(dino.generation)||0)),parents,children,siblings,grandparents,closeRelatives};
}
