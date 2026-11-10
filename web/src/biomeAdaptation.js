/** W72 opt-in biome hazards. No timers, economy mutations or external state. */
import {REGIONAL_IDS} from './regionalConditionState.js';
const freeze=rows=>Object.freeze(rows.map(row=>Object.freeze(row)));
export const BIOME_HAZARDS=freeze([
 {id:'dense-cover',name:'Dense Cover',threatPercent:16,rewardPercent:10,herbs:1,stones:0,counterRole:'Scout',counterKit:'survey'},
 {id:'scorching-ground',name:'Scorching Ground',threatPercent:20,rewardPercent:12,herbs:1,stones:1,counterRole:'Support',counterKit:'ration'},
 {id:'flooded-trail',name:'Flooded Trail',threatPercent:18,rewardPercent:10,herbs:0,stones:1,counterRole:'Tank',counterKit:'survey'},
 {id:'unstable-footing',name:'Unstable Footing',threatPercent:18,rewardPercent:12,herbs:0,stones:1,counterRole:'Tank',counterKit:'field'},
 {id:'rift-interference',name:'Rift Interference',threatPercent:20,rewardPercent:14,herbs:1,stones:1,counterRole:'Debuffer',counterKit:'field'}
]);
// Explicit IDs keep balancing independent from the order of a UI catalogue.
export const BIOME_HAZARD_IDS=Object.freeze({
 'verdant-expanse':'dense-cover','ashen-badlands':'scorching-ground','drowned-delta':'flooded-trail',
 'frostfang-reach':'unstable-footing','obsidian-crown':'scorching-ground','crystalline-caverns':'unstable-footing',
 'sunfire-savanna':'scorching-ground','shattered-coast':'flooded-trail','thunderhead-highlands':'unstable-footing',
 'twilight-mangroves':'flooded-trail','bonegrave-wastes':'scorching-ground','celestial-plateau':'unstable-footing',
 'verdigris-abyss':'flooded-trail','stormscar-archipelago':'flooded-trail','eternal-prime-rift':'rift-interference',
 'amber-temple':'dense-cover','ironroot-jungle':'dense-cover','sulfur-maw':'scorching-ground',
 'lunar-basin':'rift-interference','primordial-throne':'rift-interference'
});
export const biomeHazard=id=>Object.hasOwn(BIOME_HAZARD_IDS,id)?BIOME_HAZARDS.find(h=>h.id===BIOME_HAZARD_IDS[id]):null;
export function biomeAdaptationModifier(biomeId,members,supply,resolveSpecies){
 const h=biomeHazard(biomeId);
 if(!h||!Array.isArray(members)||!['none','ration','survey','field'].includes(supply)||typeof resolveSpecies!=='function')return null;
 const roleCounter=members.some(d=>resolveSpecies(d)?.role===h.counterRole),kitCounter=supply===h.counterKit;
 const threatPercent=h.threatPercent-(roleCounter?4:0)-(kitCounter?4:0);
 const biomeAdaptation={version:1,biomeId,hazardId:h.id,roleCounter,kitCounter,threatPercent};
 return {id:'biome-adaptation',name:h.name+' · adapted trail',power:1+threatPercent/100,reward:1+h.rewardPercent/100,herbs:h.herbs,stones:h.stones,rareBonus:0,biomeAdaptation};
}
function stable(value){if(Array.isArray(value))return value.map(stable);if(value&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().filter(k=>value[k]!==undefined).map(k=>[k,stable(value[k])]));return value;}
function signature(op,terms){
 const text=JSON.stringify(stable({terms,token:op.token,type:op.typeId,biome:op.biomeId,modifier:op.modifierId,supply:op.supply,crew:op.crew,snapshot:op.snapshot,rareChance:op.rareChance,nodes:op.nodes.map(n=>({bones:n.bones,fossil:n.fossil,encounter:n.encounter}))}));
 let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);return (h>>>0).toString(36);
}
/** Integrity receipt, not a secret or server-authoritative anti-cheat signature. */
export const sealBiomeAdaptation=(op,terms)=>({...terms,signature:signature(op,terms)});
export function validateBiomeAdaptation(op,resolveSpecies){
 if(!op)return {ok:true};
 const terms=op.biomeAdaptation,marked=typeof op.token==='string'&&op.token.startsWith('biome-v1-');
 if(!terms&&!marked&&op.modifierId!=='biome-adaptation')return {ok:true};
 const fail={ok:false,reason:'This operation has changed or invalid frozen biome terms. Its cargo remains held.'};
 try{
  if(!terms||!marked||op.modifierId!=='biome-adaptation'||op.challengeId||op.weather||op.fieldOpportunity||op.fossilRecovery||!REGIONAL_IDS.includes(op.biomeId)||!Array.isArray(op.crew)||!Array.isArray(op.snapshot?.party)||op.snapshot.party.length!==op.crew.length||op.snapshot.party.some((d,i)=>d.id!==op.crew[i]))return fail;
  const expected=biomeAdaptationModifier(op.biomeId,op.snapshot.party,op.supply,resolveSpecies)?.biomeAdaptation;
  const {signature:held,...record}=terms;
  if(!expected||JSON.stringify(stable(record))!==JSON.stringify(stable(expected)))return fail;
  const count={'survey':3,'hunt':3,'recover':3,'escort':3,'explore':3,'camp-expedition':2,'deep-route':5,'ancient-trail':5}[op.typeId];
  if(!count||!Array.isArray(op.nodes)||op.nodes.length!==count||!Number.isSafeInteger(op.cleared)||op.cleared<0||op.cleared>count||!Array.isArray(op.cargo)||op.cargo.length!==op.cleared||!['active','ready','interrupted'].includes(op.status)||(op.status==='ready')!==(op.cleared===count)||!Number.isFinite(op.rareChance)||op.rareChance<0||op.rareChance>.42)return fail;
  if(op.nodes.some(n=>!Number.isSafeInteger(n?.bones)||n.bones<0||!Number.isFinite(n.encounter?.power)||n.encounter.power<=0))return fail;
  if(op.cargo.some((c,i)=>c?.bones!==op.nodes[i].bones||c.fossil?.speciesId!==op.nodes[i].fossil?.speciesId||c.fossil?.piece!==op.nodes[i].fossil?.piece))return fail;
  return held===signature(op,record)?{ok:true}:fail;
 }catch{return fail;}
}
