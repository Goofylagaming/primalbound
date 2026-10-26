export const CHALLENGE_EXPEDITION_IDS=["lone-tracker","herbivore-stand","prime-less-pursuit","unarmoured-trail","prime-circuit"];
const clamp=(value,max)=>Math.max(0,Math.min(max,Math.floor(Number(value)||0)));

export function freshChallengeExpeditions(){
 return {records:Object.fromEntries(CHALLENGE_EXPEDITION_IDS.map(id=>[id,{attempts:0,bestCleared:0,cleared:false}]))};
}

export function normalizeChallengeExpeditions(raw){
 const fresh=freshChallengeExpeditions(),records=raw?.records&&typeof raw.records==="object"&&!Array.isArray(raw.records)?raw.records:{};
 for(const id of CHALLENGE_EXPEDITION_IDS){
  const value=records[id];
  if(!value||typeof value!=="object"||Array.isArray(value))continue;
  fresh.records[id]={attempts:clamp(value.attempts,1000000),bestCleared:clamp(value.bestCleared,5),cleared:value.cleared===true};
 }
 return fresh;
}
