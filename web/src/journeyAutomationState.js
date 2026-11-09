/** Optional W62 preferences. No running session or rewards are persisted here. */
export const JOURNEY_PROFILE_LIMIT = 5;
export const JOURNEY_LIMIT_DEFAULTS = Object.freeze({maxBattles:20,targetStage:0,storagePercent:90,tonicReserve:0});
const own=(value,key)=>Object.prototype.hasOwnProperty.call(value,key);
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const exact=(value,keys)=>object(value)&&Object.keys(value).length===keys.length&&keys.every(key=>own(value,key));
const integer=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const limitKeys=Object.keys(JOURNEY_LIMIT_DEFAULTS);
const ruleKeys=['autoMode','guardianStop','tierStop','staminaStop','storageStop','healthStop',...limitKeys];
function invalid(){throw Object.assign(new Error('Invalid or unsupported Auto Journey profiles. The original save was kept.'),{code:'INVALID_JOURNEY_AUTOMATION'});}
export function validJourneyLimits(value){return exact(value,limitKeys)&&integer(value.maxBattles,1,100)&&integer(value.targetStage,0,10000)&&integer(value.storagePercent,1,100)&&integer(value.tonicReserve,0,999);}
export function validJourneyRules(value){return exact(value,ruleKeys)&&['cautious','continuous'].includes(value.autoMode)&&['guardianStop','tierStop','storageStop'].every(key=>typeof value[key]==='boolean')&&integer(value.staminaStop,0,100)&&integer(value.healthStop,0,100)&&validJourneyLimits(Object.fromEntries(limitKeys.map(key=>[key,value[key]])));}
export function validJourneyProfileName(value){return typeof value==='string'&&value===value.trim()&&value.length>0&&[...value].length<=40&&!/[\u0000-\u001f\u007f-\u009f]/u.test(value);}
export function freshJourneyAutomation(){return {version:1,nextId:1,limits:{...JOURNEY_LIMIT_DEFAULTS},profiles:[]};}
export function normalizeJourneyAutomation(value){
 if(value==null)return null;
 if(!exact(value,['version','nextId','limits','profiles'])||value.version!==1||!integer(value.nextId,1,1000000)||!validJourneyLimits(value.limits)||!Array.isArray(value.profiles)||value.profiles.length>JOURNEY_PROFILE_LIMIT)invalid();
 const ids=new Set();
 const profiles=value.profiles.map(profile=>{
  if(!exact(profile,['id','name','rules'])||typeof profile.id!=='string'||!/^journey-[1-9][0-9]{0,5}$/.test(profile.id)||Number(profile.id.slice(8))>=value.nextId||ids.has(profile.id)||!validJourneyProfileName(profile.name)||!validJourneyRules(profile.rules))invalid();
  ids.add(profile.id);return {id:profile.id,name:profile.name,rules:Object.fromEntries(ruleKeys.map(key=>[key,profile.rules[key]]))};
 });
 return {version:1,nextId:value.nextId,limits:Object.fromEntries(limitKeys.map(key=>[key,value.limits[key]])),profiles};
}
export function readJourneyLimits(save){
 const state=normalizeJourneyAutomation(save?.journeyAutomation);
 return state?state.limits:null;
}
export function captureJourneyRules(save){
 const limits=readJourneyLimits(save)||JOURNEY_LIMIT_DEFAULTS;
 return {autoMode:save.autoMode==='continuous'?'continuous':'cautious',guardianStop:save.guardianStop===true,tierStop:save.tierStop===true,staminaStop:integer(save.staminaStop,1,100)?save.staminaStop:0,storageStop:save.storageStop===true,healthStop:integer(save.healthStop,1,100)?save.healthStop:0,...limits};
}
export function journeyConfigurationKey(save){
 // Profile-library edits are deliberately excluded: they do not change an active rule.
 return JSON.stringify([save.autoAdvance!==false,captureJourneyRules(save),Boolean(save.journeyAutomation),save.formation||save.active||[],save.journeyEquip===true,save.journeyGrowthReserve||0]);
}
