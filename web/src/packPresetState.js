export const PACK_PRESET_LIMIT=5;
export const PACK_SIZE=3;
export const PACK_NAME_LIMIT=32;
const slotPattern=/^pack-[1-5]$/;
const validMember=id=>typeof id==='string'&&id.length>0&&id.length<=100&&!/[\u0000-\u001f\u007f]/.test(id);
const validMembers=members=>Array.isArray(members)&&members.length>=1&&members.length<=PACK_SIZE&&members.every(validMember)&&new Set(members).size===members.length;
function cleanName(value){return typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim():'';}
const safeName=value=>Array.from(cleanName(value)).slice(0,PACK_NAME_LIMIT).join('');
export function normalizePackPresets(raw){
 const seen=new Set(),slots=[];
 for(const entry of (Array.isArray(raw?.slots)?raw.slots:[]).slice(0,50)){
  if(!entry||typeof entry.id!=='string'||!slotPattern.test(entry.id)||seen.has(entry.id)||!validMembers(entry.members))continue;
  seen.add(entry.id);slots.push({id:entry.id,name:safeName(entry.name)||`Pack ${entry.id.slice(-1)}`,members:[...entry.members]});
  if(slots.length===PACK_PRESET_LIMIT)break;
 }
 return {version:1,slots:slots.sort((a,b)=>a.id.localeCompare(b.id))};
}
export const freshPackPresets=()=>normalizePackPresets(null);
