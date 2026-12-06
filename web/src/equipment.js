import {savedGearIds} from './gearProtection.js';
export {awardCampaignVictory,campaignSpotlightBones} from './campaignRewards.js';
import {SET_EQUIPMENT,setsForBoss,activeSetBonuses} from "./equipmentSets.js";
import {salvageGearSelection} from "./gearSalvage.js";
import {EQUIPMENT,EQUIPMENT_SLOTS,GEAR_MAX_LEVEL,REGULAR_ENCOUNTER_GEAR_CHANCE,gearUpgradeCost,gearDefinition,inventoryFresh,inventoryCapacity,TIER_LEGENDARIES,equipmentSetBonuses,equipmentStats} from "./equipmentCatalog.js";
export * from "./equipmentCatalog.js";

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
export function duplicateSetUpgrade(save,targetUid,donorUid,expectedLevel){
 const inv=save.inventory;
 const target=inv?.items?.find(item=>item.uid===targetUid),donor=inv?.items?.find(item=>item.uid===donorUid);
 const def=gearDefinition(target?.baseId),cost=target&&gearUpgradeCost(target.level);
 const equipped=Object.values(inv?.equipped??{}).some(slots=>Object.values(slots).includes(donorUid));
 if(!def?.setId||!donor||targetUid===donorUid||target.baseId!==donor.baseId||target.level!==expectedLevel||donor.level!==1||donor.locked||equipped||savedGearIds(save).has(donorUid)||!cost)return {ok:false,reason:'The selected pieces changed or the spare is protected.'};
 if(save.stage<=def.unlock)return {ok:false,reason:'Clear stage '+def.unlock+' before upgrading this set piece.'};
 if(save.bones<cost.bones)return {ok:false,reason:'Requires '+cost.bones+' Bones.'};
 return {ok:true,save:{...save,bones:save.bones-cost.bones,inventory:{...inv,items:inv.items.filter(item=>item.uid!==donorUid).map(item=>item.uid===targetUid?{...item,level:item.level+1}:item)}}};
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
 const eligible=EQUIPMENT.filter(x=>!x.setId&&!x.ancientId&&x.unlock<=encounter.global);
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
 const candidates=dungeon.tier>=2?TIER_LEGENDARIES.filter(x=>x.expeditionTier===dungeon.tier&&x.unlock<=clearedStage):EQUIPMENT.filter(x=>!x.setId&&!x.ancientId&&x.rarity===rarity&&x.unlock<=min+30&&x.unlock<=clearedStage);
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
