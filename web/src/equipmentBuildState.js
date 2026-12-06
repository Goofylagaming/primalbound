import {validCompanionName} from './companionName.js';
export const EQUIPMENT_BUILD_LIMIT=5;
export const BUILD_SLOTS=['fang','hide','relic'];
export const freshEquipmentBuilds=()=>({version:1,builds:[]});
const id=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9-]{0,99}$/.test(x);
export function normalizeEquipmentBuilds(raw){
 const seen=new Set(),builds=[];
 if(raw?.version!==1||!Array.isArray(raw.builds))return freshEquipmentBuilds();
 for(const b of raw.builds){
  if(!b||!Number.isSafeInteger(b.slot)||b.slot<0||b.slot>=EQUIPMENT_BUILD_LIMIT||seen.has(b.slot)||!validCompanionName(b.name)||!Array.isArray(b.crew)||b.crew.length<1||b.crew.length>3||!b.crew.every(id)||new Set(b.crew).size!==b.crew.length||!Array.isArray(b.gear)||b.gear.length!==b.crew.length)continue;
  const used=new Set();let valid=true;
  for(const row of b.gear){
   if(!row||typeof row!=='object'||Array.isArray(row)||Object.keys(row).some(k=>!BUILD_SLOTS.includes(k))){valid=false;break;}
   for(const uid of Object.values(row)){if(typeof uid!=='string'||uid.length<1||uid.length>100||used.has(uid)){valid=false;break;}used.add(uid);}
  }
  if(!valid)continue;
  builds.push({slot:b.slot,name:b.name,crew:[...b.crew],gear:b.gear.map(row=>Object.fromEntries(BUILD_SLOTS.filter(s=>row[s]!==undefined).map(s=>[s,row[s]])))});seen.add(b.slot);
 }
 return {version:1,builds:builds.sort((a,b)=>a.slot-b.slot)};
}
