import {JOURNEY_PROFILE_LIMIT,normalizeJourneyAutomation,freshJourneyAutomation,captureJourneyRules,validJourneyLimits,validJourneyProfileName,validJourneyRules} from './journeyAutomationState.js';
const base={autoMode:'cautious',guardianStop:false,tierStop:true,staminaStop:10,storageStop:true,healthStop:50,maxBattles:20,targetStage:0,storagePercent:90,tonicReserve:0};
export const JOURNEY_PRESETS=Object.freeze([
 {id:'safe',name:'Safe',description:'Cautious; stop before Guardians and new tiers, at 65% Health, or after 10 victories.',rules:Object.freeze({...base,guardianStop:true,staminaStop:25,healthStop:65,maxBattles:10,storagePercent:85})},
 {id:'balanced',name:'Balanced',description:'Cautious; stop at a new tier, 50% Health, or after 20 victories.',rules:Object.freeze({...base})},
 {id:'aggressive',name:'Aggressive',description:'Continuous; accept stronger encounters, but stop at 25% Health or after 20 victories. Not a win guarantee.',rules:Object.freeze({...base,autoMode:'continuous',tierStop:false,staminaStop:0,healthStop:25,storagePercent:95})}
]);
const fail=reason=>({ok:false,reason});
export function journeyProfileReviewKey(save){return JSON.stringify([save.journeyAutomation??null,captureJourneyRules(save)]);}
function applyRules(save,state,rules){
 const {maxBattles,targetStage,storagePercent,tonicReserve,...legacy}=rules;
 return {...save,...legacy,journeyAutomation:{...state,limits:{maxBattles,targetStage,storagePercent,tonicReserve}}};
}
/** Rechecked by the App's synchronous save transaction. Never changes a pack or starts combat. */
export function journeyProfileAction(save,action,context={}){
 if(context.battleActive||context.battlePreparing)return fail('Finish or close the battle before changing Auto Journey profiles.');
 if(save.offlineJourney)return fail('Resolve or cancel the prepared Offline Journey before changing profiles.');
 try{
  if(!action||action.expected!==journeyProfileReviewKey(save))return fail('The Journey setup changed. Review the current settings and try again.');
  const state=normalizeJourneyAutomation(save.journeyAutomation)||freshJourneyAutomation();
  if(action.kind==='limits'){
   if(!validJourneyLimits(action.limits))return fail('Use whole-number limits: 1–100 battles, stage 0–10,000, storage 1–100%, and 0–999 stored tonics.');
   return {ok:true,save:{...save,journeyAutomation:{...state,limits:{...action.limits}}},reason:'Journey limits applied. No battle was started.'};
  }
  if(action.kind==='preset'||action.kind==='apply'){
   const profile=action.kind==='preset'?JOURNEY_PRESETS.find(item=>item.id===action.id):state.profiles.find(item=>item.id===action.id);
   if(!profile||!validJourneyRules(profile.rules))return fail('This Journey profile is no longer available.');
   return {ok:true,save:applyRules(save,state,profile.rules),reason:profile.name+' rules applied. Auto Advance, your pack and resources are unchanged.'};
  }
  if(action.kind==='save'){
   const name=typeof action.name==='string'?action.name.trim():'';
   if(!validJourneyProfileName(name))return fail('Enter a profile name of 1–40 characters without control characters.');
   const existing=action.id?state.profiles.find(item=>item.id===action.id):null;
   if(action.id&&!existing)return fail('The profile to replace no longer exists.');
   if(!existing&&(state.profiles.length>=JOURNEY_PROFILE_LIMIT||state.nextId>=1000000))return fail('Five profiles are already saved. Replace or delete one first.');
   const profile={id:existing?.id||'journey-'+state.nextId,name,rules:captureJourneyRules(save)};
   const profiles=existing?state.profiles.map(item=>item.id===existing.id?profile:item):[...state.profiles,profile];
   // Saving a profile alone must not activate the optional W62 limits on a legacy save.
   if(!save.journeyAutomation)return fail('Apply a preset or battle limit before saving a profile.');
   return {ok:true,save:{...save,journeyAutomation:{...state,profiles,nextId:state.nextId+(existing?0:1)}},reason:'Journey profile saved. Current rules and progression were kept.'};
  }
  if(action.kind==='delete'){
   if(!state.profiles.some(item=>item.id===action.id))return fail('This Journey profile no longer exists.');
   return {ok:true,save:{...save,journeyAutomation:{...state,profiles:state.profiles.filter(item=>item.id!==action.id)}},reason:'Profile deleted. Current rules and your pack are unchanged.'};
  }
  return fail('Unknown Journey profile action.');
 }catch(error){return fail(error.message);}
}
