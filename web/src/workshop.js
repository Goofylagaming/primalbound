/** Prepaid, persistent crafting orders. Claiming—not previewing—awards outputs/XP. */
import {normalizeSkills,skillLevel,actionMastery,awardSkill} from './campSkills.js';
import {gearDefinition,INVENTORY_CAP} from './equipment.js';
import {settleStamina,STAMINA_CAP} from './progression.js';
export const MAX_CRAFT_BATCH=25;
export const TONIC_STAMINA=25;
export const RECIPES=[
 {id:'field-tonic',name:'Field Tonic',level:1,ms:90000,xp:20,cost:{bones:250,herbs:8,stones:0},type:'tonic',description:'Store a dose for later. Restores up to 25 stamina without the instant-brew cooldown.',icon:'FlaskConical'},
 {id:'bone-claws',name:'Bone Claws',level:1,ms:120000,xp:25,cost:{bones:90,herbs:0,stones:6},type:'gear',baseId:'bone-claws',description:'A dependable weapon for a new companion.',icon:'Swords'},
 {id:'stone-shell',name:'Stone Shell',level:5,ms:180000,xp:40,cost:{bones:120,herbs:0,stones:10},type:'gear',baseId:'stone-shell',description:'Durable armour hewn from the outpost’s gathered stone.',icon:'Shield'},
 {id:'fern-talisman',name:'Fern Talisman',level:10,ms:180000,xp:50,cost:{bones:100,herbs:8,stones:2},type:'gear',baseId:'fern-talisman',description:'A simple relic woven from the forest’s offerings.',icon:'Leaf'},
 {id:'serrated-talons',name:'Serrated Talons',level:15,ms:240000,xp:70,cost:{bones:300,herbs:2,stones:15},type:'gear',baseId:'serrated-blade',description:'Rare talons sharpened for the hunt.',icon:'Swords'}
];
const uint=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
export function normalizeWorkshop(raw){
 let order=null;
 const o=raw?.order,r=RECIPES.find(r=>r.id===o?.recipeId);
 if(r&&typeof o.id==='string'&&/^craft-[a-zA-Z0-9-]{1,70}$/.test(o.id)&&Number.isSafeInteger(o.quantity)&&o.quantity>=1&&o.quantity<=MAX_CRAFT_BATCH&&
  Number.isSafeInteger(o.claimed)&&o.claimed>=0&&o.claimed<o.quantity&&Number.isFinite(o.startedAt)&&o.startedAt>=0&&o.startedAt<1e15&&
  Number.isSafeInteger(o.unitMs)&&o.unitMs>=Math.round(r.ms*.85)&&o.unitMs<=r.ms){
  order={id:o.id,recipeId:r.id,quantity:o.quantity,claimed:o.claimed,startedAt:o.startedAt,unitMs:o.unitMs};
 }
 return {version:1,tonics:uint(raw?.tonics,9999),order};
}
export function quoteCraft(save,recipeId,quantity){
 const recipe=RECIPES.find(r=>r.id===recipeId);
 if(!recipe)return {ok:false,reason:'Unknown crafting recipe.'};
 if(!Number.isSafeInteger(quantity)||quantity<1||quantity>MAX_CRAFT_BATCH)return {ok:false,reason:'Choose between 1 and 25 items.'};
 const skills=normalizeSkills(save.skills),mastery=actionMastery(skills.actions[recipeId]);
 const cost=Object.fromEntries(Object.entries(recipe.cost).map(([key,n])=>[key,n*quantity]));
 const unitMs=Math.round(recipe.ms*(1-mastery.speed/100));
 const reason=normalizeWorkshop(save.workshop).order?'Finish or cancel your current order first.':
  skillLevel(skills.xp.crafting)<recipe.level?`Requires Crafting level ${recipe.level}.`:
  save.bones<cost.bones||(save.idle?.herbs||0)<cost.herbs||(save.idle?.stones||0)<cost.stones?'Not enough materials for this batch.':'';
 return {ok:!reason,reason,recipe,quantity,cost,unitMs,totalMs:unitMs*quantity,mastery};
}
export function startCraft(save,recipeId,quantity,now=Date.now(),orderId='craft-'+now.toString(36)){
 const q=quoteCraft(save,recipeId,quantity);
 if(!q.ok)return q;
 if(!Number.isFinite(now)||now<0||!/^craft-[a-zA-Z0-9-]{1,70}$/.test(orderId))return {ok:false,reason:'Invalid crafting order.'};
 const workshop=normalizeWorkshop(save.workshop);
 return {ok:true,...q,save:{...save,bones:save.bones-q.cost.bones,
  idle:{...save.idle,herbs:save.idle.herbs-q.cost.herbs,stones:save.idle.stones-q.cost.stones},
  workshop:{...workshop,order:{id:orderId,recipeId,quantity,claimed:0,startedAt:now,unitMs:q.unitMs}}}};
}
export function craftingStatus(save,now=Date.now()){
 const workshop=normalizeWorkshop(save.workshop),o=workshop.order;
 if(!o)return null;
 const recipe=RECIPES.find(r=>r.id===o.recipeId),elapsed=Math.max(0,now-o.startedAt);
 const complete=Math.min(o.quantity,Math.floor(elapsed/o.unitMs));
 return {...o,recipe,complete,ready:Math.max(0,complete-o.claimed),progress:complete===o.quantity?100:elapsed%o.unitMs/o.unitMs*100,
  nextMs:complete===o.quantity?0:o.unitMs-elapsed%o.unitMs,totalRemainingMs:Math.max(0,o.quantity*o.unitMs-elapsed)};
}
export function collectCraft(save,now=Date.now()){
 const q=craftingStatus(save,now);
 if(!q||!q.ready)return {ok:false,reason:'No completed items to collect yet.'};
 const w=normalizeWorkshop(save.workshop),items=save.inventory?.items||[];
 const capacity=q.recipe.type==='gear'?Math.max(0,INVENTORY_CAP-items.length):9999-w.tonics;
 const amount=Math.min(q.ready,capacity);
 if(!amount)return {ok:false,reason:q.recipe.type==='gear'?'Armoury full. Break down spare gear; your crafted items are safe here.':'Tonic storage is full. Use a tonic before collecting.'};
 let inventory=save.inventory;
 if(q.recipe.type==='gear'){
  if(!gearDefinition(q.recipe.baseId))return {ok:false,reason:'This recipe’s equipment is unavailable.'};
  const output=Array.from({length:amount},(_,i)=>({uid:`${q.id}-${q.claimed+i}`,baseId:q.recipe.baseId,level:1,obtainedAt:q.startedAt+(q.claimed+i+1)*q.unitMs}));
  if(output.some(item=>items.some(old=>old.uid===item.uid)))return {ok:false,reason:'Crafted item identity conflict; nothing was changed.'};
  inventory={...inventory,items:[...items,...output]};
 }
 const claimed=q.claimed+amount;
 return {ok:true,amount,recipe:q.recipe,xp:amount*q.recipe.xp,save:{...save,inventory,
  skills:awardSkill(save.skills,'crafting',q.recipe.id,amount,q.recipe.xp),
  workshop:{...w,tonics:w.tonics+(q.recipe.type==='tonic'?amount:0),order:claimed===q.quantity?null:{...w.order,claimed}}}};
}
export function cancelCraft(save,now=Date.now()){
 const q=craftingStatus(save,now);
 if(!q)return {ok:false,reason:'No crafting order to cancel.'};
 if(q.ready)return {ok:false,reason:'Collect completed items before cancelling the unfinished batch.'};
 const amount=q.quantity-q.claimed,cost=Object.fromEntries(Object.entries(q.recipe.cost).map(([k,n])=>[k,n*amount]));
 return {ok:true,refund:cost,save:{...save,bones:save.bones+cost.bones,idle:{...save.idle,herbs:save.idle.herbs+cost.herbs,stones:save.idle.stones+cost.stones},workshop:{...normalizeWorkshop(save.workshop),order:null}}};
}
export function drinkTonic(save,now=Date.now()){
 const w=normalizeWorkshop(save.workshop),stamina=settleStamina(save.stamina,now);
 if(!w.tonics)return {ok:false,reason:'Craft and collect a Field Tonic first.'};
 const gained=Math.min(TONIC_STAMINA,STAMINA_CAP-stamina.value);
 if(!gained)return {ok:false,reason:'Stamina is full. Your tonic was not used.'};
 return {ok:true,gained,save:{...save,workshop:{...w,tonics:w.tonics-1},stamina:{value:stamina.value+gained,updatedAt:stamina.value+gained===STAMINA_CAP?now:stamina.updatedAt}}};
}
/** Preserve the existing instant camp upgrades and prices; these do not award skill XP. */
export function upgradeCamp(save,type){
 const cost=type==='claws'?{bones:220,herbs:0,stones:5}:type==='guard'?{bones:180,herbs:8,stones:0}:null;
 if(!cost)return {ok:false,reason:'Unknown camp upgrade.'};
 if(save.bones<cost.bones||save.idle.herbs<cost.herbs||save.idle.stones<cost.stones)return {ok:false,reason:`Need ${cost.bones} Bones, ${cost.herbs} Herbs and ${cost.stones} Stone.`};
 return {ok:true,save:{...save,bones:save.bones-cost.bones,idle:{...save.idle,herbs:save.idle.herbs-cost.herbs,stones:save.idle.stones-cost.stones,[type]:(save.idle[type]||0)+1}}};
}
