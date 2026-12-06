import {REGIONAL_IDS} from './regionalConditionState.js';
export const REGIONAL_RESEARCH_CAP=1000000;
const counter=(value,cap=REGIONAL_RESEARCH_CAP)=>Number.isSafeInteger(value)&&value>0?Math.min(cap,value):0;
const mask=(value,max)=>Number.isInteger(value)&&value>=0&&value<=max?value:0;
export const freshRegionalResearch=()=>({version:1,records:{}});
export function normalizeRegionalResearch(raw){
 const source=raw?.records&&typeof raw.records==='object'&&!Array.isArray(raw.records)?raw.records:{};
 const records={};
 for(const id of REGIONAL_IDS){
  const r=source[id];if(!r||typeof r!=='object'||Array.isArray(r))continue;
  const points=counter(r.points),returns=counter(r.returns),survey=r.survey===true,recover=r.recover===true,outlooks=mask(r.outlooks,15);
  let projects=mask(r.projects,3);if(points<6||!survey||!recover)projects=0;else if(points<12||outlooks!==15)projects&=1;
  if(points||returns)records[id]={points,returns,survey,recover,outlooks,projects,lastOperation:counter(r.lastOperation,999999999)};
 }
 return {version:1,records};
}
export const regionalRecord=(save,id)=>normalizeRegionalResearch(save?.regionalResearch).records[id]||{points:0,returns:0,survey:false,recover:false,outlooks:0,projects:0,lastOperation:0};
