import {createHash} from 'node:crypto';
import {inventoryCapacity} from '../../src/facilityState.js';
import {recipeNote} from '../../src/recipeNotes.js';
/** Recipe text now loads with the recipe book; put it back to compare every captured word. */
const withNote=(key,value)=>key==='recipe'&&typeof value==='object'&&value?{...value,description:recipeNote(value)}:value;
export const WORKSHOP_PARITY_NOW=1793105000000;
/** Complete outputs, including recipe text, queue scheduling and review tokens. */
export function workshopParityMatrix({newSave,state,crafting,skills}){
 const hashes={};
 for(const scenario of ['fresh','at-gate','past-gate','master','full-queue','legacy-order','bad-alias','full-stores']){
  const results=[];
  for(const recipe of state.RECIPES)for(const quantity of state.CRAFT_QUANTITIES){
   let s=newSave(WORKSHOP_PARITY_NOW);
   if(scenario!=='fresh'){
    s.stage=scenario==='at-gate'?recipe.stage:scenario==='past-gate'?recipe.stage+1:10001;s.bones=1e9;s.idle.herbs=100000;s.idle.stones=100000;
    s.campSkills.skills.crafting={xp:skills.xpForLevel(scenario==='at-gate'||scenario==='past-gate'?recipe.level:skills.SKILL_CAP),actions:1000};
    s.facilities={version:1,levels:{storehouse:3,workbench:3,nursery:3}};
    s.researchArchive={insight:100000,projects:{biology:1}};
    s.ancientHunts.records=Object.fromEntries(state.RECIPES.filter(r=>r.ancientId).map(r=>[r.ancientId,{clears:1}]));
   }
   if(['full-queue','legacy-order','bad-alias'].includes(scenario)){
    const count=scenario==='full-queue'?3:1;
    for(let i=0;i<count;i++){const r=crafting.startCrafting(s,'razor-claws',5,WORKSHOP_PARITY_NOW);if(!r.ok)throw Error(r.reason);s=r.save;}
    if(scenario==='legacy-order')delete s.workshop.queue;
    if(scenario==='bad-alias')s.workshop.job={...s.workshop.job,id:'stale-order'};
   }
   if(scenario==='full-stores'){
    s.inventory.items=Array.from({length:inventoryCapacity(s)},(_,i)=>({uid:'full-'+i,baseId:'flint-fangs',level:10,obtainedAt:0}));s.workshop.tonics=1000000;
   }
   for(const offset of [0,1000000]){
    const now=WORKSHOP_PARITY_NOW+offset,quote=state.craftingQuote(s,recipe.id,quantity,now);
    results.push({recipe:recipe.id,quantity,offset,normalized:state.normalizeWorkshop(s.workshop),queue:state.workshopQueueView(s,now),quote,review:state.craftingReviewKey(quote,s.workshop.serial)});
   }
  }
  hashes[scenario]=createHash('sha256').update(JSON.stringify(results,withNote)).digest('hex');
 }
 return {recipes:state.RECIPES.length,quantities:state.CRAFT_QUANTITIES,clockOffsets:[0,1000000],hashes};
}
