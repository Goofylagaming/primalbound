import {craftingQuote} from './craftingState.js';
export default function CraftingGoalSummary({save,goal,recipe,now}){
 return `${goal.quantity} × ${recipe.name} · ${craftingQuote(save,goal.recipeId,goal.quantity,now).ok?'Ready to craft':'Goal tracked'}`;
}
