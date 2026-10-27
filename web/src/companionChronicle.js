import {normalizeTalentBuilds} from "./talentState.js";
import {validCompanionName} from "./companionName.js";
export {validCompanionName};
/** Cosmetic individual records. Only successful domain transactions credit deeds. */
export const DEED_KINDS=Object.freeze(['campaign','guardians','sweeps','missions','routes','dungeons','ancients','trials','frontier','titans']);
export const CHRONICLE_LIMIT=40;
export const DEED_CAP=1000000;
export const ACCOLADES=Object.freeze([
 {id:'trail-companion',name:'Trail Companion',kind:'campaign',at:1},
 {id:'trailblazer',name:'Trailblazer',kind:'campaign',at:50},
 {id:'guardian-veteran',name:'Guardian Veteran',kind:'guardians',at:10},
 {id:'seasoned-scout',name:'Seasoned Scout',kind:'sweeps',at:100},
 {id:'pathfinder',name:'Pathfinder',kind:'missions',at:5},
 {id:'field-researcher',name:'Field Researcher',kind:'routes',at:5},
 {id:'delver',name:'Delver',kind:'dungeons',at:5},
 {id:'ancient-witness',name:'Ancient Witness',kind:'ancients',at:1},
 {id:'prime-challenger',name:'Prime Challenger',kind:'trials',at:1},
 {id:'frontier-pioneer',name:'Frontier Pioneer',kind:'frontier',at:1},
 {id:'titan-slayer',name:'Titan Slayer',kind:'titans',at:1}
]);
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9-]{0,99}$/.test(id);
const count=x=>Number.isSafeInteger(x)&&x>=0?Math.min(DEED_CAP,x):0;
const validTime=x=>Number.isSafeInteger(x)&&x>=0&&x<=253402300799999;
const text=x=>typeof x==='string'&&x.length>0&&x.length<=100&&!/[<>\u0000-\u001f\u007f]/.test(x);

export const earnedAccolades=record=>ACCOLADES.filter(a=>count(record?.[a.kind])>=a.at);
export const freshChronicle=()=>({records:{},recent:[]});
export function normalizeChronicle(raw,roster=[]){
 const owned=new Set(roster.filter(d=>d?.owned&&validId(d.id)).map(d=>d.id)),records={};
 for(const [id,value] of Object.entries(object(raw?.records)?raw.records:{})){
  if(!owned.has(id)||!object(value))continue;
  const record=Object.fromEntries(DEED_KINDS.filter(k=>count(value[k])).map(k=>[k,count(value[k])]));
  if(validTime(value.since))record.since=value.since;
  if(typeof value.title==='string'&&earnedAccolades(record).some(a=>a.id===value.title))record.title=value.title;
  const builds=normalizeTalentBuilds(value.builds);if(builds.length)record.builds=builds;
  records[id]=record;
 }
 const seen=new Set(),recent=[];
 for(const event of (Array.isArray(raw?.recent)?raw.recent:[]).slice(-CHRONICLE_LIMIT).reverse()){
  if(!object(event)||!text(event.id)||!DEED_KINDS.includes(event.kind)||!text(event.target)||!validTime(event.at)||!Number.isSafeInteger(event.amount)||event.amount<1||event.amount>10||seen.has(event.id))continue;
  const crew=[...new Set(Array.isArray(event.crew)?event.crew.filter(id=>owned.has(id)):[])].slice(0,3);
  if(!crew.length)continue;seen.add(event.id);recent.unshift({id:event.id,kind:event.kind,target:event.target,crew,at:event.at,amount:event.amount});
 }
 return {records,recent};
}
export function recordCompanionDeed(save,{kind,sourceId,target,crew,amount=1,guardian=false,at=Date.now()}={}){
 if(!DEED_KINDS.includes(kind)||kind==='guardians'||!text(sourceId)||!text(target)||!validTime(at)||!Number.isSafeInteger(amount)||amount<1||amount>10||!Array.isArray(crew)||crew.length<1||crew.length>3||new Set(crew).size!==crew.length)return save;
 const owned=new Set((save.dinos||[]).filter(d=>d?.owned&&validId(d.id)).map(d=>d.id));if(crew.some(id=>!owned.has(id)))return save;
 const state=normalizeChronicle(save.companionChronicle,save.dinos),id=kind+':'+sourceId;if(!text(id)||state.recent.some(e=>e.id===id))return save;
 const clock=Math.max(at,state.recent.at(-1)?.at||0),records={...state.records};
 for(const member of crew){const old=records[member]||{};records[member]={...old,since:old.since??clock,[kind]:Math.min(DEED_CAP,(old[kind]||0)+amount),...(kind==='campaign'&&guardian?{guardians:Math.min(DEED_CAP,(old.guardians||0)+amount)}:{})};}
 return {...save,companionChronicle:{records,recent:[...state.recent,{id,kind,target,crew:[...crew],amount,at:clock}].slice(-CHRONICLE_LIMIT)}};
}
export function renameCompanion(save,id,rawName){
 if(!save.dinos?.some(d=>d.id===id&&d.owned))return {ok:false,reason:'Choose an owned companion.'};
 const name=typeof rawName==='string'?rawName.trim().replace(/\s+/g,' '):'';
 if(!validCompanionName(name))return {ok:false,reason:'Choose a name of 2–24 characters without angle brackets or control characters.'};
 return {ok:true,save:{...save,dinos:save.dinos.map(d=>d.id===id?{...d,name}:d)}};
}
export function chooseCompanionTitle(save,id,title){
 if(!save.dinos?.some(d=>d.id===id&&d.owned))return {ok:false,reason:'Choose an owned companion.'};
 const state=normalizeChronicle(save.companionChronicle,save.dinos),old=state.records[id]||{};
 if(title!==null&&!earnedAccolades(old).some(a=>a.id===title))return {ok:false,reason:'This companion has not earned that accolade.'};
 const record={...old};if(title===null)delete record.title;else record.title=title;
 return {ok:true,save:{...save,companionChronicle:{...state,records:{...state.records,[id]:record}}}};
}
