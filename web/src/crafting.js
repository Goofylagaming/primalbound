import {facilityLevel,craftingDuration} from "./facilityState.js";
/** Timed, resource-reserved workshop orders. Results are granted on explicit
 * collection, never by rendering or by polling. One order at a time.
 */
import {addSkillActions,normalizeCampSkills,skillProgress,masteryProgress,xpForLevel,SKILL_CAP} from './campSkills.js';
import {inventoryCapacity,gearDefinition} from './equipment.js';
import {STAMINA_CAP,settleStamina} from './progression.js';
import {BREW_AMOUNT,BREW_COOLDOWN_MS,normalizeRecovery,brewReadyIn} from './staminaRecovery.js';
export const CRAFT_QUANTITIES=[1,5,10];
export const RECIPES=[
 {id:'field-tonic',name:'Field Tonic',level:1,stage:1,seconds:30,xp:20,cost:{bones:250,herbs:8,stones:0},output:'tonic',description:'+25 stamina when consumed. Shares the Herb Tonic cooldown.'},
 {id:'razor-claws',name:'Razor Claws',level:1,stage:1,seconds:45,xp:20,cost:{bones:220,herbs:0,stones:5},output:'claws',description:'+1 existing camp damage tier (+10% per tier).'},
 {id:'scale-guard',name:'Scale Guard',level:1,stage:1,seconds:45,xp:20,cost:{bones:180,herbs:8,stones:0},output:'guard',description:'+1 existing camp health tier (+12% per tier).'},
 {id:'flint-kit',name:'Flint Fangs',level:1,stage:1,seconds:40,xp:20,cost:{bones:90,herbs:0,stones:3},gear:'flint-fangs',description:'A simple weapon for an unequipped companion.'},
 {id:'bone-kit',name:'Bone Claws',level:5,stage:1,seconds:60,xp:30,cost:{bones:140,herbs:0,stones:5},gear:'bone-claws',description:'A stronger weapon shaped from ancient remains.'},
 {id:'stone-kit',name:'Stone Shell',level:5,stage:1,seconds:60,xp:30,cost:{bones:140,herbs:0,stones:6},gear:'stone-shell',description:'Basic armour for your frontline.'},
 {id:'iron-kit',name:'Iron Scales',level:10,stage:10,seconds:90,xp:50,cost:{bones:650,herbs:0,stones:20},gear:'iron-scales',description:'Rare armour reinforced at the workshop.'},
 {id:'emblem-kit',name:'Guardian Emblem',level:20,stage:10,seconds:120,xp:70,cost:{bones:800,herbs:12,stones:10},gear:'guardian-emblem',description:'A rare relic to round out a companion’s loadout.'},
 // Standard equipment only: mutant sets and expedition artifacts remain hunt rewards.
 {id:'bark-kit',name:'Bark Plating',level:1,stage:1,seconds:40,xp:20,cost:{bones:90,herbs:6,stones:3},gear:'bark-plating',description:'Weave a light protective shell for a reserve companion.'},
 {id:'amber-kit',name:'Ancient Amber',level:1,stage:1,seconds:45,xp:20,cost:{bones:110,herbs:6,stones:4},gear:'old-amber',description:'Polish a simple relic for a new companion.'},
 {id:'fern-kit',name:'Fern Talisman',level:5,stage:1,seconds:60,xp:30,cost:{bones:125,herbs:8,stones:3},gear:'fern-talisman',description:'Bind herbs and fossil fragments into a woodland relic.'},
 {id:'talons-kit',name:'Serrated Talons',level:10,stage:10,seconds:90,xp:50,cost:{bones:650,herbs:4,stones:18},gear:'serrated-blade',description:'A rare weapon with a small Health contribution.'},
 {id:'ember-kit',name:'Emberjaw',level:25,stage:55,seconds:180,xp:120,cost:{bones:2200,herbs:20,stones:45},gear:'ember-jaw',description:'Shape an epic weapon for your growing hunting pack.'},
 {id:'lava-kit',name:'Lava Harness',level:25,stage:55,seconds:180,xp:120,cost:{bones:2200,herbs:20,stones:55},gear:'lava-harness',description:'Forge epic armour with both Attack and Health.'},
 {id:'heart-kit',name:'Sunken Heart',level:30,stage:80,seconds:240,xp:170,cost:{bones:2800,herbs:45,stones:45},gear:'sunken-heart',description:'Recover a balanced epic relic through patient workshop effort.'},
 {id:'tidal-kit',name:'Tidal Ripper',level:35,stage:100,seconds:300,xp:230,cost:{bones:3600,herbs:30,stones:80},gear:'tidal-ripper',description:'An advanced epic weapon for more demanding encounters.'},
 {id:'glacier-kit',name:'Glacier Mail',level:35,stage:125,seconds:300,xp:230,cost:{bones:3600,herbs:35,stones:100},gear:'glacier-mail',description:'Reinforce your frontline with advanced epic armour.'},
 {id:'winter-kit',name:'Winter Sigil',level:40,stage:155,seconds:420,xp:320,cost:{bones:4200,herbs:70,stones:80},gear:'winter-sigil',description:'Craft an advanced epic relic with a strong Attack contribution.'},
 {id:'sovereign-kit',name:'Prime Sovereign Fang',level:45,stage:190,seconds:540,xp:450,cost:{bones:8000,herbs:60,stones:160},gear:'prime-fang',description:'A standard legendary weapon. Does not replace tier-exclusive artifacts.'},
 {id:'carapace-kit',name:'Primordial Carapace',level:45,stage:190,seconds:540,xp:450,cost:{bones:8000,herbs:70,stones:200},gear:'primordial-carapace',description:'A standard legendary armour piece for a durable companion.'},
 {id:'crown-kit',name:'Prime Crown',level:50,stage:220,seconds:600,xp:500,cost:{bones:10000,herbs:120,stones:180},gear:'prime-crown',description:'The master workshop’s standard legendary relic. Crafting at level 50 still earns mastery actions.'}
];
const int=(value,max)=>Number.isSafeInteger(value)&&value>=0?Math.min(max,value):0;
export const freshWorkshop=()=>({serial:0,tonics:0,job:null,goal:null});
export function normalizeWorkshop(raw){
 const result={serial:int(raw?.serial,1000000000),tonics:int(raw?.tonics,1000000),job:null,goal:null};
 const goal=raw?.goal;
 if(RECIPES.some(r=>r.id===goal?.recipeId)&&CRAFT_QUANTITIES.includes(goal.quantity))result.goal={recipeId:goal.recipeId,quantity:goal.quantity};
 const j=raw?.job,r=RECIPES.find(x=>x.id===j?.recipeId);
 if(!r||!CRAFT_QUANTITIES.includes(j.quantity)||!Number.isSafeInteger(j.startedAt)||j.startedAt<0||!Number.isSafeInteger(j.serial)||j.serial<1||j.serial>result.serial)return result;
 const benchLevel=j.benchLevel===undefined?0:j.benchLevel;
 if(!Number.isSafeInteger(benchLevel)||benchLevel<0||benchLevel>3)return result;
 const allowed=[0,5,10,15].map(percent=>craftingDuration(r.seconds*1000,percent,benchLevel));
 if(!allowed.includes(j.unitMs))return result;
 const id=`order-${j.serial}-${j.startedAt.toString(36)}`;
 if(j.id!==id||!Number.isSafeInteger(j.readyAt)||j.readyAt!==j.startedAt+j.unitMs*j.quantity)return result;
 result.job={id,serial:j.serial,recipeId:r.id,quantity:j.quantity,startedAt:j.startedAt,unitMs:j.unitMs,readyAt:j.readyAt,...(benchLevel?{benchLevel}:{})};
 return result;
}
const finiteBalances=save=>[save?.bones,save?.idle?.herbs??0,save?.idle?.stones??0].every(x=>Number.isFinite(x)&&x>=0&&x<=Number.MAX_SAFE_INTEGER);
export function craftingQuote(save,recipeId,quantity,now=Date.now()){
 const r=RECIPES.find(x=>x.id===recipeId);
 if(!r||!CRAFT_QUANTITIES.includes(quantity))return {ok:false,reason:'Choose a recipe and a quantity of 1, 5 or 10.'};
 const state=normalizeCampSkills(save.campSkills),work=normalizeWorkshop(save.workshop),level=skillProgress(state.skills.crafting).level;
 const mastery=masteryProgress(state.skills.crafting),cost=Object.fromEntries(Object.entries(r.cost).map(([k,v])=>[k,v*quantity]));
 const benchLevel=facilityLevel(save,'workbench');
 const unitMs=craftingDuration(r.seconds*1000,mastery.craftPercent,benchLevel);
 const missing=[];
 if(work.job)missing.push('Collect or cancel your current order first.');
 if(level<r.level)missing.push(`Requires Crafting level ${r.level}.`);
 if(!Number.isSafeInteger(save.stage)||save.stage<1||save.stage>10001)missing.push('Invalid campaign progress.');
 if(save.stage<r.stage)missing.push(`Requires campaign stage ${r.stage}.`);
 if(!finiteBalances(save))missing.push('Invalid resource balances.');
 else if(save.bones<cost.bones||(save.idle.herbs||0)<cost.herbs||(save.idle.stones||0)<cost.stones)missing.push('Not enough Bones, Herbs or Stone.');
 if(r.gear&&(save.inventory?.items?.length||0)+quantity>inventoryCapacity(save))missing.push(`Free ${quantity} gear slot${quantity===1?'':'s'} before starting.`);
 if(r.output==='tonic'&&work.tonics+quantity>1000000)missing.push('Tonic storage is full.');
 if(!Number.isSafeInteger(now)||now<0||!Number.isSafeInteger(now+unitMs*quantity)||work.serial>=1000000000)missing.push('Invalid crafting state.');
 return {ok:missing.length===0,reason:missing.join(' '),recipe:r,cost,quantity,unitMs,benchLevel,masteryPercent:mastery.craftPercent,facilityPercent:5*benchLevel,durationMs:unitMs*quantity,xp:Math.min(r.xp*quantity,xpForLevel(SKILL_CAP)-state.skills.crafting.xp)};
}
export function startCrafting(save,recipeId,quantity,now=Date.now(),expectedSerial=save.workshop?.serial??0,expectedReview=null){
 const work=normalizeWorkshop(save.workshop);
 if(expectedSerial!==work.serial)return {ok:false,reason:'The workshop changed. Review the order again.'};
 const quote=craftingQuote(save,recipeId,quantity,now);
 if(!quote.ok)return quote;
 if(expectedReview!==null&&expectedReview!==craftingReviewKey(quote,work.serial))return {ok:false,reason:'Crafting terms changed. Review the order again.'};
 const serial=work.serial+1,job={id:`order-${serial}-${now.toString(36)}`,serial,recipeId,quantity,startedAt:now,unitMs:quote.unitMs,readyAt:now+quote.durationMs,...(quote.benchLevel?{benchLevel:quote.benchLevel}:{})};
 return {ok:true,quote,job,save:{...save,bones:save.bones-quote.cost.bones,idle:{...save.idle,herbs:save.idle.herbs-quote.cost.herbs,stones:save.idle.stones-quote.cost.stones},workshop:{...work,serial,job}}};
}
export function collectCrafting(save,expectedId,now=Date.now()){
 const work=normalizeWorkshop(save.workshop),j=work.job;
 if(!j||j.id!==expectedId)return {ok:false,reason:'This order was already collected or changed.'};
 if(!Number.isSafeInteger(now)||j.readyAt>now)return {ok:false,reason:'Your order is still being crafted.'};
 const r=RECIPES.find(x=>x.id===j.recipeId),quantity=j.quantity;
 let inventory=save.inventory,idle={...save.idle},tonics=work.tonics;
 if(r.gear){
  if(!Array.isArray(inventory?.items)||inventory.items.length+quantity>inventoryCapacity(save))return {ok:false,reason:`Your order is safe. Free ${quantity} gear slots before collecting.`};
  const items=Array.from({length:quantity},(_,i)=>({uid:`crafted-${j.id}-${i}`,baseId:r.gear,level:1,obtainedAt:j.readyAt}));
  if(!gearDefinition(r.gear)||items.some(item=>inventory.items.some(old=>old.uid===item.uid)))return {ok:false,reason:'Crafted gear already exists. Nothing was granted.'};
  inventory={...inventory,items:[...inventory.items,...items]};
 }else if(r.output==='tonic'){
  if(tonics+quantity>1000000)return {ok:false,reason:'Tonic storage is full. Your order is safe.'};
  tonics+=quantity;
 }else{
  const current=idle[r.output]??0;
  if(!Number.isFinite(current)||current<0||current+quantity>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'Invalid camp upgrade balance.'};
  idle[r.output]=current+quantity;
 }
 const before=normalizeCampSkills(save.campSkills),campSkills=addSkillActions(before,'crafting',r.xp*quantity,quantity);
 return {ok:true,recipe:r,quantity,xp:campSkills.skills.crafting.xp-before.skills.crafting.xp,save:{...save,idle,inventory,
  campSkills,workshop:{...work,tonics,job:null}}};
}
export function cancelCrafting(save,expectedId){
 const work=normalizeWorkshop(save.workshop),j=work.job;
 if(!j||j.id!==expectedId)return {ok:false,reason:'This order no longer exists.'};
 const recipe=RECIPES.find(x=>x.id===j.recipeId),refund=Object.fromEntries(Object.entries(recipe.cost).map(([k,v])=>[k,v*j.quantity]));
 if(!finiteBalances(save)||save.bones+refund.bones>Number.MAX_SAFE_INTEGER||save.idle.herbs+refund.herbs>Number.MAX_SAFE_INTEGER||save.idle.stones+refund.stones>Number.MAX_SAFE_INTEGER)return {ok:false,reason:'Invalid resource balances. Order preserved.'};
 return {ok:true,refund,save:{...save,bones:save.bones+refund.bones,idle:{...save.idle,herbs:save.idle.herbs+refund.herbs,stones:save.idle.stones+refund.stones},workshop:{...work,job:null}}};
}
export function useCraftedTonic(save,now=Date.now()){
 const work=normalizeWorkshop(save.workshop),recovery=normalizeRecovery(save.recovery),stamina=settleStamina(save.stamina,now);
 if(!work.tonics)return {ok:false,reason:'No stored tonics. Craft one in the workshop.'};
 if(brewReadyIn(save,now)>0)return {ok:false,reason:'Herb tonic is still cooling down.'};
 const gained=Math.min(BREW_AMOUNT,STAMINA_CAP-stamina.value);
 if(!gained)return {ok:false,reason:'Stamina already full. Tonic was not used.'};
 return {ok:true,gained,save:{...save,workshop:{...work,tonics:work.tonics-1},recovery:{...recovery,lastBrew:now},stamina:{value:stamina.value+gained,updatedAt:stamina.value+gained===STAMINA_CAP?now:stamina.updatedAt}}};
}

/** Compare reviewed costs, output and time; changing a balance still rechecks affordability. */
export function craftingReviewKey(quote,serial){
 if(!quote?.recipe)return null;
 return JSON.stringify([serial,quote.recipe.id,quote.quantity,quote.cost,quote.unitMs,quote.durationMs,quote.xp]);
}
/** A planning bookmark only. It never reserves materials or automatically starts an order. */
export function setCraftingGoal(save,recipeId,quantity=1){
 const work=normalizeWorkshop(save.workshop);
 if(recipeId===null)return {ok:true,save:{...save,workshop:{...work,goal:null}}};
 if(!RECIPES.some(r=>r.id===recipeId)||!CRAFT_QUANTITIES.includes(quantity))return {ok:false,reason:'Choose a supported crafting goal.'};
 return {ok:true,save:{...save,workshop:{...work,goal:{recipeId,quantity}}}};
}
