import {missionAwayIds} from "./missionState.js";
import {PACK_PRESET_LIMIT,PACK_SIZE,PACK_NAME_LIMIT,freshPackPresets,normalizePackPresets} from "./packPresetState.js";
export {PACK_PRESET_LIMIT,PACK_SIZE,PACK_NAME_LIMIT,freshPackPresets,normalizePackPresets};
/** Party membership only. No gear moves, rewards, currency changes or combat order promises. */
export const FORMATION_POSITIONS=['Frontline','Centre','Rear'];
const validMember=id=>typeof id==='string'&&id.length>0&&id.length<=100&&!/[\u0000-\u001f\u007f]/.test(id);
const validMembers=members=>Array.isArray(members)&&members.length>=1&&members.length<=PACK_SIZE&&members.every(validMember)&&new Set(members).size===members.length;
const cleanName=value=>typeof value==='string'?value.replace(/[\u0000-\u001f\u007f]/g,'').replace(/\s+/g,' ').trim():'';
const safeName=value=>Array.from(cleanName(value)).slice(0,PACK_NAME_LIMIT).join('');
export const presetToken=preset=>JSON.stringify([preset.id,preset.name,preset.members]);
export function normalizeFormationOrder(order,active,dinos=[]){
 const members=Array.isArray(active)?[...new Set(active.filter(validMember))].slice(0,PACK_SIZE):[];
 const allowed=new Set(members),normalized=[];
 for(const id of Array.isArray(order)?order:[])if(allowed.has(id)&&!normalized.includes(id))normalized.push(id);
 for(const dino of Array.isArray(dinos)?dinos:[])if(dino?.owned===true&&allowed.has(dino.id)&&!normalized.includes(dino.id))normalized.push(dino.id);
 for(const id of members)if(!normalized.includes(id))normalized.push(id);
 return normalized.slice(0,PACK_SIZE);
}
export const formationOrder=save=>normalizeFormationOrder(save?.formation,save?.active,save?.dinos);
export function reorderActiveFormation(save,id,direction){
 const order=formationOrder(save),index=order.indexOf(id),step=direction===-1?-1:direction===1?1:0,target=index+step;
 if(index<0||!step||target<0||target>=order.length)return {ok:false,reason:'That companion cannot move to that formation position.'};
 const next=[...order];[next[index],next[target]]=[next[target],next[index]];
 return {ok:true,save:{...save,formation:next}};
}
function ownedMap(save){return new Map((Array.isArray(save?.dinos)?save.dinos:[]).filter(d=>d?.owned===true&&validMember(d.id)).map(d=>[d.id,d]));}
function checkMembers(save,members){
 if(!validMembers(members))return 'Choose one to three different companions.';
 const owned=ownedMap(save);
 if(members.some(id=>owned.get(id)?.retired))return 'Return retired companions in their Sanctuary profiles before deploying this pack.';
 return members.every(id=>owned.has(id))?'':'A companion is missing or is no longer recruited. Your active pack was not changed.';
}
function checkName(name,slots,id=null){
 const cleaned=cleanName(name);
 if(!cleaned||Array.from(cleaned).length>PACK_NAME_LIMIT)return {ok:false,reason:'Give this pack a name between 1 and 32 characters.'};
 if(slots.some(p=>p.id!==id&&p.name.toLowerCase()===cleaned.toLowerCase()))return {ok:false,reason:'Another saved pack already has that name.'};
 return {ok:true,name:cleaned};
}
export function packPresetsView(save){
 const state=normalizePackPresets(save?.packPresets),owned=ownedMap(save),active=new Set(save?.active||[]),formation=formationOrder(save);
 return {...state,slots:state.slots.map(p=>({...p,token:presetToken(p),missing:p.members.filter(id=>!owned.has(id)),
  retired:p.members.filter(id=>owned.get(id)?.retired),
  away:p.members.filter(id=>missionAwayIds(save).has(id)),
  membersData:p.members.map(id=>owned.get(id)||{id,unavailable:true}),
  current:p.members.length===active.size&&p.members.length===formation.length&&p.members.every((id,index)=>active.has(id)&&formation[index]===id)}))};
}
function findExpected(save,id,expected){
 const state=normalizePackPresets(save?.packPresets),preset=state.slots.find(p=>p.id===id);
 if(!preset)return {ok:false,reason:'That saved pack no longer exists.'};
 if(typeof expected!=='string'||expected!==presetToken(preset))return {ok:false,reason:'This saved pack changed. Review it again before continuing.'};
 return {ok:true,state,preset};
}
/** Saving a new pack never edits the active party. Replacing requires the reviewed token. */
export function storePackPreset(save,name,members=formationOrder(save),id=null,expected=null){
 const state=normalizePackPresets(save?.packPresets),reason=checkMembers(save,members);
 if(reason)return {ok:false,reason};
 const named=checkName(name,state.slots,id);if(!named.ok)return named;
 let slot=id;
 if(slot!==null){const found=findExpected(save,slot,expected);if(!found.ok)return found;}
 else{
  slot=Array.from({length:PACK_PRESET_LIMIT},(_,i)=>`pack-${i+1}`).find(candidate=>!state.slots.some(p=>p.id===candidate));
  if(!slot)return {ok:false,reason:'All five saved-pack slots are used. Replace or delete a preset to make room.'};
 }
 const preset={id:slot,name:named.name,members:[...members]};
 return {ok:true,preset,save:{...save,packPresets:normalizePackPresets({slots:[...state.slots.filter(p=>p.id!==slot),preset]})}};
}
export function renamePackPreset(save,id,name,expected){
 const found=findExpected(save,id,expected);if(!found.ok)return found;
 const named=checkName(name,found.state.slots,id);if(!named.ok)return named;
 return {ok:true,save:{...save,packPresets:{...found.state,slots:found.state.slots.map(p=>p.id===id?{...p,name:named.name}:p)}}};
}
export function deletePackPreset(save,id,expected){
 const found=findExpected(save,id,expected);if(!found.ok)return found;
 return {ok:true,save:{...save,packPresets:{...found.state,slots:found.state.slots.filter(p=>p.id!==id)}}};
}
export function applyPackPreset(save,id,expected){
 const found=findExpected(save,id,expected);if(!found.ok)return found;
 const reason=checkMembers(save,found.preset.members);if(reason)return {ok:false,reason};
 if(found.preset.members.some(id=>missionAwayIds(save).has(id)))return {ok:false,reason:"A companion is away on a Sanctuary Mission. Collect or recall its team before switching."};
 return {ok:true,name:found.preset.name,save:{...save,active:[...found.preset.members],formation:[...found.preset.members]}};
}
export function togglePackMember(save,id){
 if(ownedMap(save).get(id)?.retired)return {ok:false,reason:'Return this retired companion in their Sanctuary profile first.'};
 if(missionAwayIds(save).has(id))return {ok:false,reason:"This companion is away on a Sanctuary Mission. Collect or recall its team first."};
 if(!ownedMap(save).has(id))return {ok:false,reason:'Recruit this companion before adding it to your pack.'};
 const active=Array.isArray(save.active)?save.active:[];
 const members=active.includes(id)?active.filter(x=>x!==id):[...active,id];
 if(!members.length)return {ok:false,reason:'One companion must remain active.'};
 if(members.length>PACK_SIZE)return {ok:false,reason:'Your pack is full. Remove a companion first (three maximum).'};
 const reason=checkMembers(save,members);if(reason)return {ok:false,reason};
 const formation=formationOrder(save),nextFormation=active.includes(id)?formation.filter(member=>member!==id):[...formation.filter(member=>members.includes(member)),id];
 return {ok:true,save:{...save,active:members,formation:normalizeFormationOrder(nextFormation,members,save.dinos)}};
}
