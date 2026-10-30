/** Private checkpoint groundwork; not a campaign migration or victory authority. */
import {ascentKey} from './primeAscentRecords.js';
export const ASCENT_ROUND_LIMIT=600;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const integer=(x,min=0,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=min&&x<=max;
const invalid=()=>{throw Error('Invalid or unsupported Ascent checkpoint.');};
function boundedJson(value,depth=0,seen=new Set()){
 if(depth>20)invalid();
 if(value===null||typeof value==='boolean')return;
 if(typeof value==='number'){if(!Number.isFinite(value))invalid();return;}
 if(typeof value==='string'){if(value.length>2048)invalid();return;}
 if(!object(value)&&!Array.isArray(value)||seen.has(value))invalid();
 seen.add(value);const entries=Object.entries(value);if(entries.length>128)invalid();
 for(const [key,item] of entries){if(['__proto__','constructor','prototype'].includes(key))invalid();boundedJson(item,depth+1,seen);}seen.delete(value);
}
export function readAscentCheckpoint(raw){
 try{
  boundedJson(raw);
  if(!object(raw)||Object.keys(raw).sort().join(',')!=='battle,encounter,family,id,rank,rng,version'||raw.version!==1||!ascentKey(raw.family,raw.rank)||typeof raw.id!=='string'||!/^ascent-[a-z0-9-]{1,100}$/.test(raw.id)||!integer(raw.rng,0,0xffffffff))invalid();
  const b=raw.battle,e=raw.encounter;
  if(!object(b)||!object(e)||typeof e.enemy!=='string'||typeof e.name!=='string'||!Number.isFinite(e.power)||e.power<=0||!integer(b.turn,0,ASCENT_ROUND_LIMIT)||!integer(b.enemyMax,1)||!integer(b.enemyHP,0,b.enemyMax)||!integer(b.enemyPower,1)||typeof b.ended!=='boolean'||typeof b.victory!=='boolean'||!Array.isArray(b.units)||b.units.length<1||b.units.length>3)invalid();
  const ids=new Set();
  for(const [i,u] of b.units.entries()){
   if(!object(u)||typeof u.id!=='string'||!u.id||ids.has(u.id)||u.position!==['frontline','centre','rear'][i]||!integer(u.max,1)||!integer(u.hp,0,u.max)||!integer(u.attack,1))invalid();ids.add(u.id);
  }
  if(b.heroHP!==b.units.reduce((n,u)=>n+u.hp,0)||b.heroMax!==b.units.reduce((n,u)=>n+u.max,0)||b.ended!==(b.enemyHP===0||b.heroHP===0)||b.victory!==(b.enemyHP===0))invalid();
  const json=JSON.stringify(raw);if(new TextEncoder().encode(json).length>65536)invalid();
  return {ok:true,checkpoint:JSON.parse(json)};
 }catch{return {ok:false,reason:'Invalid or unsupported Ascent checkpoint. Original data must be retained.'};}
}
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

