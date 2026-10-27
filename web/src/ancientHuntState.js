/** Small save-only identities. Keep hunt catalogs and combat out of startup. */
export const ANCIENT_IDS=Object.freeze(['moss-crowned-colossus','ashmaw','drowned-monarch','pale-thunderer','riftback-sovereign']);
const object=value=>value&&typeof value==='object'&&!Array.isArray(value);
const count=(value,max=1000000)=>Number.isSafeInteger(value)&&value>=0?Math.min(max,value):0;
const freshRecord=()=>({surveyed:false,trails:0,analyzed:false,attempts:0,clears:0});
export const freshAncientHunts=()=>({nextId:1,records:Object.fromEntries(ANCIENT_IDS.map(id=>[id,freshRecord()])),active:null,lastResult:null});
const validPayout=value=>object(value)&&['bones','essence','insight'].every(key=>Number.isSafeInteger(value[key])&&value[key]>=0&&(key!=='insight'||value[key]<=999999));
const payout=value=>({bones:count(value?.bones,Number.MAX_SAFE_INTEGER),essence:count(value?.essence,Number.MAX_SAFE_INTEGER),insight:count(value?.insight,999999)});
export function normalizeAncientHunts(raw){
 const state=freshAncientHunts();if(!object(raw))return state;
 state.nextId=Math.max(1,count(raw.nextId,Number.MAX_SAFE_INTEGER));
 for(const id of ANCIENT_IDS){const r=raw.records?.[id];if(object(r))state.records[id]={surveyed:r.surveyed===true,trails:count(r.trails),analyzed:r.analyzed===true,attempts:count(r.attempts),clears:count(r.clears)};}
 const a=raw.active,crew=a?.snapshot?.crew,party=a?.snapshot?.party;
 if(object(a)&&ANCIENT_IDS.includes(a.targetId)&&typeof a.id==='string'&&/^ancient-[a-z0-9-]{1,100}$/.test(a.id)&&
  Array.isArray(crew)&&crew.length>=1&&crew.length<=3&&new Set(crew).size===crew.length&&crew.every(id=>typeof id==='string')&&
  Array.isArray(party)&&party.length===crew.length&&party.every((d,i)=>object(d)&&d.id===crew[i]&&d.owned===true&&Number.isFinite(d.atk)&&Number.isFinite(d.hp))&&
  object(a.snapshot.save)&&Number.isSafeInteger(a.snapshot.save.stage)&&a.snapshot.save.stage>=1&&a.snapshot.save.stage<=10001&&
  object(a.encounter)&&a.encounter.ancient?.id===a.targetId&&Number.isFinite(a.encounter.power)&&a.encounter.power>0&&
  Number.isFinite(a.encounter.ancient.healthMultiplier)&&a.encounter.ancient.healthMultiplier>0&&Number.isFinite(a.encounter.ancient.attackMultiplier)&&a.encounter.ancient.attackMultiplier>0&&
  object(a.encounter.ancient.mechanic)&&Number.isSafeInteger(a.encounter.ancient.mechanic.period)&&a.encounter.ancient.mechanic.period>0&&
  Number.isSafeInteger(a.recordClearsAtEntry)&&a.recordClearsAtEntry>=0&&a.recordClearsAtEntry<=1000000&&validPayout(a.reward)&&
  ['prepared','fighting','ready','failed','interrupted'].includes(a.status)){
  state.active={...a,status:a.status==='fighting'?'interrupted':a.status,reward:payout(a.reward),firstClear:a.firstClear===true};
 }
 const result=raw.lastResult;
 if(object(result)&&ANCIENT_IDS.includes(result.targetId)&&typeof result.runId==='string')state.lastResult={...result,victory:result.victory===true,firstClear:result.firstClear===true,reward:payout(result.reward)};
 return state;
}
