/** Read-only workshop planning. No timers, reward grants or automatic orders. */
import {recipeNote} from './recipeNotes.js';
import {RECIPES,CRAFT_QUANTITIES,craftingQuote,normalizeWorkshop} from './craftingState.js';
import {ACTIVITIES,OFFLINE_CAP_MS,normalizeCampSkills,skillProgress,masteryProgress} from './campSkills.js';
import {gatheringPreview} from './campSkills.js';
import {gearDefinition,inventoryCapacity,itemNumbers} from './equipmentCatalog.js';
import {hasClearedCampaignStage} from './progressionState.js';

export const RECIPE_CATEGORIES=[
 {id:'all',label:'All recipes'}, {id:'tonic',label:'Consumables'},
 {id:'upgrade',label:'Camp upgrades'}, {id:'fang',label:'Weapons'},
 {id:'hide',label:'Armour'}, {id:'relic',label:'Relics'}
];
export const MATERIALS=[
 {id:'bones',name:'Bones',skill:'fossils'},
 {id:'herbs',name:'Herbs',skill:'forage'},
 {id:'stones',name:'Stone',skill:'stone'},
 {id:'insight',name:'Research Insight',skill:null}
];
export function recipeCategory(recipe){
 return recipe?.gear?gearDefinition(recipe.gear)?.slot:recipe?.output==='tonic'?'tonic':'upgrade';
}
export function recipeBook(save,{search='',category='all',status='all'}={},now=Date.now()){
 const level=skillProgress(save.campSkills?.skills?.crafting).level,work=normalizeWorkshop(save.workshop);
 const query=String(search).trim().toLowerCase().slice(0,160);
 return RECIPES.map((recipe,index)=>{
  const gear=recipe.gear?gearDefinition(recipe.gear):null,kind=recipeCategory(recipe);
  const stageUnlocked=gear?hasClearedCampaignStage(save.stage,recipe.stage):Number.isSafeInteger(save.stage)&&save.stage>=recipe.stage;
  const unlocked=stageUnlocked&&level>=recipe.level&&(!recipe.ancientId||save.ancientHunts?.records?.[recipe.ancientId]?.clears>0)&&(!recipe.researchRecipe||save.researchArchive?.projects?.biology>=1);
  return {recipe,gear,kind,unlocked,craftable:work.queue.length===0&&craftingQuote(save,recipe.id,1,now).ok,index};
 }).filter(row=>(category==='all'||row.kind===category)&&
  (status==='all'||status==='unlocked'&&row.unlocked||status==='ready'&&row.craftable)&&
  `${row.recipe.name} ${recipeNote(row.recipe)} ${row.gear?.rarity||''}`.toLowerCase().includes(query))
  .sort((a,b)=>a.recipe.level-b.recipe.level||a.recipe.stage-b.recipe.stage||a.index-b.index);
}
/** Exact completed cycles at this location, including mastery crossings and carried tenths.
 * Starts at a fresh cycle: paused time and uncollected rewards are deliberately excluded.
 * Does not assume the player automatically changes to a newly unlocked location.
 */
export function estimateGathering(activity,rawSkill,needed){
 if(!ACTIVITIES.some(a=>a===activity)||!Number.isSafeInteger(needed)||needed<0||needed>100000000)return null;
 const level=skillProgress(rawSkill);
 if(level.level<activity.level)return null;
 let actions=level.actions,carry=Number.isInteger(rawSkill?.carry)?Math.max(0,Math.min(9,rawSkill.carry)):0;
 let remaining=needed,cycles=0;
 while(remaining>0){
  const mastery=masteryProgress({actions}),units=activity.amount*(10+mastery.rank);
  const untilNext=mastery.next?mastery.next.actions-actions:Infinity;
  const take=Math.min(untilNext,Math.ceil((remaining*10-carry)/units));
  const tenths=take*units+carry;
  remaining-=Math.floor(tenths/10);carry=tenths%10;cycles+=take;actions+=take;
 }
 return {activity,cycles,durationMs:cycles*activity.ms,collectionWindows:Math.ceil(cycles*activity.ms/OFFLINE_CAP_MS)};
}
export function craftingPlan(save,recipeId,quantity,now=Date.now()){
 const quote=craftingQuote(save,recipeId,quantity,now);
 if(!quote.recipe)return {...quote,valid:false,materials:[]};
 const skills=normalizeCampSkills(save.campSkills),work=normalizeWorkshop(save.workshop);
 let pending={bones:0,herbs:0,stones:0};
 if(Number.isSafeInteger(now)&&now>=0)pending=gatheringPreview(save,now).reward;
 const materials=MATERIALS.filter(m=>quote.cost[m.id]>0).map(m=>{
  const held=m.id==='bones'?save.bones:m.id==='insight'?(save.researchArchive?.insight??0):save.idle?.[m.id];
  const validBalance=Number.isFinite(held)&&held>=0&&held<=Number.MAX_SAFE_INTEGER;
  const needed=quote.cost[m.id],missing=validBalance?Math.max(0,Math.ceil(needed-held)):needed;
  const sources=ACTIVITIES.filter(a=>a.skill===m.skill).map(a=>estimateGathering(a,skills.skills[m.skill],missing))
   .filter(Boolean).sort((a,b)=>a.durationMs-b.durationMs||b.activity.level-a.activity.level);
  return {...m,held:validBalance?held:0,validBalance,needed,missing,pending:pending[m.id]||0,
   afterCollection:validBalance?Math.max(0,Math.ceil(needed-held-(pending[m.id]||0))):needed,source:sources[0]||null};
 });
 const gear=quote.recipe.gear?gearDefinition(quote.recipe.gear):null;
 const largest=work.queue.length?0:([...CRAFT_QUANTITIES].reverse().find(n=>craftingQuote(save,recipeId,n,now).ok)||0);
 return {valid:true,quote,recipe:quote.recipe,quantity,materials,gear,
  stats:gear?itemNumbers({baseId:gear.id,level:1}):null,
  materialReady:materials.every(m=>m.validBalance&&m.missing===0),largest,
  freeSlots:Math.max(0,inventoryCapacity(save)-(save.inventory?.items?.length||0)),
  tracked:work.goal?.recipeId===recipeId&&work.goal?.quantity===quantity,
  totalGatheringMs:materials.reduce((sum,m)=>sum+(m.source?.durationMs||0),0)};
}
