import {species,art,recruitCost} from "./game.js";
import {growthPercent,isPrimeActive,totalGrowthPercent} from "./growth.js";
import {GENES,heritableGenePool} from "./breeding.js";
import {MUTATIONS} from "./mutationCatalog.js";
import {hasCreatureArtwork} from "./creatureArtwork.js";
const sid=d=>d?.speciesId||d?.id;
export const CODEX_FILTERS=["All","Owned","Missing","Recruitable","Prime","Needs portrait"];
export function codexView(save,{search="",filter="All",diet="All",group="All",gene="All",mutation="All"}={}){
 const instances=Array.isArray(save?.dinos)?save.dinos.filter(d=>d?.owned===true):[];
 const bySpecies=new Map();
 for(const d of instances){const id=sid(d);if(!bySpecies.has(id))bySpecies.set(id,[]);bySpecies.get(id).push(d);}
 const needle=search.trim().toLowerCase();
 const rows=species.map(s=>{
  const owned=bySpecies.get(s.id)||[],best=owned.slice().sort((a,b)=>totalGrowthPercent(b)-totalGrowthPercent(a)||growthPercent(b)-growthPercent(a)||b.level-a.level)[0]||null;
  const carriers=new Map(GENES.map(g=>[g.id,0]));
  for(const dino of owned){
   for(const id of new Set(heritableGenePool(dino,species)))if(carriers.has(id))carriers.set(id,carriers.get(id)+1);
  }
  const genes=GENES.filter(g=>carriers.get(g.id)>0).map(({id,name,description})=>({id,name,description,carriers:carriers.get(id)}));
  const mutationCarriers=new Map(MUTATIONS.map(m=>[m.id,0]));
  for(const dino of owned){
   for(const id of new Set(Array.isArray(dino.mutations)?dino.mutations:[]))if(mutationCarriers.has(id))mutationCarriers.set(id,mutationCarriers.get(id)+1);
  }
  const mutations=MUTATIONS.filter(m=>mutationCarriers.get(m.id)>0).map(({id,name,description})=>({id,name,description,carriers:mutationCarriers.get(id)}));
  return {species:s,individuals:owned.map(d=>({id:d.id,name:d.name||s.name,generation:d.generation||0})),ownedCount:owned.length,best,maxGrowth:best?totalGrowthPercent(best):0,maxNaturalGrowth:best?growthPercent(best):0,maxLevel:owned.reduce((m,d)=>Math.max(m,d.level||1),0),
   primeCount:owned.filter(isPrimeActive).length,generations:owned.reduce((m,d)=>Math.max(m,d.generation||0),0),hasPortrait:hasCreatureArtwork(s.id,art),recruitCost:recruitCost(s),genes,mutations,
   recruitable:save.stage>=s.unlock&&s.group!=="Hybrids"};
 });
 const filtered=rows.filter(r=>(!needle||(r.species.species+" "+r.species.name+" "+r.species.role+" "+r.individuals.map(d=>d.name).join(" ")).toLowerCase().includes(needle))&&
  (diet==="All"||r.species.diet===diet)&&(group==="All"||r.species.group===group)&&
  (filter==="All"||filter==="Owned"&&r.ownedCount>0||filter==="Missing"&&r.ownedCount===0||filter==="Recruitable"&&r.ownedCount===0&&r.recruitable||
   filter==="Prime"&&r.primeCount>0||filter==="Needs portrait"&&!r.hasPortrait)&&
  (gene==="All"||r.genes.some(g=>g.name===gene))&&
  (mutation==="All"||r.mutations.some(m=>m.name===mutation)));
 const ownedSpecies=rows.filter(r=>r.ownedCount>0).length;
 return {rows:filtered,total:rows.length,ownedSpecies,missing:rows.length-ownedSpecies,primeSpecies:rows.filter(r=>r.primeCount>0).length,
  grownSpecies:rows.filter(r=>r.maxNaturalGrowth>=100).length,portraitCoverage:rows.filter(r=>r.hasPortrait).length,
  diets:[...new Set(species.map(s=>s.diet))].sort(),groups:[...new Set(species.map(s=>s.group))].sort(),genes:GENES.map(g=>g.name),mutations:MUTATIONS.map(m=>m.name)};
}
