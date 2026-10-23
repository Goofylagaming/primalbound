import {packPresetsView} from "./packPresets.js";
import {missionAwayIds} from "./sanctuaryMissions.js";

/** Read-only Armoury grouping. Selecting a saved pack here never mutates save.active. */
export function armouryLoadoutOptions(save){
 const owned=new Map((Array.isArray(save?.dinos)?save.dinos:[]).filter(d=>d?.owned===true&&typeof d.id==="string").map(d=>[d.id,d]));
 const active=(Array.isArray(save?.active)?save.active:[]).filter(id=>owned.has(id)).slice(0,3);
 const presets=packPresetsView(save).slots.map(p=>({
  id:p.id,name:p.name,members:p.members.filter(id=>owned.has(id)),current:p.current,
  missing:[...p.missing],away:[...p.away]
 }));
 return [{id:"active",name:"Current battle pack",members:active,current:true,missing:[],away:[]},...presets];
}
export function armouryLoadoutView(save,requested="active"){
 const options=armouryLoadoutOptions(save),selected=options.find(o=>o.id===requested)||options[0];
 const owned=(Array.isArray(save?.dinos)?save.dinos:[]).filter(d=>d?.owned===true&&typeof d.id==="string");
 const byId=new Map(owned.map(d=>[d.id,d])),away=missionAwayIds(save);
 const members=selected.members.map(id=>byId.get(id)).filter(Boolean).slice(0,3),shown=new Set(members.map(d=>d.id));
 const reserves=owned.filter(d=>!shown.has(d.id)).map(d=>({
  dino:d,away:away.has(d.id),
  equipped:Object.values(save?.inventory?.equipped?.[d.id]||{}).filter(Boolean).length
 }));
 return {options,selected,members,reserves};
}
