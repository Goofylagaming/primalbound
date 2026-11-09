import {normalizeJourneyLimits} from './journeyAutomationState.js';
const rule=(autoMode,guardianStop,tierStop,staminaStop,healthStop,journeyPowerMargin,journeyRunLimit,journeyStoragePercent=90)=>Object.freeze({autoMode,guardianStop,tierStop,staminaStop,healthStop,storageStop:true,journeyPowerMargin,journeyRunLimit,journeyStoragePercent});
export const JOURNEY_PROFILES=Object.freeze([
 Object.freeze({id:'safe',name:'Safe',description:'Pause at bosses; require a 25% power margin and keep 60% pack Health.',rules:rule('cautious',true,true,20,60,25,10)}),
 Object.freeze({id:'balanced',name:'Balanced',description:'Advance with a 10% power margin; pause at tier boundaries or after 20 fights.',rules:rule('cautious',false,true,10,30,10,20)}),
 Object.freeze({id:'aggressive',name:'Aggressive',description:'Continuous progression without a power or Health gate; stop at 50 fights or 90% gear storage.',rules:rule('continuous',false,false,0,0,0,50)}),
 Object.freeze({id:'boss-checkpoint',name:'Boss checkpoint',description:'Stop before the next Elite or boss so you can review its mechanics.',rules:rule('continuous',true,true,10,30,0,20)}),
 Object.freeze({id:'short-session',name:'Short session',description:'Cautious progression for at most five fights, including the fight you start.',rules:rule('cautious',false,true,10,30,0,5)}),
 Object.freeze({id:'gear-care',name:'Gear care',description:'Leave extra inventory room: stop at 75% gear storage with a 15% power margin.',rules:rule('cautious',false,true,20,50,15,10,75)})
]);
export function journeyProfileId(save){
 return JOURNEY_PROFILES.find(profile=>Object.entries(profile.rules).every(([key,value])=>{
  const current=key==='autoMode'?(save.autoMode==='continuous'?'continuous':'cautious'):key==='journeyStoragePercent'?(normalizeJourneyLimits(save)[key]||90):typeof value==='boolean'?save[key]===true:Number(save[key]||0);
  return current===value;
 }))?.id||'custom';
}
export function applyJourneyProfile(save,id,context={}){
 const profile=JOURNEY_PROFILES.find(item=>item.id===id);
 if(!profile)return {ok:false,reason:'Choose an available Journey profile.'};
 if(context.battleActive||context.battlePreparing)return {ok:false,reason:'Close the current battle before applying a Journey profile.'};
 if(save.offlineJourney)return {ok:false,reason:'Resolve or cancel the prepared Offline Journey before changing its rules.'};
 // Only safety rules change. Never enable Auto Advance, equip gear, buy Growth,
 // change crew, erase a target stage, start a fight, or spend currency here.
 return {ok:true,save:{...save,...profile.rules}};
}
