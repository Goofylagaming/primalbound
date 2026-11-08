import {REGIONAL_IDS} from './regionalConditionState.js';
import {normalizeRegionalResearch,regionalRecord,REGIONAL_RESEARCH_CAP} from './regionalResearchState.js';
export const REGIONAL_RANKS=Object.freeze([{name:'Unfamiliar',points:0},{name:'Field Scout',points:2},{name:'Regional Surveyor',points:6},{name:'Trailkeeper',points:12}]);
export const REGIONAL_PROJECTS=Object.freeze([
 Object.freeze({id:'field-supplies',bit:1,name:'Field Supply Permit',cost:5,points:6,description:'Remove one extra weather-entry supply. Herbs first, otherwise Stone. Supply kits keep their original costs.'}),
 Object.freeze({id:'specimen-index',bit:2,name:'Specimen Index',cost:8,points:12,description:'Add 2 percentage points to regional-weather specimen chance, within the existing 42% ceiling.'})
]);
const profiles=['fair','wet','dry','rough'],nodeCounts={survey:3,hunt:3,recover:3,escort:3,explore:3,'camp-expedition':2,'deep-route':5,'ancient-trail':5};
export function regionalStanding(save,id){const record=regionalRecord(save,id),rank=[...REGIONAL_RANKS].reverse().find(r=>record.points>=r.points),next=REGIONAL_RANKS.find(r=>record.points<r.points);return {record,rank,next:next||null};}
export function regionalBenefits(save,id){const projects=regionalRecord(save,id).projects;return {projects,supplyPermit:!!(projects&1),rareBonus:projects&2?.02:0};}
export function regionalDispatchResearch(save,weather){
 const benefits=regionalBenefits(save,weather.biomeId);if(!benefits.projects)return null;
 return {version:1,biomeId:weather.biomeId,projects:benefits.projects,discount:{herbs:benefits.supplyPermit&&weather.herbs>0?1:0,stones:benefits.supplyPermit&&weather.herbs===0&&weather.stones>0?1:0},rareBonus:benefits.rareBonus};
}
export function validRegionalDispatchResearch(weather,research){
 if(!research)return true;if(!weather||research.version!==1||research.biomeId!==weather.biomeId||!Number.isInteger(research.projects)||research.projects<1||research.projects>3)return false;
 const permit=!!(research.projects&1),herbs=permit&&weather.herbs>0?1:0,stones=permit&&weather.herbs===0&&weather.stones>0?1:0;
 return research.discount?.herbs===herbs&&research.discount?.stones===stones&&research.rareBonus===(research.projects&2?.02:0);
}
export function regionalReturnState(save,operation){
 const state=normalizeRegionalResearch(save.regionalResearch),number=Number(/^operation-(\d+)$/.exec(operation.id||'')?.[1]),count=nodeCounts[operation.typeId];
 if(operation.challengeId||operation.status!=='ready'||!REGIONAL_IDS.includes(operation.biomeId)||!count||operation.nodes?.length!==count||operation.cleared!==count||operation.cargo?.length!==count||!Number.isSafeInteger(number)||number<1||number>999999999)return state;
 const old=regionalRecord(save,operation.biomeId);if(number<=old.lastOperation)return state;
 const profile=operation.weather&&operation.weather.biomeId===operation.biomeId?profiles.indexOf(operation.weather.profileId):-1;
 return {...state,records:{...state.records,[operation.biomeId]:{...old,points:Math.min(REGIONAL_RESEARCH_CAP,old.points+(['survey','recover'].includes(operation.typeId)?2:1)),returns:Math.min(REGIONAL_RESEARCH_CAP,old.returns+1),survey:old.survey||operation.typeId==='survey',recover:old.recover||operation.typeId==='recover',outlooks:old.outlooks|(profile<0?0:1<<profile),lastOperation:number}}};
}
export function reviewRegionalResearch(save,biomeId,projectId){
 const index=REGIONAL_IDS.indexOf(biomeId),project=REGIONAL_PROJECTS.find(p=>p.id===projectId),record=regionalRecord(save,biomeId);
 if(index<0||!project)return {ok:false,reason:'Choose a known region and research project.'};
 if(save.stage<index*50+1)return {ok:false,reason:'Reach this region before researching its routes.'};
 if(record.projects&project.bit)return {ok:false,reason:'This regional project is already researched.'};
 if(record.points<project.points||!record.survey||!record.recover||(project.bit===2&&record.outlooks!==15))return {ok:false,reason:'Earn the required regional standing and full-route evidence first.'};
 const insight=save.researchArchive?.insight||0;if(!Number.isSafeInteger(insight)||insight<project.cost)return {ok:false,reason:'Collect more Research Insight before researching this region.'};
 return {ok:true,review:{biomeId,projectId,cost:project.cost,token:JSON.stringify({biomeId,projectId,record,insight,stage:save.stage})}};
}
export function researchRegion(save,review){
 if(!review?.ok||!review.review)return {ok:false,reason:'Review the regional research project first.'};
 const quote=review.review,current=reviewRegionalResearch(save,quote.biomeId,quote.projectId);
 if(!current.ok)return current;if(JSON.stringify(current.review)!==JSON.stringify(quote))return {ok:false,reason:'This regional research review changed. Review it again.'};
 const state=normalizeRegionalResearch(save.regionalResearch),project=REGIONAL_PROJECTS.find(p=>p.id===quote.projectId),record=regionalRecord(save,quote.biomeId);
 return {ok:true,save:{...save,regionalResearch:{...state,records:{...state.records,[quote.biomeId]:{...record,projects:record.projects|project.bit}}},researchArchive:{...save.researchArchive,insight:save.researchArchive.insight-project.cost}},project};
}
