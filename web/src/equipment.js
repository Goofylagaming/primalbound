import {BASE_GEAR_CAPACITY,MAX_GEAR_CAPACITY,inventoryCapacity} from "./facilityState.js";
export {inventoryCapacity} from "./facilityState.js";
import {SET_EQUIPMENT,setsForBoss,setBonusesForItems,activeSetBonuses} from "./equipmentSets.js";
import {salvageGearSelection} from "./gearSalvage.js";
/**
 * Item and equipment progression for the browser prototype.
 * Inventory and currency are browser-local until a verified save backend is deployed.
 */
export const EQUIPMENT_SLOTS=[
 {id:"fang",label:"Weapon",icon:"⚔"},
 {id:"hide",label:"Armour",icon:"🛡"},
 {id:"relic",label:"Relic",icon:"✦"}
];
export const GEAR_MAX_LEVEL=10;
export const GEAR_STAT_PER_LEVEL=.18;
export const REGULAR_ENCOUNTER_GEAR_CHANCE=.24;
export const GEAR_UPGRADE_BONES_PER_LEVEL=120;
export const GEAR_UPGRADE_STONE_PER_LEVEL=3;
export const gearUpgradeCost=level=>Number.isInteger(level)&&level>=1&&level<GEAR_MAX_LEVEL?
 {bones:GEAR_UPGRADE_BONES_PER_LEVEL*level,stones:GEAR_UPGRADE_STONE_PER_LEVEL*level}:null;
export const INVENTORY_CAP=BASE_GEAR_CAPACITY;
export const TIER_LEGENDARIES=Array.from({length:9},(_,index)=>{
 const tier=index+2,unlock=(tier-1)*1000+1,scale=Math.round(220*Math.pow(1.75,index));
 return [
  {id:"tier-"+tier+"-fang",name:"Tier "+tier+" Sovereign Fang",slot:"fang",rarity:"Legendary",attack:scale,hp:Math.round(scale*.3),unlock,icon:"⚔",expeditionTier:tier,description:"An apex weapon earned from genetic guardians."},
  {id:"tier-"+tier+"-hide",name:"Tier "+tier+" Ancient Carapace",slot:"hide",rarity:"Legendary",attack:Math.round(scale*.2),hp:scale*3,unlock,icon:"🛡",expeditionTier:tier,description:"Unbreakable expedition-forged scales."},
  {id:"tier-"+tier+"-relic",name:"Tier "+tier+" Primal Relic",slot:"relic",rarity:"Legendary",attack:Math.round(scale*.55),hp:Math.round(scale*1.1),unlock,icon:"✦",expeditionTier:tier,description:"Rift power recovered from an ancient guardian."}
 ];
}).flat();
export const EQUIPMENT=[
 {id:"flint-fangs",name:"Flint Fangs",slot:"fang",rarity:"Common",attack:8,hp:0,unlock:1,icon:"🦷",description:"Sharpened prehistoric fangs."},
 {id:"bone-claws",name:"Bone Claws",slot:"fang",rarity:"Common",attack:14,hp:0,unlock:1,icon:"⚔",description:"An old hunter's claws."},
 {id:"serrated-blade",name:"Serrated Talons",slot:"fang",rarity:"Rare",attack:26,hp:8,unlock:10,icon:"🦴",description:"Honed against the teeth of mighty predators."},
 {id:"ember-jaw",name:"Emberjaw",slot:"fang",rarity:"Epic",attack:48,hp:15,unlock:55,icon:"🔥",description:"Burning strength from the Ashen Badlands."},
 {id:"tidal-ripper",name:"Tidal Ripper",slot:"fang",rarity:"Epic",attack:66,hp:24,unlock:100,icon:"🌊",description:"A weapon tempered in ancient currents."},
 {id:"prime-fang",name:"Prime Sovereign Fang",slot:"fang",rarity:"Legendary",attack:110,hp:40,unlock:190,icon:"👑",description:"A relic of the oldest apex hunters."},
 {id:"bark-plating",name:"Bark Plating",slot:"hide",rarity:"Common",attack:0,hp:48,unlock:1,icon:"🌿",description:"A woven shell of protective bark."},
 {id:"stone-shell",name:"Stone Shell",slot:"hide",rarity:"Common",attack:0,hp:83,unlock:1,icon:"🪨",description:"Primitive fossil armour."},
 {id:"iron-scales",name:"Iron Scales",slot:"hide",rarity:"Rare",attack:6,hp:135,unlock:10,icon:"🛡",description:"Resilient plates harvested from hardened prey."},
 {id:"lava-harness",name:"Lava Harness",slot:"hide",rarity:"Epic",attack:16,hp:235,unlock:55,icon:"🌋",description:"Forged beside volcanic rivers."},
 {id:"glacier-mail",name:"Glacier Mail",slot:"hide",rarity:"Epic",attack:22,hp:345,unlock:125,icon:"❄",description:"Frozen hide resistant to crushing blows."},
 {id:"primordial-carapace",name:"Primordial Carapace",slot:"hide",rarity:"Legendary",attack:40,hp:550,unlock:190,icon:"👑",description:"The armour of a forgotten titan."},
 {id:"old-amber",name:"Ancient Amber",slot:"relic",rarity:"Common",attack:5,hp:22,unlock:1,icon:"🟡",description:"Warm ancient resin humming with life."},
 {id:"fern-talisman",name:"Fern Talisman",slot:"relic",rarity:"Common",attack:7,hp:18,unlock:1,icon:"🍃",description:"An offering from the first grove."},
 {id:"guardian-emblem",name:"Guardian Emblem",slot:"relic",rarity:"Rare",attack:17,hp:65,unlock:10,icon:"🏅",description:"Resonates with your guardian victories."},
 {id:"sunken-heart",name:"Sunken Heart",slot:"relic",rarity:"Epic",attack:38,hp:110,unlock:80,icon:"💠",description:"A pulsing jewel from flooded ruins."},
 {id:"winter-sigil",name:"Winter Sigil",slot:"relic",rarity:"Epic",attack:51,hp:155,unlock:155,icon:"❄",description:"A sigil that defies the cold."},
 {id:"prime-crown",name:"Prime Crown",slot:"relic",rarity:"Legendary",attack:90,hp:225,unlock:220,icon:"✦",description:"A symbol of absolute dominion."}
].concat(TIER_LEGENDARIES,SET_EQUIPMENT);
export const RARITY_COLOUR={Common:"#b9cbb3",Rare:"#8fcae6",Epic:"#ca9cf6",Legendary:"#eac477"};
const GEAR_BY_ID=new Map(EQUIPMENT.map(item=>[item.id,item]));
export const gearDefinition=id=>GEAR_BY_ID.get(id);
export const itemNumbers=item=>{
 const def=gearDefinition(item?.baseId);
 if(!def)return {attack:0,hp:0};
 const level=Math.max(1,Math.min(GEAR_MAX_LEVEL,Number(item.level)||1));
 return {attack:Math.round(def.attack*(1+(level-1)*GEAR_STAT_PER_LEVEL)),hp:Math.round(def.hp*(1+(level-1)*GEAR_STAT_PER_LEVEL))};
};
export function inventoryFresh(){
 return {items:[
  {uid:"starter-weapon",baseId:"flint-fangs",level:1,obtainedAt:0},
  {uid:"starter-armor",baseId:"bark-plating",level:1,obtainedAt:0},
  {uid:"starter-relic",baseId:"old-amber",level:1,obtainedAt:0}
 ],equipped:{rex:{fang:"starter-weapon"},tri:{hide:"starter-armor"},raptor:{relic:"starter-relic"}}};
}
export function normalizeInventory(raw,ownedIds=[],capacity=INVENTORY_CAP){
 const cap=Number.isSafeInteger(capacity)&&capacity>=INVENTORY_CAP&&capacity<=MAX_GEAR_CAPACITY?capacity:INVENTORY_CAP;
 const fallback=inventoryFresh();
 if(!raw||typeof raw!=="object"||!Array.isArray(raw.items))return fallback;
 const seen=new Set();
 const items=raw.items.filter(x=>{
  if(!x||typeof x.uid!=="string"||x.uid.length>100||seen.has(x.uid)||!gearDefinition(x.baseId))return false;
  seen.add(x.uid);return true;
 }).slice(0,cap).map(x=>({
  uid:x.uid,baseId:x.baseId,level:Math.max(1,Math.min(10,Math.floor(Number(x.level)||1))),
  obtainedAt:Math.max(0,Number(x.obtainedAt)||0),...(x.locked===true?{locked:true}:{})
 }));
 const lookup=new Map(items.map(x=>[x.uid,x]));
 const equipped={},used=new Set(),owned=new Set(ownedIds);
 if(raw.equipped&&typeof raw.equipped==="object"){
  for(const [dinoId,slots] of Object.entries(raw.equipped)){
   if(!owned.has(dinoId)||!slots||typeof slots!=="object")continue;
   for(const slot of EQUIPMENT_SLOTS.map(x=>x.id)){
    const uid=slots[slot],item=lookup.get(uid);
    if(!item||gearDefinition(item.baseId).slot!==slot||used.has(uid))continue;
    if(!equipped[dinoId])equipped[dinoId]={};
    equipped[dinoId][slot]=uid;used.add(uid);
   }
  }
 }
 return {items,equipped};
}
export function equippedItems(dinoId,inventory){
 const slots=inventory?.equipped?.[dinoId]||{};
 const items=inventory?.items||[];
 return Object.entries(slots).map(([slot,uid])=>items.find(x=>x.uid===uid&&gearDefinition(x.baseId)?.slot===slot)).filter(Boolean);
}
export function equipmentSetBonuses(dinoId,inventory){
 return setBonusesForItems(equippedItems(dinoId,inventory));
}
export function equipmentStats(dinoId,inventory){
 const items=equippedItems(dinoId,inventory),bonus=setBonusesForItems(items);
 const raw=items.reduce((acc,item)=>{const s=itemNumbers(item);return {attack:acc.attack+s.attack,hp:acc.hp+s.hp};},{attack:0,hp:0});
 return {attack:Math.round(raw.attack*(1+bonus.attack)),hp:Math.round(raw.hp*(1+bonus.hp))};
}
/** Compare total equipment contribution, including two-piece bonuses, not base creature stats. */
export function compareGear(save,dinoId,uid){
 const result=equipGear(save,dinoId,uid);
 if(!result.ok)return result;
 const before=equipmentStats(dinoId,save.inventory),after=equipmentStats(dinoId,result.save.inventory);
 const old=activeSetBonuses(equipmentSetBonuses(dinoId,save.inventory).sets);
 const next=activeSetBonuses(equipmentSetBonuses(dinoId,result.save.inventory).sets);
 return {ok:true,before,after,delta:{attack:after.attack-before.attack,hp:after.hp-before.hp},
  lost:old.filter(b=>!next.some(n=>n.key===b.key)),gained:next.filter(b=>!old.some(n=>n.key===b.key))};
}
export function equipGear(save,dinoId,uid){
 const inventory=save.inventory;
 if(!save.dinos?.some(x=>x.id===dinoId&&x.owned))return {ok:false,reason:"Recruit this dinosaur first."};
 const item=inventory?.items?.find(x=>x.uid===uid);
 const def=gearDefinition(item?.baseId);
 if(!item||!def)return {ok:false,reason:"Item not found."};
 for(const [owner,slots] of Object.entries(inventory.equipped||{})){
  if(owner!==dinoId&&Object.values(slots).includes(uid))return {ok:false,reason:"Unequip this item from its current dinosaur first."};
 }
 return {ok:true,save:{...save,inventory:{...inventory,equipped:{...inventory.equipped,[dinoId]:{...(inventory.equipped[dinoId]||{}),[def.slot]:uid}}}}};
}
/** Conservative auto-equip: improve equipment Attack + Health/5 without losing
 * an active two/three-piece bonus. Other dinosaurs' items are never taken.
 * This is not a simulation of every combat style; new sets may be fitted manually.
 */
export function autoEquipBest(save,dinoIds){
 const ids=new Set(Array.isArray(dinoIds)?dinoIds:[dinoIds]);
 const selected=(save.dinos||[]).filter(d=>ids.has(d.id)&&d.owned);
 if(!selected.length)return {ok:false,reason:"Select a recruited dinosaur."};
 const inv=save.inventory;
 if(!inv||!Array.isArray(inv.items))return {ok:false,reason:"No equipment inventory available."};
 let current={...save,inventory:{...inv,equipped:Object.fromEntries(Object.entries(inv.equipped||{}).map(([id,slots])=>[id,{...slots}]))}},count=0;
 for(const d of selected){
  for(const {id:slot} of EQUIPMENT_SLOTS){
   const candidates=current.inventory.items.filter(item=>gearDefinition(item.baseId)?.slot===slot);
   let best=null,bestGain=0;
   for(const item of candidates){
    if(current.inventory.equipped[d.id]?.[slot]===item.uid)continue;
    const comparison=compareGear(current,d.id,item.uid);
    if(!comparison.ok||comparison.lost.length)continue;
    const gain=comparison.delta.attack+comparison.delta.hp/5;
    if(gain>bestGain||(gain>0&&gain===bestGain&&best&&item.uid.localeCompare(best.uid)<0)){best=item;bestGain=gain;}
   }
   if(best){current=equipGear(current,d.id,best.uid).save;count++;}
  }
 }
 if(!count)return {ok:false,reason:"No available equipment improves this loadout without breaking an active set bonus.",equipped:0};
 return {ok:true,equipped:count,save:current};
}
export function unequipGear(save,dinoId,slot){
 if(!EQUIPMENT_SLOTS.some(s=>s.id===slot))return {ok:false,reason:"Invalid equipment slot."};
 const current=save.inventory?.equipped?.[dinoId];
 if(!current?.[slot])return {ok:false,reason:"Slot is already empty."};
 const {[slot]:unused,...rest}=current;
 return {ok:true,save:{...save,inventory:{...save.inventory,equipped:{...save.inventory.equipped,[dinoId]:rest}}}};
}
/** Accepts one UID or an explicit list; always revalidates the current save. */
export function salvageGear(save,selection){
 return salvageGearSelection(save,selection,EQUIPMENT);
}
export function upgradeGear(save,uid){
 const inv=save.inventory,item=inv?.items?.find(x=>x.uid===uid);
 if(!item)return {ok:false,reason:"Equipment item not found."};
 const cost=gearUpgradeCost(item.level);
 if(!cost)return {ok:false,reason:`Equipment has reached level ${GEAR_MAX_LEVEL}.`};
 if(save.bones<cost.bones)return {ok:false,reason:"Requires "+cost.bones+" Bones."};
 if((save.idle?.stones||0)<cost.stones)return {ok:false,reason:"Requires "+cost.stones+" Stone."};
 return {ok:true,cost,save:{...save,bones:save.bones-cost.bones,idle:{...save.idle,stones:save.idle.stones-cost.stones},inventory:{...inv,items:inv.items.map(x=>x.uid===uid?{...x,level:x.level+1}:x)}}};
}
export function awardGear(save,items){
 const inv=save.inventory||inventoryFresh();
 const remaining=Math.max(0,inventoryCapacity(save)-inv.items.length);
 const added=items.slice(0,remaining).filter(x=>x&&gearDefinition(x.baseId));
 return {...save,inventory:{...inv,items:[...inv.items,...added]}};
}
let itemSerial=0;
export function makeGear(baseId,obtainedAt=Date.now()){
 if(!gearDefinition(baseId))return null;
 const uid=typeof globalThis.crypto?.randomUUID==="function"?globalThis.crypto.randomUUID():
   "item-"+obtainedAt.toString(36)+"-"+(++itemSerial).toString(36)+"-"+Math.random().toString(36).slice(2,11);
 return {uid,baseId,level:1,obtainedAt};
}
/** Reserve two inventory spaces for a guardian's normal and exclusive drops. */
export function hasMutantLootCapacity(save,encounter,runs=1){
 if(!encounter?.mutation)return true;
 if(!Number.isInteger(runs)||runs<1||runs>10)return false;
 const needed=runs+(runs===1&&encounter.global>=save.stage?1:0);
 return (save.inventory?.items?.length||0)<=inventoryCapacity(save)-needed;
}
/** Guaranteed once-only tier artifact for the first clear of a mutant guardian. */
export function firstClearGuardianGear(encounter,now=Date.now()){
 if(!encounter?.mutation||!encounter.boss||!Number.isSafeInteger(encounter.tier)||encounter.tier<2)return [];
 const slot=["fang","hide","relic"][(encounter.biome+Math.floor(encounter.level/10))%3];
 const item=makeGear("tier-"+encounter.tier+"-"+slot,now);
 return item?[item]:[];
}
/** Bosses always drop gear. Regular encounters have a 24% roll per run. */
export function rollEncounterLoot(encounter,runs=1,random=Math.random,now=Date.now()){
 if(!encounter||!Number.isInteger(runs)||runs<1||runs>10)return [];
 const target=encounter.boss&&Number.isInteger(encounter.tier)&&encounter.tier>=2&&encounter.tier<=10?setsForBoss(encounter.mutation?.id):[];
 if(target.length){
  const pool=SET_EQUIPMENT.filter(item=>item.expeditionTier===encounter.tier&&target.some(set=>set.id===item.setId));
  return Array.from({length:runs},(_,i)=>{
   const roll=Math.max(0,Math.min(.999999,Number(random())||0));
   return makeGear(pool[Math.floor(roll*pool.length)].id,now+i);
  });
 }
 const eligible=EQUIPMENT.filter(x=>!x.setId&&x.unlock<=encounter.global);
 const weighted=eligible.filter(x=>{
  if(x.rarity==="Legendary")return encounter.global>=x.unlock&&encounter.boss;
  return true;
 });
 const results=[];
 for(let i=0;i<runs;i++){
  if(!encounter.boss&&random()>=REGULAR_ENCOUNTER_GEAR_CHANCE)continue;
  const rarityRoll=random();
  const wanted=encounter.boss&&encounter.global>=180&&rarityRoll<.09?"Legendary":
     encounter.global>=55&&rarityRoll<.16?"Epic":encounter.global>=10&&rarityRoll<.50?"Rare":"Common";
  const candidates=weighted.filter(x=>x.rarity===wanted);
  const pool=candidates.length?candidates:weighted.filter(x=>x.rarity==="Common");
  if(!pool.length)continue;
  const chosen=pool[Math.min(pool.length-1,Math.floor(random()*pool.length))];
  results.push(makeGear(chosen.id,now+i));
 }
 return results.filter(Boolean);
}
export function rollDungeonLoot(dungeon,victory,random=Math.random,now=Date.now(),clearedStage=0){
 if(!victory||!dungeon||!Number.isSafeInteger(clearedStage)||clearedStage<0)return [];
 const min=dungeon.minStage||1;
 const rarity=min>=120?"Epic":min>=55?"Rare":"Common";
 const candidates=EQUIPMENT.filter(x=>!x.setId&&x.rarity===rarity&&x.unlock<=min+30&&x.unlock<=clearedStage);
 if(!candidates.length)return [];
 return [makeGear(candidates[Math.min(candidates.length-1,Math.floor(random()*candidates.length))].id,now)];
}

/** Lock protects breakdown only; locked gear can still be equipped and upgraded. */
export function setGearLocked(save,uid,locked){
 if(typeof uid!=="string"||typeof locked!=="boolean")return {ok:false,reason:"Invalid gear lock request."};
 if(!save.inventory?.items?.some(item=>item.uid===uid))return {ok:false,reason:"Equipment item not found."};
 return {ok:true,save:{...save,inventory:{...save.inventory,items:save.inventory.items.map(item=>{
  if(item.uid!==uid)return item;
  const {locked:old,...rest}=item;
  return locked?{...rest,locked:true}:rest;
 })}}};
}
