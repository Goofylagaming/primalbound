import {savedGearIds} from './gearProtection.js';
/** Pure salvage calculations shared by the UI and the save updater.
 * No randomness, network calls or mutations: confirmation never spends anything.
 */
const BASE_RETURNS=Object.freeze({
 Common:{bones:45,stones:2},Rare:{bones:150,stones:5},
 Epic:{bones:450,stones:12},Legendary:{bones:1300,stones:25}
});
export function equippedGearIds(inventory){
 return new Set(Object.values(inventory?.equipped||{})
  .filter(slots=>slots&&typeof slots==="object")
  .flatMap(slots=>Object.values(slots)));
}
export function salvageValue(item,definition){
 const base=BASE_RETURNS[definition?.rarity];
 if(!base||!Number.isInteger(item?.level)||item.level<1||item.level>10)return null;
 return {bones:base.bones+(item.level-1)*50,stones:base.stones+(item.level-1)*2};
}
export function quoteGearSalvage(save,selection,catalog){
 const input=typeof selection==="string"?[selection]:selection;
 if(!Array.isArray(input)||input.length===0)return {ok:false,reason:"Select unequipped gear to break down."};
 if(input.length>1000||input.some(id=>typeof id!=="string"||!id||id.length>100))
  return {ok:false,reason:"Invalid equipment selection."};
 const ids=[...new Set(input)];
 const inventory=save?.inventory;
 if(!Array.isArray(inventory?.items)||!Array.isArray(catalog))return {ok:false,reason:"Equipment inventory is unavailable."};
 const protectedBuilds=savedGearIds(save);
 const equipped=equippedGearIds(inventory),definitions=new Map(catalog.map(d=>[d.id,d]));
 const items=[];let bones=0,stones=0,legendary=0;
 for(const uid of ids){
  const matches=inventory.items.filter(item=>item?.uid===uid);
  if(matches.length!==1)return {ok:false,reason:"An item changed or is no longer in your inventory. Review your selection."};
  if(equipped.has(uid))return {ok:false,reason:"Unequip selected gear before breaking it down. Nothing was removed."};
  if(matches[0].locked===true)return {ok:false,reason:"A selected item is locked. Unlock it in the Armoury first. Nothing was removed."};
  if(protectedBuilds.has(uid))return {ok:false,reason:"A selected item is used by a saved equipment build. Replace or remove that preset first. Nothing was removed."};
  const item=matches[0],definition=definitions.get(item.baseId),reward=salvageValue(item,definition);
  if(!reward)return {ok:false,reason:"An item has invalid equipment data. Nothing was removed."};
  items.push({uid,name:definition.name,rarity:definition.rarity,level:item.level,reward});
  bones+=reward.bones;stones+=reward.stones;
  if(definition.rarity==="Legendary")legendary++;
 }
 return {ok:true,ids,items,count:ids.length,legendary,reward:{bones,stones}};
}
export function salvageGearSelection(save,selection,catalog){
 // Re-quote against the latest save. A stale selection is rejected atomically.
 const quote=quoteGearSalvage(save,selection,catalog);
 if(!quote.ok)return quote;
 const bones=save.bones,stones=save.idle?.stones??0;
 if(!Number.isFinite(bones)||bones<0||!Number.isFinite(stones)||stones<0||
    bones+quote.reward.bones>Number.MAX_SAFE_INTEGER||stones+quote.reward.stones>Number.MAX_SAFE_INTEGER)
  return {ok:false,reason:"Invalid resource balances. Nothing was removed."};
 const removed=new Set(quote.ids);
 return {...quote,save:{...save,bones:bones+quote.reward.bones,
  idle:{...save.idle,stones:stones+quote.reward.stones},
  inventory:{...save.inventory,items:save.inventory.items.filter(item=>!removed.has(item.uid))}}};
}
