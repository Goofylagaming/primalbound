import {normalizeWorkshop,RECIPES} from './workshopState.js';
import {formatWait} from './outpostView.js';
/** Reading the Outpost never loads quote logic unless a goal needs that detail. */
export function workshopSummary(save,now){
 const work=normalizeWorkshop(save.workshop),job=work.job,goal=work.goal;
 if(job){const recipe=RECIPES.find(r=>r.id===job.recipeId);return {kind:'job',label:`${job.quantity} × ${recipe.name} · ${job.readyAt<=now?'Ready to collect':formatWait(job.readyAt-now)}`};}
 if(goal){const recipe=RECIPES.find(r=>r.id===goal.recipeId);return {kind:'goal',goal,recipe,label:`${goal.quantity} × ${recipe.name} · Checking supplies…`};}
 return {kind:'idle',label:`${RECIPES.length} recipes · plan your next craft`};
}
export function workshopGoalFallback({goal,recipe}){return `${goal.quantity} × ${recipe.name} · Goal tracked · open Workshop to review`;}
export async function loadWorkshopGoalSummary(importer=()=>import('./CraftingGoalSummary.jsx')){
 try{return await importer();}catch{return {default:workshopGoalFallback};}
}
