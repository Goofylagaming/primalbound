import {encounters} from './game.js';
import {freshAscentSession,prepareAscentStart,applyAscentStart,prepareAscentClaim,applyAscentClaim,prepareAscentExit,applyAscentExit} from './primeAscentSession.js';
import {readBoundAscentCheckpoint,prepareAscentAdvance,applyAscentAdvance} from './primeAscentCheckpoint.js';
/** commit compares the complete expected save synchronously in the owning React update. */
export async function requestAscentAction({action,readSave,readContext,commit,randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]}){
 const blocked=()=>readContext().battleActive;
 if(blocked())return {ok:false,reason:'Close the current battle before managing Ascent.'};
 const save=readSave(),before=JSON.stringify(save),state=save.primeAscent||freshAscentSession();let result;
 if(action.type==='review')return prepareAscentStart(save,state,action.family,action.rank,randomSeed(),encounters);
 if(action.type==='review-exit')return prepareAscentExit(state);
 if(action.type==='start')result=applyAscentStart(save,state,action.token);
 else if(action.type==='exit')result=applyAscentExit(state,action.token);
 else if(action.type==='claim'){
  const review=await prepareAscentClaim(state,encounters);if(!review.ok)return review;
  result=applyAscentClaim(state,review.token);
 }else if(action.type==='step'){
  const checked=await readBoundAscentCheckpoint(state.active,encounters);if(!checked.ok)return checked;
  const review=await prepareAscentAdvance(state.active);if(!review.ok)return review;
  const advanced=applyAscentAdvance(state.active,review.token);if(!advanced.ok)return advanced;
  result={ok:true,state:{...state,active:advanced.checkpoint}};
 }else return {ok:false,reason:'Unknown Ascent action.'};
 if(!result.ok)return result;
 if(blocked()||JSON.stringify(readSave())!==before||!commit(before,result.state))return {ok:false,reason:'Your save changed. Review the current Ascent state again.'};
 return {ok:true,message:action.type==='claim'?'Ascent trophy and records saved.':action.type==='exit'?'Encounter closed. Previous trophies kept.':''};
}
