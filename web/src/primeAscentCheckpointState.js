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
  if(b.vulnerableRounds!==undefined&&!integer(b.vulnerableRounds,0,2))invalid();
  if(b.enemyStatuses!==undefined&&(!object(b.enemyStatuses)||Object.entries(b.enemyStatuses).some(([kind,status])=>!['Bleed','Poison'].includes(kind)||!object(status)||!integer(status.rounds,1,3)||!integer(status.damage,0,100))))invalid();
  for(const [i,u] of b.units.entries()){
   if(!object(u)||typeof u.id!=='string'||!u.id||ids.has(u.id)||u.position!==['frontline','centre','rear'][i]||!integer(u.max,1)||!integer(u.hp,0,u.max)||!integer(u.attack,1))invalid();ids.add(u.id);
  }
  if(b.heroHP!==b.units.reduce((n,u)=>n+u.hp,0)||b.heroMax!==b.units.reduce((n,u)=>n+u.max,0)||b.ended!==(b.enemyHP===0||b.heroHP===0)||b.victory!==(b.enemyHP===0))invalid();
  const json=JSON.stringify(raw);if(new TextEncoder().encode(json).length>65536)invalid();
  return {ok:true,checkpoint:JSON.parse(json)};
 }catch{return {ok:false,reason:'Invalid or unsupported Ascent checkpoint. Original data must be retained.'};}
}
