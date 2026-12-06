import {flushSync} from 'react-dom';
import {BUILD_SLOTS,EQUIPMENT_BUILD_LIMIT,normalizeEquipmentBuilds} from './equipmentBuildState.js';
import {validCompanionName} from './companionName.js';
import {gearDefinition,equipmentStats,equipmentSetBonuses} from './equipmentCatalog.js';
import {activeSetBonuses} from './equipmentSets.js';
import {speciesForDino} from './game.js';
import {equipmentBuildEditReason,reviewBuildActivation} from './equipmentBuildActivation.js';
export {equipmentBuildEditReason} from './equipmentBuildActivation.js';
const fail=reason=>({ok:false,reason});
const list=x=>Array.isArray(x)?x:[];
/** All requests are rebuilt from the latest inventory; no caller-supplied gear is applied. */
export function reviewEquipmentBuild(save,request,context={}){
 const {kind,slot}=request||{};
 if(!['save','apply','activate','remove'].includes(kind)||!Number.isSafeInteger(slot)||slot<0||slot>=EQUIPMENT_BUILD_LIMIT)return fail('Choose one of the five equipment loadout slots.');
 const applying=kind==='apply'||kind==='activate';
 const state=normalizeEquipmentBuilds(save.equipmentBuilds),old=state.builds.find(b=>b.slot===slot);
 if(kind!=='save'&&!old)return fail('This saved equipment loadout is no longer available.');
 const crew=kind==='save'?request.crew:old.crew;
 if(!Array.isArray(crew)||crew.length<1||crew.length>3||new Set(crew).size!==crew.length||(kind!=='remove'&&!crew.every(id=>save.dinos?.some(d=>d.id===id&&d.owned))))return fail('Every saved crew member must still be owned. No equipment was changed.');
 const names=crew.map(id=>{const d=save.dinos.find(d=>d.id===id);return d?(d.name||speciesForDino(d)?.name||id):id;});
 const items=new Map(list(save.inventory?.items).map(item=>[item.uid,item]));
 const current=crew.map(id=>Object.fromEntries(BUILD_SLOTS.filter(s=>save.inventory?.equipped?.[id]?.[s]!==undefined).map(s=>[s,save.inventory.equipped[id][s]])));
 const name=kind==='save'&&typeof request.name==='string'?request.name.trim().replace(/\s+/g,' '):old?.name;
 if(!validCompanionName(name))return fail('Use a loadout name of 2–24 characters without angle brackets or control characters.');
 const gear=kind==='save'?current:old.gear;
 const build={slot,name,crew:[...crew],gear:gear.map(row=>({...row}))};
 if(normalizeEquipmentBuilds({version:1,builds:[build]}).builds.length!==1)return fail('This equipment loadout is invalid. No equipment was changed.');
 let activation=null;
 if(kind==='activate'){
  const checked=reviewBuildActivation(save,crew,context);if(!checked.ok)return checked;
  activation=checked.activation;
 }else if(applying){
  const reason=equipmentBuildEditReason(save,crew,context);if(reason)return fail(reason);
 }
 // Removal only forgets the preset: missing/salvaged items must never trap a record.
 const details=[];
 if(kind!=='remove')for(let index=0;index<crew.length;index++)for(const s of BUILD_SLOTS){
  const uid=gear[index][s];if(uid===undefined)continue;
  const item=items.get(uid),definition=gearDefinition(item?.baseId);
  if(!item||!definition||definition.slot!==s)return fail('A saved '+s+' item is missing or no longer valid. Restore it or replace this loadout.');
  if(applying&&Object.entries(save.inventory?.equipped||{}).some(([owner,row])=>!crew.includes(owner)&&Object.values(row).includes(uid)))return fail('A saved item is worn by a companion outside this loadout. Unequip it there first.');
  details.push([uid,item.baseId,item.level]);
 }
 const equipped={...save.inventory?.equipped,...Object.fromEntries(crew.map((id,i)=>[id,{...gear[i]}]))};
 const inventory={...save.inventory,equipped};
 const rows=crew.map((id,i)=>({id,name:names[i],slots:BUILD_SLOTS.map(s=>({slot:s,before:describe(items.get(current[i][s])),after:describe(items.get(gear[i][s]))})),before:equipmentStats(id,save.inventory),after:equipmentStats(id,inventory),beforeSets:activeSetBonuses(equipmentSetBonuses(id,save.inventory).sets),afterSets:activeSetBonuses(equipmentSetBonuses(id,inventory).sets)}));
 const choice=kind==='save'?{kind,slot,name,crew:[...crew]}:{kind,slot};
 const token=JSON.stringify(activation?[choice,old||null,names,current,details,rows,activation]:[choice,old||null,names,current,details,rows]);
 return {ok:true,review:{choice,build,rows,token,...(activation?{activation}:{})}};
}
function describe(item){const def=gearDefinition(item?.baseId);return def?{uid:item.uid,name:def.name,level:item.level}:null;}
export function applyEquipmentBuild(save,planned,context={}){
 if(!planned?.ok||!planned.review)return fail('Review the equipment loadout first.');
 const latest=reviewEquipmentBuild(save,planned.review.choice,context);if(!latest.ok)return latest;
 if(JSON.stringify(latest.review)!==JSON.stringify(planned.review))return fail('This loadout, crew or equipment changed. Review it again.');
 const {choice,build,activation}=latest.review;
 if(choice.kind==='apply'||choice.kind==='activate')return {ok:true,review:latest.review,save:{...save,
  inventory:{...save.inventory,equipped:{...save.inventory.equipped,...Object.fromEntries(build.crew.map((id,i)=>[id,{...build.gear[i]}]))}},
  ...(activation?{active:[...activation.after],formation:[...activation.afterFormation]}:{})
 }};
 const state=normalizeEquipmentBuilds(save.equipmentBuilds),remaining=state.builds.filter(b=>b.slot!==choice.slot);
 return {ok:true,review:latest.review,save:{...save,equipmentBuilds:{version:1,builds:(choice.kind==='save'?[...remaining,build]:remaining).sort((a,b)=>a.slot-b.slot)}}};
}
export function equipmentBuildAction({planned,readSave,readContext=()=>({}),setSave}){
 const initial=applyEquipmentBuild(readSave(),planned,readContext());if(!initial.ok)return initial;
 let committed=fail('The equipment change did not commit. Review it again.');
 // Confirmed user actions only: return the final result after current-state validation.
 flushSync(()=>setSave(previous=>{committed=applyEquipmentBuild(previous,planned,readContext());return committed.ok?committed.save:previous;}));
 return committed;
}
