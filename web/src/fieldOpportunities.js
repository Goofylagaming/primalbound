import {REGIONAL_IDS} from './regionalConditionState.js';
import {FIELD_OPPORTUNITY_CAP,normalizeFieldOpportunities,fieldOpportunityStep} from './fieldOpportunityState.js';
import {regionalRecord} from './regionalResearchState.js';
export const FIELD_OPPORTUNITIES=Object.freeze([
 Object.freeze({id:'fossil-exposure',name:'Exposed Fossil Bed',typeId:'recover',power:1.06,reward:.92,rareBonus:.02,herbs:0,stones:1,bonus:Object.freeze({herbs:0,stones:2})}),
 Object.freeze({id:'herb-bloom',name:'Herb Bloom',typeId:'survey',power:1.04,reward:.90,rareBonus:0,herbs:0,stones:0,bonus:Object.freeze({herbs:1,stones:0})}),
 Object.freeze({id:'migration',name:'Migrating Herd',typeId:'explore',power:1.08,reward:1,rareBonus:.04,herbs:0,stones:0,bonus:Object.freeze({herbs:0,stones:0})}),
 Object.freeze({id:'predator-pressure',name:'Predator Pressure',typeId:'hunt',power:1.12,reward:1.10,rareBonus:0,herbs:1,stones:0,bonus:Object.freeze({herbs:0,stones:1})})
]);
export function fieldOpportunitySeed(biomeId,step){let h=2166136261;const text='primalbound-field-opportunity-v1:'+biomeId+':'+step;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;}
function eligible(biomeId,frontier,{biomes,encounters}){
 const index=biomes.findIndex(b=>b.id===biomeId);if(index<0)return [];
 return encounters.filter(e=>e.biome===index&&e.global<=frontier&&(!(e.boss||e.finalGuardian)||e.global<frontier)).map(e=>/\b(?:compy|compys|compies|compsognathus)\b/i.test(e.enemy)?{...e,creature:'comps'}:e);
}
export function fieldOpportunity(save,biomeId,offset=0,context){
 const index=REGIONAL_IDS.indexOf(biomeId);if(index<0||!Number.isInteger(offset)||offset<0||offset>3)return null;
 const step=Math.min(FIELD_OPPORTUNITY_CAP,fieldOpportunityStep(save,biomeId)+offset),profile=FIELD_OPPORTUNITIES[(index+step)%4],frontier=save.stage,pool=eligible(biomeId,frontier,context),creatures=[...new Set(pool.map(e=>e.creature))].sort();
 const targetCreature=profile.id==='migration'&&creatures.length?creatures[fieldOpportunitySeed(biomeId,step)%creatures.length]:null;
 const targetGlobal=profile.id==='predator-pressure'&&pool.length?[...pool].sort((a,b)=>b.power-a.power||b.global-a.global)[0].global:null;
 return {version:1,biomeId,step,kind:profile.id,name:profile.name,typeId:profile.typeId,power:profile.power,reward:profile.reward,rareBonus:profile.rareBonus,herbs:profile.herbs,stones:profile.stones,bonus:{...profile.bonus},frontier,targetCreature,targetGlobal};
}
export function fieldOpportunityCandidates(opportunity,context){const pool=eligible(opportunity.biomeId,opportunity.frontier,context);return opportunity.kind==='migration'?pool.filter(e=>e.creature===opportunity.targetCreature):pool;}
export function reviewFieldOpportunity(save,biomeId,context){
 const opportunity=fieldOpportunity(save,biomeId,0,context);
 if(!opportunity||!fieldOpportunityCandidates(opportunity,context).length)return {ok:false,reason:'Reach a known encounter in this region before planning its opportunity.'};
 if(regionalRecord(save,biomeId).points<2)return {ok:false,reason:'Earn Field Scout standing (2) in this region before planning its opportunity.'};
 return {ok:true,opportunity};
}
export function settleFieldOpportunity(save,operation,context){
 const state=normalizeFieldOpportunities(save.fieldOpportunities),held=operation.fieldOpportunity;
 const invalid=reason=>({ok:false,reason:reason+' Its field cargo remains held.'});
 if(!held)return operation.modifierId==='regional-opportunity'?invalid('This operation is missing its frozen opportunity.'):{ok:true,state,bonus:{herbs:0,stones:0},completed:false};
 if(operation.modifierId!=='regional-opportunity'||operation.weather||operation.researchBenefits||operation.challengeId||held.version!==1||held.biomeId!==operation.biomeId||!REGIONAL_IDS.includes(held.biomeId)||!Number.isSafeInteger(held.step)||held.step<0||held.step>FIELD_OPPORTUNITY_CAP||!Number.isSafeInteger(held.frontier)||held.frontier<1||held.frontier>context.encounters.length+1)return invalid('This frozen opportunity is invalid.');
 if(held.step!==fieldOpportunityStep(save,held.biomeId))return invalid('This regional opportunity has changed.');
 const expected=fieldOpportunity({...save,stage:held.frontier},held.biomeId,0,context);
 if(Object.keys(expected).some(key=>key==='bonus'?held.bonus?.herbs!==expected.bonus.herbs||held.bonus?.stones!==expected.bonus.stones:held[key]!==expected[key]))return invalid('This opportunity has inconsistent frozen terms.');
 if(operation.typeId!==held.typeId||operation.snapshot?.save?.stage!==held.frontier||!Array.isArray(operation.nodes)||operation.nodes.length!==3||!Number.isInteger(operation.cleared)||operation.cleared<0||operation.cleared>3||!Array.isArray(operation.cargo)||operation.cargo.length!==operation.cleared)return invalid('This opportunity route is invalid.');
 if(!Number.isFinite(operation.rareChance)||operation.rareChance<0||operation.rareChance>.42)return invalid('This opportunity has an invalid frozen specimen chance.');
 if((operation.status==='ready')!==(operation.cleared===3))return invalid('This opportunity has inconsistent completion status.');
 const pool=fieldOpportunityCandidates(held,context),sources=new Map(pool.map(e=>[e.global,e]));
 if(operation.nodes.some((node,index)=>{const e=node?.encounter,source=sources.get(e?.global);return !source||e.creature!==source.creature||e.biome!==source.biome||!Number.isFinite(e.power)||e.power<=0||(held.kind==='predator-pressure'&&index===2&&e.global!==held.targetGlobal);}))return invalid('This opportunity has an invalid frozen target.');
 if(operation.cargo.some((entry,index)=>entry?.bones!==operation.nodes[index]?.bones||entry.fossil?.speciesId!==operation.nodes[index]?.fossil?.speciesId||entry.fossil?.piece!==operation.nodes[index]?.fossil?.piece))return invalid('This opportunity has inconsistent cleared cargo.');
 const completed=operation.status==='ready'&&operation.cleared===3,bonus=completed?{...held.bonus}:{herbs:0,stones:0};
 for(const resource of ['herbs','stones']){const amount=save.idle?.[resource]??0;if(!Number.isSafeInteger(amount)||amount<0||!Number.isSafeInteger(amount+bonus[resource]))return invalid('Make room in Herbs or Stone before collection.');}
 return {ok:true,state:completed?{...state,steps:{...state.steps,[held.biomeId]:Math.min(FIELD_OPPORTUNITY_CAP,held.step+1)}}:state,bonus,completed};
}
