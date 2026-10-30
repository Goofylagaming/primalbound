import {readAscentCheckpoint,ASCENT_ROUND_LIMIT} from './primeAscentCheckpointState.js';
export {readAscentCheckpoint,ASCENT_ROUND_LIMIT} from './primeAscentCheckpointState.js';
const integer=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
export function ascentRandom(state){
 if(!integer(state,0,0xffffffff))throw Error('Invalid Ascent random state.');
 return {next(){state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;},state:()=>state};
}
/** Advance a detached checkpoint once. Persistence and trophy claims are separate. */
export async function advanceAscentCheckpoint(raw){
 const parsed=readAscentCheckpoint(raw);if(!parsed.ok)return parsed;
 const checkpoint=parsed.checkpoint;
 if(checkpoint.battle.ended)return {...parsed,status:checkpoint.battle.victory?'victory':'defeat'};
 if(checkpoint.battle.turn>=ASCENT_ROUND_LIMIT)return {...parsed,status:'timeout'};
 try{
  const {advanceBattle}=await import('./combatV2.js');
  const random=ascentRandom(checkpoint.rng);
  checkpoint.battle=advanceBattle(checkpoint.battle,checkpoint.encounter,()=>random.next());
  checkpoint.rng=random.state();
  const checked=readAscentCheckpoint(checkpoint);if(!checked.ok)return checked;
  return {...checked,status:checkpoint.battle.ended?(checkpoint.battle.victory?'victory':'defeat'):checkpoint.battle.turn===ASCENT_ROUND_LIMIT?'timeout':'active'};
 }catch{return {ok:false,reason:'This Ascent checkpoint could not advance. Original data must be retained.'};}
}

const pendingAdvances=new WeakMap();
/** Tokens are ephemeral capabilities; a reload requires a new reviewed advance. */
export async function prepareAscentAdvance(raw){
 const before=readAscentCheckpoint(raw);if(!before.ok)return before;
 const result=await advanceAscentCheckpoint(before.checkpoint);if(!result.ok)return result;
 const token=Object.freeze({});
 pendingAdvances.set(token,{before:JSON.stringify(before.checkpoint),result});
 return {ok:true,token,status:result.status};
}
/** Call inside the save owner's synchronous compare-and-set transaction. */
export function applyAscentAdvance(current,token){
 const pending=pendingAdvances.get(token);
 if(!pending)return {ok:false,reason:'This Ascent turn review is missing or already used.'};
 pendingAdvances.delete(token);
 const parsed=readAscentCheckpoint(current);
 if(!parsed.ok)return parsed;
 if(JSON.stringify(parsed.checkpoint)!==pending.before)return {ok:false,reason:'The Ascent encounter changed. Review its current turn again.'};
 return {...pending.result,checkpoint:structuredClone(pending.result.checkpoint)};
}

/** Bind a structurally readable checkpoint to catalog v1; never trust its stored label. */
export async function readBoundAscentCheckpoint(raw,encounters){
 const parsed=readAscentCheckpoint(raw);if(!parsed.ok)return parsed;
 const {primeAscentEncounter}=await import('./primeAscentCatalog.js');
 const checkpoint=parsed.checkpoint,expected=primeAscentEncounter(checkpoint.family,checkpoint.rank,encounters);
 const ordered=value=>value===null||typeof value!=='object'?value:Array.isArray(value)?value.map(ordered):Object.fromEntries(Object.keys(value).sort().map(k=>[k,ordered(value[k])]));
 const canonical=value=>JSON.stringify(ordered(value));
 const clean=value=>JSON.parse(JSON.stringify(value));
 if(!expected||canonical(checkpoint.encounter)!==canonical(clean(expected))||checkpoint.battle.primeAscentId!==expected.primeAscent.id||checkpoint.battle.primeFrontierId!==null||checkpoint.battle.primeTrialId!==null||canonical(checkpoint.battle.mechanic)!==canonical(expected.primeAscent.mechanic))return {ok:false,reason:'This checkpoint does not match its Ascent encounter version. Original data must be retained.'};
 return parsed;
}

