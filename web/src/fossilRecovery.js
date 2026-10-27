import {species} from './game.js';
import {HYBRID_SPECIES} from './genetics.js';
const hybrids=new Set(HYBRID_SPECIES.map(s=>s.id));
export const FOSSIL_RECOVERY_SPECIES=Object.freeze(species.filter(s=>!hybrids.has(s.id)).map(s=>Object.freeze({id:s.id,name:s.species,group:s.group||'Prehistoric life',unlock:s.unlock})).sort((a,b)=>a.unlock-b.unlock||a.name.localeCompare(b.name)));
const catalog=new Map(FOSSIL_RECOVERY_SPECIES.map(s=>[s.id,s]));
export const fossilRecoverySpecies=id=>catalog.get(id)||null;
export const FOSSIL_RECOVERY_MODIFIER=Object.freeze({id:'fossil-recovery',name:'Targeted fossil recovery',power:1,reward:.9,herbs:0,stones:1});
const fail=reason=>({ok:false,reason});
export function reviewFossilRecovery(save,speciesId,biomeId){
 const target=catalog.get(speciesId);if(!target)return fail('Choose a natural species in the Fossil Archive. Hybrids and individual offspring are not dig targets.');
 if(!Number.isSafeInteger(save.stage)||save.stage<2||save.stage>10001||save.stage<=target.unlock)return fail('Clear campaign stage '+target.unlock+' before targeting '+target.name+' fossils.');
 if(!(save.researchArchive?.projects?.biology>=1))return fail('Biology I unlocks targeted fossil recovery.');
 if(![save.idle?.herbs??0,save.idle?.stones??0].every(n=>Number.isSafeInteger(n)&&n>=0))return fail('Invalid field supply balance. No materials were reserved.');
 return {ok:true,recovery:{version:1,speciesId,biomeId,frontier:save.stage,unlock:target.unlock}};
}
function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,stable(value[k])]));return value;}
export function sealFossilRecovery(recovery,nodes,snapshot,supply,rareChance,token){
 const {manifest,...identity}=recovery;const text=JSON.stringify(stable({identity,nodes:nodes.map(n=>({bones:n.bones,fossil:n.fossil,encounter:n.encounter})),snapshot,supply,rareChance,token}));let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return {...identity,manifest:(h>>>0).toString(36)};
}
/** Validate held terms using their original frontier, never today's research or crew. */
export function validateFossilRecovery(save,op,{biomes,encounters}){
 const held=op.fossilRecovery;
 if(!held)return op.modifierId==='fossil-recovery'||(typeof op.token==='string'&&op.token.startsWith('dig-v1-'))?fail('This dig is missing its frozen fossil target. Cargo remains held.'):{ok:true};
 const target=catalog.get(held.speciesId),index=biomes.findIndex(b=>b.id===held.biomeId);
 if(held.version!==1||!target||index<0||held.biomeId!==op.biomeId||!Number.isSafeInteger(held.frontier)||!Number.isSafeInteger(held.unlock)||held.unlock<1||held.frontier<=held.unlock||held.frontier>10001||op.snapshot?.save?.stage!==held.frontier||op.modifierId!=='fossil-recovery'||op.typeId!=='recover'||op.challengeId||op.weather||op.fieldOpportunity||op.researchBenefits||!['none','ration','survey','field'].includes(op.supply)||JSON.stringify(op.crew)!==JSON.stringify(op.snapshot?.crew))return fail('This dig has inconsistent frozen terms. Cargo remains held.');
 if(!Array.isArray(op.nodes)||!Array.isArray(op.cargo)||op.cargo.length!==op.cleared||op.nodes.length!==3||!Number.isSafeInteger(op.cleared)||op.cleared<0||op.cleared>3||(op.status==='ready')!==(op.cleared===3)||!Number.isFinite(op.rareChance)||op.rareChance<0||op.rareChance>.42)return fail('This dig has invalid frozen progress. Cargo remains held.');
 const sources=new Set(encounters.filter(e=>e.biome===index&&e.global<=held.frontier).map(e=>e.global));
 if(op.nodes.some(n=>{const e=n?.encounter;return !e||!sources.has(e.global)||e.biome!==index||!Number.isFinite(e.power)||e.power<=0||((e.boss||e.finalGuardian)&&e.global>=held.frontier)||!Number.isSafeInteger(n.bones)||n.bones<0||n.fossil?.speciesId!==held.speciesId||!['skull','vertebra','limb','rare-specimen'].includes(n.fossil?.piece);})||op.cargo.some((entry,i)=>entry?.bones!==op.nodes[i]?.bones||entry?.fossil?.speciesId!==held.speciesId||entry?.fossil?.piece!==op.nodes[i]?.fossil?.piece))return fail('This dig has inconsistent frozen encounters or finds. Cargo remains held.');
 if(typeof held.manifest!=='string'||sealFossilRecovery(held,op.nodes,op.snapshot,op.supply,op.rareChance,op.token).manifest!==held.manifest)return fail('This dig’s frozen manifest changed. Cargo remains held.');
 const raw=save.researchArchive||{};
 if(!Number.isSafeInteger(raw.insight??0)||(raw.insight??0)<0||(raw.insight??0)>999999||!Number.isSafeInteger(raw.fossilCount??0)||(raw.fossilCount??0)<0||(raw.fossilCount??0)>999999999)return fail('Invalid archive balance. Dig rewards remain held.');
 return {ok:true};
}
