/** Private Ascent progression contract. Not yet wired to campaign save migration. */
export const ASCENT_FAMILIES=Object.freeze(['frontier-crown-of-ash','frontier-prime-growth','frontier-setbound','frontier-hybrid-echo','frontier-prime-territory']);
export const ASCENT_RANKS=Object.freeze(['initiate','veteran','apex']);
export const ASCENT_CLEAR_CAP=1_000_000;
export const ascentKey=(family,rank)=>ASCENT_FAMILIES.includes(family)&&ASCENT_RANKS.includes(rank)?`${family}/${rank}`:null;
const keys=ASCENT_FAMILIES.flatMap(f=>ASCENT_RANKS.map(r=>ascentKey(f,r)));
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const exact=(v,names)=>object(v)&&Object.keys(v).every(k=>names.includes(k))&&names.every(k=>Object.hasOwn(v,k));
export const freshAscentRecords=()=>({version:1,clears:{}});
/** Absence is a legacy save; malformed or future data is an error, never a wipe. */
export function readAscentRecords(raw){
 if(raw===undefined)return {ok:true,state:freshAscentRecords()};
 if(!exact(raw,['version','clears'])||raw.version!==1||!object(raw.clears))return {ok:false,reason:'Unsupported or invalid Ascent records.'};
 const clears={};
 for(const [key,record] of Object.entries(raw.clears)){
  if(!keys.includes(key)||!exact(record,['count','bestRounds','bestSurvivors'])||!Number.isSafeInteger(record.count)||record.count<1||record.count>ASCENT_CLEAR_CAP||!Number.isSafeInteger(record.bestRounds)||record.bestRounds<1||!Number.isSafeInteger(record.bestSurvivors)||record.bestSurvivors<1||record.bestSurvivors>3)return {ok:false,reason:'Invalid Ascent trophy record.'};
  clears[key]={...record};
 }
 for(const family of ASCENT_FAMILIES)for(let i=1;i<ASCENT_RANKS.length;i++)if(clears[ascentKey(family,ASCENT_RANKS[i])]&&!clears[ascentKey(family,ASCENT_RANKS[i-1])])return {ok:false,reason:'Ascent rank prerequisite is missing.'};
 return {ok:true,state:{version:1,clears}};
}
/** Read-only board; original Frontier trophies grant access, not Ascent clears. */
export function ascentRecordBoard(raw,frontier){
 const parsed=readAscentRecords(raw);if(!parsed.ok)return parsed;
 const access=Number.isSafeInteger(frontier)&&frontier===31;
 return {ok:true,entries:ASCENT_FAMILIES.flatMap(family=>ASCENT_RANKS.map((rank,index)=>{
  const id=ascentKey(family,rank),record=parsed.state.clears[id]||null;
  return {id,family,rank,record,unlocked:access&&(index===0||Boolean(parsed.state.clears[ascentKey(family,ASCENT_RANKS[index-1])])),entryCost:0};
 }))};
}
