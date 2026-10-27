import {REGIONAL_IDS} from './regionalConditionState.js';
export const FIELD_OPPORTUNITY_CAP=1000000;
export const freshFieldOpportunities=()=>({version:1,steps:{}});
export function normalizeFieldOpportunities(raw){
 const source=raw?.steps&&typeof raw.steps==='object'&&!Array.isArray(raw.steps)?raw.steps:{};
 return {version:1,steps:Object.fromEntries(REGIONAL_IDS.filter(id=>Number.isSafeInteger(source[id])&&source[id]>0).map(id=>[id,Math.min(FIELD_OPPORTUNITY_CAP,source[id])]))};
}
export const fieldOpportunityStep=(save,id)=>normalizeFieldOpportunities(save?.fieldOpportunities).steps[id]||0;
