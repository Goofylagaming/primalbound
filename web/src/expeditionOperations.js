import {creditTrip} from './worldCredits.js';
import {validateDiscovery,settleDiscovery} from './discoveryReceipts.js';
import {biomeAdaptationModifier,sealBiomeAdaptation,validateBiomeAdaptation} from './biomeAdaptation.js';
import {snapshotProgression} from './progressionPerkState.js';
import {isFossilSpotlight} from './eventWeekend.js';
import {EVENT_OPERATION_ROUTES,eventRouteStart,OUTBREAK_REWARD} from './eventOperationRoutes.js';
import {OPERATION_TYPES,OPERATION_MODIFIERS,RESEARCH_BRANCHES} from './operationPlanningCatalog.js';
export {OPERATION_TYPES,OPERATION_MODIFIERS,RESEARCH_BRANCHES} from './operationPlanningCatalog.js';
import {strongestPackBond} from './packBonds.js';
import {sealOperationBond,validateOperationBond} from './packBondOperations.js';
import {FOSSIL_RECOVERY_MODIFIER,reviewFossilRecovery,validateFossilRecovery,sealFossilRecovery} from './fossilRecovery.js';
import {reviewFieldOpportunity,fieldOpportunitySeed,fieldOpportunityCandidates,settleFieldOpportunity} from './fieldOpportunities.js';
import {regionalDispatchResearch,regionalReturnState} from './regionalResearch.js';
import {regionalModifier,settleRegionalCondition} from "./regionalConditions.js";
import {recordCompanionDeed} from "./companionChronicle.js";
import {ancientEvidenceAfterExtraction} from './ancientEvidence.js';
import {missionAwayIds} from "./missionState.js";
import {freshOperations,normalizeOperations,freshResearchArchive,normalizeResearchArchive} from "./operationState.js";
import {normalizeChallengeExpeditions} from "./challengeExpeditionState.js";
import {speciesForDino,biomes as defaultBiomes,encounters as defaultEncounters} from "./game.js";
import {isPrimeActive} from "./growth.js";
import {setBonusesForItems} from "./equipmentSets.js";
export {freshOperations,normalizeOperations,freshResearchArchive,normalizeResearchArchive} from "./operationState.js";




export const CHALLENGE_EXPEDITIONS=[
 {id:"lone-tracker",name:"Lone Tracker",medal:"Lone Tracker",minStage:1,typeId:"hunt",modifierId:"predator-density",rule:"Deploy exactly one companion.",crewRule:"solo"},
 {id:"herbivore-stand",name:"Herbivore Stand",medal:"Greenwall Medal",minStage:100,typeId:"deep-route",modifierId:"harsh-weather",rule:"Every crew member must be an herbivore.",crewRule:"herbivore"},
 {id:"prime-less-pursuit",name:"Prime-less Pursuit",medal:"Uncrowned Medal",minStage:1000,typeId:"deep-route",modifierId:"guardian-presence",rule:"Use a crew with no active Prime companions.",crewRule:"no-prime"},
 {id:"unarmoured-trail",name:"Unarmoured Trail",medal:"Fieldcraft Medal",minStage:4000,typeId:"ancient-trail",modifierId:"guardian-presence",rule:"No set equipment may be equipped by the crew.",crewRule:"no-sets"},
 {id:"prime-circuit",name:"Prime Circuit",medal:"Firstlight Medal",minStage:10000,typeId:"ancient-trail",modifierId:"prime-territory",rule:"Deploy three active Prime companions.",crewRule:"prime-team"}
];
const challengeById=id=>CHALLENGE_EXPEDITIONS.find(x=>x.id===id)||null;
const FOSSIL_PIECES=["skull","vertebra","limb","rare-specimen"];
const emptyRecord=()=>({});
const hash=text=>{let h=2166136261;for(let i=0;i<text.length;i++){h^=text.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;};
const randomAt=(seed,index)=>{let x=(seed+Math.imul(index+1,0x9e3779b1))>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296;};
function eligibleDinos(save,crew){
 const away=missionAwayIds(save),owned=new Map((save.dinos||[]).filter(d=>d.owned).map(d=>[d.id,d]));
 if(!Array.isArray(crew)||crew.length<1||crew.length>3)return {ok:false,reason:"Choose one to three companions for the operation."};
 if(new Set(crew).size!==crew.length)return {ok:false,reason:"A companion can only fill one crew position."};
 if(crew.some(id=>!owned.has(id)))return {ok:false,reason:"The crew includes a companion you do not own."};
 if(crew.some(id=>owned.get(id)?.retired))return {ok:false,reason:'Return retired companions before preparing an operation.'};
 if(crew.some(id=>away.has(id)))return {ok:false,reason:"An assigned companion must return from its Sanctuary Mission first."};
 return {ok:true,members:crew.map(id=>owned.get(id))};
}
function loadoutDigest(save,crew){
 const ids=[...crew].sort(),dinos=ids.map(id=>(save.dinos||[]).find(d=>d.id===id)).filter(Boolean),equipped=save.inventory?.equipped||{};
 const gearIds=[...new Set(dinos.flatMap(d=>Object.values(equipped[d.id]||{}).filter(Boolean)))].sort();
 const gear=gearIds.map(uid=>(save.inventory?.items||[]).find(x=>x.uid===uid)).filter(Boolean).sort((a,b)=>a.uid.localeCompare(b.uid));
 const fields={...snapshotProgression(save,crew),stage:save.stage,crew:ids,dinos,equipped:Object.fromEntries(ids.map(id=>[id,equipped[id]||{}])),gear,titans:save.titans,idle:save.idle};
 return {token:hash(JSON.stringify(fields)).toString(36),snapshot:{crew:[...crew],party:crew.map(id=>({...dinos.find(d=>d.id===id)})),save:{...snapshotProgression(save,crew),stage:save.stage,active:[...crew],formation:[...crew],missions:{assignments:[]},inventory:{items:gear,equipped:Object.fromEntries(ids.map(id=>[id,equipped[id]||{}]))},titans:save.titans,idle:{claws:save.idle?.claws||0,guard:save.idle?.guard||0},primeTrials:save.primeTrials}}};
}
function challengeRuleError(challenge,members,snapshot){
 if(!challenge)return null;
 if(challenge.crewRule==="solo"&&members.length!==1)return "Lone Tracker requires exactly one companion.";
 if(challenge.crewRule==="herbivore"&&members.some(d=>speciesForDino(d)?.diet!=="Herbivore"))return "Herbivore Stand only accepts herbivore companions.";
 if(challenge.crewRule==="no-prime"&&members.some(isPrimeActive))return "Prime-less Pursuit does not allow active Prime companions.";
 if(challenge.crewRule==="no-sets"&&setBonusesForItems(snapshot.save.inventory.items).sets.length)return "Unarmoured Trail does not allow set equipment on the selected crew.";
 if(challenge.crewRule==="prime-team"&&(members.length!==3||members.some(d=>!isPrimeActive(d))))return "Prime Circuit requires three active Prime companions.";
 return null;
}
function chooseBiome(config,biomes,encounters,stage){
 const biome=biomes.find(x=>x.id===config.biomeId);if(!biome)return null;
 const candidates=encounters.filter(e=>e.biome===biomes.indexOf(biome)&&e.global<=stage);return candidates.length?{biome,candidates}:null;
}
export function operationRareChance(save,{supply="none",typeId="survey",rareBonus=0}={}){
 const biology=Math.max(0,Math.min(3,Number(save.researchArchive?.projects?.biology)||0));
 return Math.max(0,Math.min(.42,(supply==="survey"?.28:.08)+biology*.035+(typeId==="recover"?.1:0)+rareBonus));
}
export function operationReview(save,config,{biomes,encounters,now}){
 const challenge=config.challengeId?challengeById(config.challengeId):null;
 const eventRoute=EVENT_OPERATION_ROUTES.find(route=>route.id===config.modifierId);
 const eventStartsAt=eventRoute?eventRouteStart(eventRoute,now):null;
 if(eventRoute&&(challenge||eventStartsAt===null))return {ok:false,reason:"This event route is available only during its weekend and cannot be combined with a Challenge."};
 if(config.challengeId&&!challenge)return {ok:false,reason:"Choose a valid challenge expedition."};
 if(challenge&&save.stage<challenge.minStage)return {ok:false,reason:`${challenge.name} unlocks at stage ${challenge.minStage.toLocaleString("en-AU")}.`};
 const crew=eligibleDinos(save,config.crew);if(!crew.ok)return crew;
 if(challenge&&config.modifierId==='biome-adaptation')return {ok:false,reason:'Biome adaptation cannot combine with a Challenge expedition.'};
 if(challenge&&config.modifierId==="regional-opportunity")return {ok:false,reason:"Regional opportunities cannot combine with Challenges."};
 const field=config.modifierId==="regional-opportunity"?reviewFieldOpportunity(save,config.biomeId,{biomes,encounters}):null;if(field&&!field.ok)return field;
 const opportunity=field?.opportunity||null;
 if(challenge&&config.modifierId==="fossil-recovery")return {ok:false,reason:"Targeted fossil recovery cannot combine with Challenges."};
 const dig=config.modifierId==="fossil-recovery"?reviewFossilRecovery(save,config.fossilSpeciesId,config.biomeId):null;if(dig&&!dig.ok)return dig;
 const recovery=dig?.recovery||null;
 const type=OPERATION_TYPES.find(x=>x.id===(challenge?.typeId||eventRoute?.typeId||opportunity?.typeId||(recovery?"recover":config.typeId)));if(!type)return {ok:false,reason:"Choose an operation type."};
 if(type.id==="deep-route"&&(save.researchArchive?.projects?.logistics||0)<1)return {ok:false,reason:"Logistics research level 1 unlocks Deep Routes."};
 const region=chooseBiome(config,biomes,encounters,save.stage);if(!region)return {ok:false,reason:"This region is beyond your cleared frontier."};
 if(type.id==="camp-expedition"){
  const stage=biomes.indexOf(region.biome)*50+11;
  if(save.stage<stage)return {ok:false,reason:"Reveal this region’s Survey Camp by clearing its first ten stages."};
  if((save.researchArchive?.projects?.logistics||0)<1)return {ok:false,reason:"Logistics I unlocks Survey Camp Expeditions."};
 }
 const outbreakGuardians=eventRoute?.id==='guardian-outbreak'?region.candidates.filter(encounter=>encounter.boss):null;
 if(outbreakGuardians&&!outbreakGuardians.length)return {ok:false,reason:"Reach a Guardian in this region before dispatching an Outbreak Hunt."};
 if(challenge&&config.modifierId==="regional-weather")return {ok:false,reason:"Regional weather cannot be combined with a Challenge expedition."};
 const adaptation=config.modifierId==='biome-adaptation'?biomeAdaptationModifier(region.biome.id,crew.members,config.supply||'none',speciesForDino):null;
 const modifier=adaptation||eventRoute||(recovery?FOSSIL_RECOVERY_MODIFIER:opportunity?{id:"regional-opportunity",name:opportunity.name,power:opportunity.power,reward:opportunity.reward,rareBonus:opportunity.rareBonus,herbs:opportunity.herbs,stones:opportunity.stones}:!challenge&&config.modifierId==="regional-weather"?regionalModifier(save,region.biome.id):OPERATION_MODIFIERS.find(x=>x.id===(challenge?.modifierId||config.modifierId||"none")));if(!modifier)return {ok:false,reason:"Choose a route condition."};
 if(modifier.id==="guardian-presence"&&(save.researchArchive?.projects?.["guardian-studies"]||0)<1)return {ok:false,reason:"Guardian Studies level 1 reveals this route condition."};
 if(modifier.id==="prime-territory"&&(save.researchArchive?.projects?.["ancient-studies"]||0)<2)return {ok:false,reason:"Ancient Studies level 2 reveals Prime Territory."};
 if(type.id==="ancient-trail"&&(save.researchArchive?.projects?.["ancient-studies"]||0)<1)return {ok:false,reason:"Ancient Studies level 1 unlocks Ancient Trails."};
 const craftsmanship=save.researchArchive?.projects?.craftsmanship||0;
 if(!challenge&&config.supply==="field"&&craftsmanship<1)return {ok:false,reason:"Craftsmanship level 1 unlocks the full field kit."};
 const kitDiscount=craftsmanship>=2?1:0;
 const supply=challenge?"none":config.supply||"none",kitCosts={none:{herbs:0,stones:0},ration:{herbs:Math.max(1,2-kitDiscount),stones:0},survey:{herbs:0,stones:Math.max(1,2-kitDiscount)},field:{herbs:1,stones:1}}[supply];if(!kitCosts)return {ok:false,reason:"Choose a valid supply kit."};
 const research=modifier.weather?regionalDispatchResearch(save,modifier.weather):null;
 const costs={herbs:kitCosts.herbs+modifier.herbs-(research?.discount.herbs||0),stones:kitCosts.stones+modifier.stones-(research?.discount.stones||0)};
 if(costs.herbs>(save.idle?.herbs||0)||costs.stones>(save.idle?.stones||0))return {ok:false,reason:"Collect the Herbs or Stone required by this route and kit."};
 const digest=loadoutDigest(save,config.crew),ruleError=challengeRuleError(challenge,crew.members,digest.snapshot);if(ruleError)return {ok:false,reason:ruleError};
 const packBond=challenge||modifier.id==='prime-territory'?null:strongestPackBond(save,config.crew);
 const challengeId=challenge?.id||null,token=(adaptation?"biome-v1-":"")+(recovery?"dig-v1-":"")+(packBond?"bond-v1-":"")+hash(JSON.stringify({type:type.id,biome:region.biome.id,modifier:modifier.id,supply,crew:config.crew,challengeId,...(eventRoute?{eventStartsAt}:{}),...(modifier.weather?{weather:modifier.weather}:{}),...(adaptation?{biomeAdaptation:adaptation.biomeAdaptation}:{}),...(research?{researchBenefits:research}:{}),...(opportunity?{fieldOpportunity:opportunity}:{}),...(recovery?{fossilRecovery:recovery}:{}),...(packBond?{packBond}:{}),loadout:digest.token,stage:save.stage,herbs:save.idle?.herbs||0,stones:save.idle?.stones||0,nextId:save.operations?.nextId||1})).toString(36);
 const fossilSpotlight=Boolean(recovery&&isFossilSpotlight(now));
 const rareChance=operationRareChance(save,{supply,typeId:type.id,rareBonus:(modifier.rareBonus||0)+(research?.rareBonus||0)+(packBond?.rareBonus||0)+(fossilSpotlight ? .10 : 0)});
 const count=type.nodes,seed=opportunity?fieldOpportunitySeed(opportunity.biomeId,opportunity.step):challenge?hash(`primalbound-challenge-v1:${challengeId}:${region.biome.id}:${save.stage}`):hash(token+":"+(save.operations?.nextId||1)),rewards=[];
 const baseMin=Math.round((18+Math.sqrt(save.stage)*2)*type.reward*modifier.reward),baseMax=baseMin+Math.max(5,Math.round(baseMin*.18));
 const latestTier=Math.max(...region.candidates.map(e=>e.tier||1));
 const candidates=recovery?region.candidates.filter(e=>!(e.boss||e.finalGuardian)||e.global<save.stage):opportunity?fieldOpportunityCandidates(opportunity,{biomes,encounters}):challenge?region.candidates.filter(e=>(e.tier||1)===latestTier):region.candidates;
 for(let i=0;i<count;i++){
  const roll=randomAt(seed,i);let pool=candidates;
  if(outbreakGuardians&&i===count-1)pool=outbreakGuardians;
  if(opportunity?.kind==="predator-pressure"&&i===count-1)pool=candidates.filter(e=>e.global===opportunity.targetGlobal);
  if(i===count-1&&count>3){const threats=candidates.filter(x=>x.boss||x.finalGuardian);if(threats.length)pool=threats;}
  const encounter={...pool[Math.floor(randomAt(seed,i+11)*pool.length)]};
  const bones=baseMin+Math.floor(roll*(baseMax-baseMin+1));
  const rare=randomAt(seed,i+21)<rareChance;
  const fossilPiece=rare?"rare-specimen":["skull","vertebra","limb"][Math.floor(randomAt(seed,i+31)*3)];
  const fossilSpecies=recovery?recovery.speciesId:encounter.creature;
  encounter.power=Math.max(1,Math.round(encounter.power*type.modifier*modifier.power*(supply==="field"?.94:1)));
  if(type.id==="ancient-trail"&&i===count-1){const specimen=speciesForDino({id:encounter.creature})?.name||"Ancient",name=(encounter.mutation?"Mutant ":"")+specimen+" Trail Warden";encounter.name=name;encounter.enemy=name;encounter.boss=true;encounter.finalGuardian=true;encounter.power=Math.round(encounter.power*1.35);}
  rewards.push({bones,fossil:{speciesId:fossilSpecies,piece:fossilPiece},encounter});
 }
 const frozenRecovery=recovery?sealFossilRecovery(recovery,rewards,digest.snapshot,supply,rareChance,token):null;
 return JSON.parse(JSON.stringify({ok:true,review:{token,...(fossilSpotlight?{fossilSpotlight}:{}),type,biome:region.biome,modifier,...(opportunity?{fieldOpportunity:opportunity}:{}),...(frozenRecovery?{fossilRecovery:frozenRecovery}:{}),...(packBond?{packBond}:{}),weather:modifier.weather||null,researchBenefits:research,rareChance,supply,costs,nodes:rewards,baseMin,baseMax,crew:[...config.crew],snapshot:digest.snapshot,stage:save.stage,challengeId,challengeSeed:challenge?seed:null}}));
}
export function dispatchOperation(save,review,now=Date.now()){
 if(!review?.ok||!review.review)return {ok:false,reason:"Review the operation before dispatch."};
 if(save.operations?.active)return {ok:false,reason:"Finish or extract your current operation first."};
 if(!Number.isSafeInteger(now)||now<0)return {ok:false,reason:"Invalid operation clock."};
 const planned=review.review,canonical=operationReview(save,{typeId:planned.type?.id,biomeId:planned.biome?.id,modifierId:planned.modifier?.id,supply:planned.supply,crew:planned.crew,challengeId:planned.challengeId||null,fossilSpeciesId:planned.fossilRecovery?.speciesId},{biomes:defaultBiomes,encounters:defaultEncounters,now});
 if(!canonical.ok)return {...canonical,reason:canonical.reason+" Review the operation again."};
 if(JSON.stringify(canonical.review)!==JSON.stringify(planned))return {ok:false,reason:"Your operation terms changed. Review the operation again."};
 review=canonical;

 const check=loadoutDigest(save,review.review.crew);
 const challengeId=review.review.challengeId||null,challenge=challengeById(challengeId);
 if(challengeId&&!challenge)return {ok:false,reason:"Choose a valid challenge expedition."};
 const validated=eligibleDinos(save,review.review.crew);if(!validated.ok)return validated;
 if(challenge&&(save.stage<challenge.minStage||challengeRuleError(challenge,validated.members,check.snapshot)))return {ok:false,reason:"The challenge requirements changed. Review the operation again."};
 const costs=review.review.costs;if(costs.herbs>(save.idle?.herbs||0)||costs.stones>(save.idle?.stones||0))return {ok:false,reason:"The selected supplies are no longer available."};
 const id="operation-"+Math.max(1,Math.floor(Number(save.operations?.nextId)||1));
 const active=JSON.parse(JSON.stringify({id,token:review.review.token,typeId:review.review.type.id,typeName:review.review.type.name,biomeId:review.review.biome.id,biomeName:review.review.biome.name,modifierId:review.review.modifier.id,modifierName:review.review.modifier.name,supply:review.review.supply,crew:[...review.review.crew],snapshot:review.review.snapshot,nodes:review.review.nodes.map((x,i)=>({...x,index:i+1,cleared:false})),cleared:0,cargo:[],status:"active",nodeStarted:false,startedAt:now,...(review.review.weather?{weather:review.review.weather,rareChance:review.review.rareChance,...(review.review.researchBenefits?{researchBenefits:review.review.researchBenefits}:{})}:{}),...(review.review.fossilRecovery?{fossilRecovery:review.review.fossilRecovery,rareChance:review.review.rareChance}:{}),...(review.review.fieldOpportunity?{fieldOpportunity:review.review.fieldOpportunity,rareChance:review.review.rareChance}:{}),...(challenge?{challengeId:challenge.id,challengeSeed:review.review.challengeSeed}:{})}));
 if(review.review.modifier.biomeAdaptation){active.rareChance=review.review.rareChance;active.biomeAdaptation=sealBiomeAdaptation(active,review.review.modifier.biomeAdaptation);}
 if(review.review.packBond){active.rareChance=review.review.rareChance;active.packBond=sealOperationBond(active,review.review.packBond);}
 const challengeProgress=normalizeChallengeExpeditions(save.challengeExpeditions);if(challenge)challengeProgress.records[challenge.id].attempts=Math.min(1000000,challengeProgress.records[challenge.id].attempts+1);
 return {ok:true,save:{...save,...(challenge?{challengeExpeditions:challengeProgress}:{}),operations:{...freshOperations(),...(save.operations||{}),nextId:Number(id.split("-").at(-1))+1,active,history:save.operations?.history||[]},idle:{...save.idle,herbs:(save.idle?.herbs||0)-costs.herbs,stones:(save.idle?.stones||0)-costs.stones}}};
}
export function startOperationNode(save,id){const op=save.operations?.active;if(!op||op.id!==id||op.status!=="active"||op.nodeStarted||!Array.isArray(op.nodes)||op.cleared>=op.nodes.length)return {ok:false,reason:"This operation node is not ready."};const discoveryCheck=validateDiscovery(save);if(!discoveryCheck.ok)return discoveryCheck;const adaptation=validateBiomeAdaptation(op,speciesForDino);if(!adaptation.ok)return adaptation;const bond=validateOperationBond(op);if(!bond.ok)return bond;const dig=validateFossilRecovery(save,op,{biomes:defaultBiomes,encounters:defaultEncounters});if(!dig.ok)return dig;const field=settleFieldOpportunity(save,op,{biomes:defaultBiomes,encounters:defaultEncounters});if(!field.ok)return field;const weather=settleRegionalCondition(save,op);if(!weather.ok)return weather;return {ok:true,save:{...save,operations:{...save.operations,active:{...op,nodeStarted:true}}},encounter:op.nodes[op.cleared].encounter,snapshot:op.snapshot};}
export function resolveOperationNode(save,id,victory,expectedNodeIndex,expectedToken){const op=save.operations?.active;if(!op||op.id!==id||!op.nodeStarted)return {ok:false,reason:"Operation state changed. The result was not applied."};if((expectedNodeIndex!==undefined&&expectedNodeIndex!==op.cleared)||(expectedToken!==undefined&&expectedToken!==op.token))return {ok:false,reason:"This battle belongs to an earlier operation node."};const discoveryCheck=validateDiscovery(save);if(!discoveryCheck.ok)return discoveryCheck;const adaptation=validateBiomeAdaptation(op,speciesForDino);if(!adaptation.ok)return adaptation;const bond=validateOperationBond(op);if(!bond.ok)return bond;const dig=validateFossilRecovery(save,op,{biomes:defaultBiomes,encounters:defaultEncounters});if(!dig.ok)return dig;const node=op.nodes[op.cleared];if(!node)return {ok:false,reason:"No operation node remains."};const cargo=victory?[...op.cargo,{bones:node.bones,fossil:node.fossil}]:op.cargo,cleared=op.cleared+(victory?1:0),status=victory&&cleared===op.nodes.length?"ready":victory?"active":"interrupted";const updated={...op,cleared,cargo,status,nodeStarted:false};return {ok:true,save:{...save,operations:{...save.operations,active:updated}}};}
export function extractOperation(save,id){
 const op=save.operations?.active;if(!op||op.id!==id||!["ready","active","interrupted"].includes(op.status))return {ok:false,reason:"No operation cargo is ready to extract."};if(op.nodeStarted)return {ok:false,reason:"Finish or abandon the current node before extracting."};
 if(!Array.isArray(op.nodes)||!Array.isArray(op.cargo)||!Number.isSafeInteger(op.cleared)||op.cleared<0||op.cleared>op.nodes.length||op.cargo.length!==op.cleared||op.cargo.some(entry=>!Number.isSafeInteger(entry?.bones)||entry.bones<0||typeof entry.fossil?.speciesId!=="string"||!entry.fossil.speciesId||!FOSSIL_PIECES.includes(entry.fossil.piece)))return {ok:false,reason:"This operation has invalid frozen cargo. Nothing was collected."};
 const discoveryCheck=validateDiscovery(save);if(!discoveryCheck.ok)return discoveryCheck;const adaptation=validateBiomeAdaptation(op,speciesForDino);if(!adaptation.ok)return adaptation;const bond=validateOperationBond(op);if(!bond.ok)return bond;const dig=validateFossilRecovery(save,op,{biomes:defaultBiomes,encounters:defaultEncounters});if(!dig.ok)return dig;
 const field=settleFieldOpportunity(save,op,{biomes:defaultBiomes,encounters:defaultEncounters});if(!field.ok)return field;
 const regional=settleRegionalCondition(save,op);if(!regional.ok)return regional;
 const discovery=settleDiscovery(save);if(!discovery.ok)return discovery;
 const archive=normalizeResearchArchive(save.researchArchive),fossils={...archive.fossils};let fossilCount=archive.fossilCount,bonusInsight=0;const previousCount=fossilCount;
 for(const entry of op.cargo){const speciesId=entry.fossil.speciesId,record={...(fossils[speciesId]||emptyRecord())};if(op.fossilRecovery&&(!Number.isSafeInteger(record[entry.fossil.piece]??0)||(record[entry.fossil.piece]??0)<0||!Number.isSafeInteger((record[entry.fossil.piece]??0)+1)))return {ok:false,reason:"This fossil count cannot safely accept more finds. Dig rewards remain held."};if(!record[entry.fossil.piece]){record[entry.fossil.piece]=1;fossilCount++;if(!fossils[speciesId])bonusInsight+=2;if(FOSSIL_PIECES.every(piece=>record[piece]))bonusInsight+=3;}else{record[entry.fossil.piece]++;bonusInsight++;}fossils[speciesId]=record;}
 for(const [at,reward] of [[5,2],[15,5],[30,10],[60,20]])if(previousCount<at&&fossilCount>=at)bonusInsight+=reward;
 if(op.fossilRecovery&&fossilCount>999999999)return {ok:false,reason:"The archive is full. Dig rewards remain held."};
 const outbreakFirstClear=op.modifierId==="guardian-outbreak"&&op.nodes.length===3&&op.cleared===3&&op.nodes.at(-1)?.encounter?.boss===true&&save.operations.outbreakCleared!==true;
 const bones=op.cargo.reduce((n,x)=>n+x.bones,0)+(outbreakFirstClear?OUTBREAK_REWARD:0),challenge=challengeById(op.challengeId),challengeCleared=!!challenge&&op.cleared===op.nodes.length,history=[...(save.operations.history||[]),{id:op.id,typeId:op.typeId,biomeId:op.biomeId,modifierId:op.modifierId,cleared:op.cleared,total:op.nodes.length,bones,...(op.fossilRecovery?{fossilSpeciesId:op.fossilRecovery.speciesId}:{}),...(op.fieldOpportunity?{opportunityKind:op.fieldOpportunity.kind,opportunityCompleted:field.completed,materials:field.bonus}:{}),...(challenge?{challengeId:challenge.id,challengeCleared}:{}),...(op.discovery?{discoveryId:`discovery-v1-${op.discovery.slot}-${op.discovery.region}`,discoveryCompleted:discovery.completed}:{}),finishedAt:Date.now()}].slice(-20);
 const challengeProgress=normalizeChallengeExpeditions(save.challengeExpeditions);if(challenge){const record=challengeProgress.records[challenge.id];record.bestCleared=Math.max(record.bestCleared,Math.min(5,op.cleared));record.cleared=record.cleared||challengeCleared;}
 if(!Number.isSafeInteger(save.bones)||save.bones<0||!Number.isSafeInteger(bones)||!Number.isSafeInteger(save.bones+bones)||!Number.isSafeInteger(archive.insight+bonusInsight)||archive.insight+bonusInsight>999999)return {ok:false,reason:"Your field rewards are still held. Make room in Bones or Research Insight before collecting."};
 const primeRoute=op.typeId==="ancient-trail"&&op.modifierId==="prime-territory"&&op.nodes.length===5&&op.cleared===op.nodes.length;
 const primeTerritoryAncientTrailClears=Math.min(999999,Math.max(0,Math.floor(Number(save.operations?.primeTerritoryAncientTrailClears)||0))+(primeRoute?1:0));
 return {ok:true,rewards:{bones,...(outbreakFirstClear?{outbreakBonus:OUTBREAK_REWARD}:{}),fossils:op.cargo.length,insight:bonusInsight,...(op.fieldOpportunity?{opportunityCompleted:field.completed,materials:field.bonus}:{}),...(challenge?{challenge:{id:challenge.id,name:challenge.name,medal:challenge.medal,cleared:challengeCleared}}:{})},save:recordCompanionDeed({...(op.cleared===op.nodes.length?creditTrip(save,op):save),fieldOpportunities:field.state,...(field.completed?{idle:{...save.idle,herbs:(save.idle?.herbs||0)+field.bonus.herbs,stones:(save.idle?.stones||0)+field.bonus.stones}}:{}),regionalResearch:regionalReturnState(save,op),regionalConditions:regional.state,ancientHunts:ancientEvidenceAfterExtraction(save,op),...(challenge?{challengeExpeditions:challengeProgress}:{}),bones:(save.bones||0)+bones,researchArchive:{...archive,insight:archive.insight+bonusInsight,fossils,fossilCount},operations:{...save.operations,...(discovery.ledger?{exploration:discovery.ledger}:{}),...(discovery.seasonChallenges?{seasonChallenges:discovery.seasonChallenges}:{}),active:null,history,primeTerritoryAncientTrailClears,...(outbreakFirstClear?{outbreakCleared:true}:{})}},{kind:op.cleared===op.nodes.length?'routes':null,bonded:true,sourceId:op.id,target:(op.typeName||op.typeId)+' · '+(op.biomeName||op.biomeId),crew:op.crew,at:history.at(-1).finishedAt})};
}
export function researchProject(save,id){const branch=RESEARCH_BRANCHES.find(x=>x.id===id);if(!branch)return {ok:false,reason:"Unknown research project."};const archive=normalizeResearchArchive(save.researchArchive),level=archive.projects[id]||0;if(level>=branch.costs.length)return {ok:false,reason:"This research project is complete."};const cost=branch.costs[level];if(archive.insight<cost)return {ok:false,reason:"Collect more Research Insight from operations and fossil milestones."};return {ok:true,level:level+1,save:{...save,researchArchive:{...archive,insight:archive.insight-cost,projects:{...archive.projects,[id]:level+1}}}};}
export const fossilPieces=FOSSIL_PIECES;
