import {savedRecessiveGenome} from './recessiveState.js';
import {breedingPairs} from './breedingPairState.js';
import {savedRetirement} from './retirementState.js';
import {savedBehaviour} from './behaviourState.js';
import {savedPattern} from './hatchlingPatterns.js';
/** Minimal Hatchery save normalization kept in the startup bundle.
 * Breeding forecasts/actions and lineage UI remain lazy-loaded with Hatchery.
 */
const HATCHERY_EGG_CAP=2;
const HATCHERY_OFFSPRING_CAP=20;
export const GENE_IDS=new Set(["apex","shell","adapt"]);
const isUid=id=>typeof id==="string"&&id.startsWith("bred-")&&id.length<=100;
const validEggId=id=>typeof id==="string"&&id.startsWith("egg-")&&id.length<=100;
const clamp=(value,limit)=>Math.min(limit,Math.max(0,Number.isFinite(Number(value))?Math.floor(Number(value)):0));

export const freshHatchery=()=>({eggs:[],cooldowns:{},totalHatched:0,favorites:[]});

export function normalizeHatchery(raw,validDinoIds){
 const base=freshHatchery();
 if(!raw||typeof raw!=="object")return base;
 const seen=new Set();
 const eggs=(Array.isArray(raw.eggs)?raw.eggs:[]).filter(egg=>{
  if(!egg||!validEggId(egg.id)||seen.has(egg.id)||!validDinoIds.has(egg.parentA)||!validDinoIds.has(egg.parentB)||egg.parentA===egg.parentB)return false;
  seen.add(egg.id);return true;
 }).slice(0,HATCHERY_EGG_CAP).map(egg=>({
  id:egg.id,parentA:egg.parentA,parentB:egg.parentB,
  speciesId:typeof egg.speciesId==="string"?egg.speciesId:"",
  startedAt:clamp(egg.startedAt,1e15),readyAt:clamp(egg.readyAt,1e15),
  genes:Array.isArray(egg.genes)?egg.genes.filter(x=>GENE_IDS.has(x)).slice(0,2):[],
  inheritedMutation:typeof egg.inheritedMutation==="string"?egg.inheritedMutation:null,
  ...savedPattern(egg.pattern),...savedRecessiveGenome(egg),
  generation:Math.min(20,Math.max(1,clamp(egg.generation,20)))
 }));
 const cooldowns=Object.fromEntries(Object.entries(raw.cooldowns&&typeof raw.cooldowns==="object"?raw.cooldowns:{}).filter(([id])=>validDinoIds.has(id)).map(([id,end])=>[id,clamp(end,1e15)]));
 const favorites=[...new Set((Array.isArray(raw.favorites)?raw.favorites:[]).filter(id=>validDinoIds.has(id)))].slice(0,12);
 return {eggs,cooldowns,totalHatched:clamp(raw.totalHatched,100000),favorites,...(raw.pairs===undefined?{}:{pairs:breedingPairs(raw.pairs)})};
}

export function normalizeOffspring(rawDinos,speciesCatalog,allowedMutationIds=[],primeGrowthCap=0){
 const catalog=new Map(speciesCatalog.map(s=>[s.id,s])),seen=new Set();
 return (Array.isArray(rawDinos)?rawDinos:[]).filter(d=>d&&isUid(d.id)&&!seen.has(d.id)&&catalog.has(d.speciesId)&&(seen.add(d.id),true))
  .slice(0,HATCHERY_OFFSPRING_CAP).map(d=>{
   const s=catalog.get(d.speciesId),rawLevel=Math.min(100,Math.max(1,clamp(d.level,100)));
   const genes=Array.isArray(d.genes)?d.genes.filter(g=>GENE_IDS.has(g)).slice(0,2):[];
   const inheritedMutation=Array.isArray(d.mutations)?[...new Set(d.mutations.filter(id=>allowedMutationIds.includes(id)))].slice(0,3):[];
   return {id:d.id,speciesId:s.id,name:typeof d.name==="string"&&d.name.trim()?d.name.slice(0,40):s.name+" Hatchling",level:rawLevel,primeGrowth:!!d.prime&&rawLevel===100?clamp(d.primeGrowth,primeGrowthCap):0,
    atk:Math.max(s.atk,Math.min(50000,clamp(d.atk,50000))),hp:Math.max(s.hp,Math.min(500000,clamp(d.hp,500000))),
    owned:true,prime:!!d.prime,mutations:inheritedMutation,
    ...savedBehaviour(d),...savedRetirement(d),...savedRecessiveGenome(d),...savedPattern(d.pattern),
    talents:typeof d.talents==="object"&&d.talents?d.talents:{},genes,
    generation:Math.max(1,Math.min(20,clamp(d.generation,20))),
    parents:Array.isArray(d.parents)?d.parents.filter(x=>typeof x==="string").slice(0,2):[],
    hatchedAt:clamp(d.hatchedAt,1e15)};
  });
}
