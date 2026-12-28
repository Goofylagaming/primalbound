import {creditCrafted} from './worldCredits.js';
export {creditWeekly} from './weeklyContractActions.js';
import {addSkillActions,normalizeCampSkills} from './campSkills.js';
import {inventoryCapacity,gearDefinition} from './equipmentCatalog.js';
import {STAMINA_CAP,settleStamina} from './progressionState.js';
import {BREW_AMOUNT,normalizeRecovery,brewReadyIn} from './staminaRecovery.js';
import {CRAFT_QUANTITIES,RECIPES,normalizeWorkshop,craftingQuote,craftingReviewKey,finiteBalances} from './craftingState.js';
export {CRAFT_QUANTITIES,RECIPES,CRAFTING_QUEUE_MAX,freshWorkshop,normalizeWorkshop,workshopQueueSlots,workshopQueueView,craftingQuote} from './craftingState.js';
export {craftingReviewKey};
export function startCrafting(save,recipeId,quantity,now=Date.now(),expectedSerial=save.workshop?.serial??0,expectedReview=null){
 const work=normalizeWorkshop(save.workshop);
 if(expectedSerial!==work.serial)return {ok:false,reason:'The workshop changed. Review the order again.'};
 const quote=craftingQuote(save,recipeId,quantity,now);
 if(!quote.ok)return quote;
 if(expectedReview!==null&&expectedReview!==craftingReviewKey(quote,work.serial))return {ok:false,reason:'Crafting terms changed. Review the order again.'};
 const serial=work.serial+1,job={id:'order-'+serial+'-'+quote.startedAt.toString(36),serial,recipeId,quantity,startedAt:quote.startedAt,unitMs:quote.unitMs,readyAt:quote.readyAt,...(quote.benchLevel?{benchLevel:quote.benchLevel}:{})};
 const queue=[...work.queue,job];
 return {ok:true,quote,job,save:{...save,...(quote.cost.insight?{researchArchive:{...save.researchArchive,insight:save.researchArchive.insight-quote.cost.insight}}:{}),bones:save.bones-quote.cost.bones,idle:{...save.idle,herbs:save.idle.herbs-quote.cost.herbs,stones:save.idle.stones-quote.cost.stones},workshop:{...work,serial,queue,job:queue[0]||null}}};
}
export function collectCrafting(save,expectedId,now=Date.now()){
 const work=normalizeWorkshop(save.workshop),index=work.queue.findIndex(j=>j.id===expectedId),j=work.queue[index];
 if(!j)return {ok:false,reason:'This order was already collected or changed.'};
 if(!Number.isSafeInteger(now)||j.readyAt>now)return {ok:false,reason:j.startedAt>now?'This queued order has not started yet.':'Your order is still being crafted.'};
 const r=RECIPES.find(x=>x.id===j.recipeId),quantity=j.quantity;
 let inventory=save.inventory,idle={...save.idle},tonics=work.tonics;
 if(r.gear){
  if(!Array.isArray(inventory?.items)||inventory.items.length+quantity>inventoryCapacity(save))return {ok:false,reason:'Your completed order is safe. Free '+quantity+' gear slots before collecting.'};
  const items=Array.from({length:quantity},(_,i)=>({uid:'crafted-'+j.id+'-'+i,baseId:r.gear,level:1,obtainedAt:j.readyAt}));
  if(!gearDefinition(r.gear)||items.some(item=>inventory.items.some(old=>old.uid===item.uid)))return {ok:false,reason:'Crafted gear already exists. Nothing was granted.'};
  inventory={...inventory,items:[...inventory.items,...items]};
 }else if(r.output==='tonic'){
  if(tonics+quantity>1000000)return {ok:false,reason:'Tonic storage is full. Your completed order is safe.'};
  tonics+=quantity;
 }else{
  const current=idle[r.output]??0;
  if(!Number.isFinite(current)||current<0||current+quantity>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'Invalid camp upgrade balance.'};
  idle[r.output]=current+quantity;
 }
 const before=normalizeCampSkills(save.campSkills),campSkills=addSkillActions(before,'crafting',r.xp*quantity,quantity),queue=work.queue.filter((_,i)=>i!==index);
 return {ok:true,recipe:r,quantity,xp:campSkills.skills.crafting.xp-before.skills.crafting.xp,completedAt:j.readyAt,save:{...creditCrafted(save,r,quantity),idle,inventory,campSkills,workshop:{...work,tonics,queue,job:queue[0]||null}}};
}
export function cancelCrafting(save,expectedId,now=Date.now()){
 const work=normalizeWorkshop(save.workshop),index=work.queue.findIndex(j=>j.id===expectedId),j=work.queue[index];
 if(!j)return {ok:false,reason:'This order no longer exists.'};
 const recipe=RECIPES.find(x=>x.id===j.recipeId),refund=Object.fromEntries(Object.entries(recipe.cost).map(([k,v])=>[k,v*j.quantity]));
 if((refund.insight&&(!Number.isSafeInteger(save.researchArchive?.insight)||save.researchArchive.insight+refund.insight>999999))||!finiteBalances(save)||save.bones+refund.bones>Number.MAX_SAFE_INTEGER||save.idle.herbs+refund.herbs>Number.MAX_SAFE_INTEGER||save.idle.stones+refund.stones>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'Invalid resource balances. Order preserved.'};
 const queue=work.queue.filter((_,i)=>i!==index);
 return {ok:true,refund,save:{...save,...(refund.insight?{researchArchive:{...save.researchArchive,insight:save.researchArchive.insight+refund.insight}}:{}),bones:save.bones+refund.bones,idle:{...save.idle,herbs:save.idle.herbs+refund.herbs,stones:save.idle.stones+refund.stones},workshop:{...work,queue,job:queue[0]||null}}};
}
export function useCraftedTonic(save,now=Date.now()){
 const work=normalizeWorkshop(save.workshop),recovery=normalizeRecovery(save.recovery),stamina=settleStamina(save.stamina,now);
 if(!work.tonics)return {ok:false,reason:'No stored tonics. Craft one in the workshop.'};
 if(brewReadyIn(save,now)>0)return {ok:false,reason:'Herb tonic is still cooling down.'};
 const gained=Math.min(BREW_AMOUNT,STAMINA_CAP-stamina.value);
 if(!gained)return {ok:false,reason:'Stamina already full. Tonic was not used.'};
 return {ok:true,gained,save:{...save,workshop:{...work,tonics:work.tonics-1},recovery:{...recovery,lastBrew:now},stamina:{value:stamina.value+gained,updatedAt:stamina.value+gained===STAMINA_CAP?now:stamina.updatedAt}}};
}
/** A planning bookmark only. It never reserves materials or automatically starts an order. */
export function setCraftingGoal(save,recipeId,quantity=1){
 const work=normalizeWorkshop(save.workshop);
 if(recipeId===null)return {ok:true,save:{...save,workshop:{...work,goal:null}}};
 if(!RECIPES.some(r=>r.id===recipeId)||!CRAFT_QUANTITIES.includes(quantity))return {ok:false,reason:'Choose a supported crafting goal.'};
 return {ok:true,save:{...save,workshop:{...work,goal:{recipeId,quantity}}}};
}
