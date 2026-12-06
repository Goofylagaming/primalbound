import {createHash,randomBytes} from 'node:crypto';
import {decodeSave} from '../web/src/saveEncoding.js';
import {species} from '../web/src/game.js';
import {RELIC_HUNTS} from '../web/src/explorationCatalog.js';
export const DAY=86400000, WEEK=7*DAY;
export const COMMUNITY_LIMITS=Object.freeze({members:24,feed:30,postsPerDay:5,runHours:24,attemptMinutes:20,contributions:4,perMember:2,turnMs:1000,bodyBytes:12000});
export const OBJECTIVES=Object.freeze([
 {id:0,name:'First expedition',target:1,metric:'expeditions',score:30},
 {id:1,name:'Six field assignments',target:6,metric:'assignments',score:30},
 {id:2,name:'Three explorers',target:3,metric:'explorers',score:30}
]);
export const MISSIONS=Object.freeze([
 {id:'forest-relay',name:'Ironroot Relay',enemies:['Canopy Ambusher','Rootguard','Forest Alpha']},
 {id:'delta-rescue',name:'Delta Rescue',enemies:['Marsh Hunter','Flood Sentinel','Delta Tyrant']},
 {id:'rift-survey',name:'Rift Survey',enemies:['Rift Stalker','Echo Sentinel','Ancient Watcher']}
]);
export const ORDERS=Object.freeze(['assault','guard','scout']);
export function problem(status,message){throw Object.assign(Error(message),{status});}
export const id=()=>randomBytes(18).toString('base64url');
export const digest=x=>createHash('sha256').update(typeof x==='string'?x:canonical(x)).digest('hex');
export const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v);
export const weekAt=now=>Math.floor((now-4*DAY)/WEEK); // Monday 00:00 UTC, stable across local clocks.
export const weekStart=week=>week*WEEK+4*DAY;
export function shape(value,required,optional=[]){
 if(!value||typeof value!=='object'||Array.isArray(value)||required.some(k=>!Object.hasOwn(value,k))||Object.keys(value).some(k=>![...required,...optional].includes(k)))problem(400,'Unexpected or missing action fields.');
}
export function integer(value,min,max,label='Number'){
 if(!Number.isSafeInteger(value)||value<min||value>max)problem(400,label+' is outside the supported range.');return value;
}
export function text(value,min,max,label='Text'){
 if(typeof value!=='string')problem(400,label+' must be plain text.');
 const clean=value.normalize('NFC').trim();
 if(clean.length<min||clean.length>max||/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(clean))problem(400,label+' is invalid; use plain text within the displayed limit.');
 return clean;
}
export function opaque(value){if(typeof value!=='string'||!/^[A-Za-z0-9_-]{24}$/.test(value))problem(404,'Record not found.');return value;}
export function revision(value,current){integer(value,0,100000000,'Revision');if(value!==(current||0))problem(409,'This record changed. Refresh and review it again.');}
const safe=(v,max=80)=>typeof v==='string'?v.normalize('NFC').replace(/[<>\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/gu,'').slice(0,max):'';
const count=(n,max=1000000)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
function plainSave(raw){try{return decodeSave(raw)||{};}catch{return {};}}
/** Display snapshots are deliberately NOT accepted as competitive evidence. */
export function showcaseOptions(raw,honours=[]){
 const save=plainSave(raw),out=[];
 for(const d of (save.dinos||[]).filter(d=>d?.owned===true).slice(0,192)){
  const def=species.find(s=>s.id===(d.speciesId||d.id));if(!def)continue;
  out.push({kind:'companion',key:d.id,title:safe(d.name)||def.name,detail:def.species+' · Growth level '+count(d.level,10000),verified:false});
 }
 for(const b of (save.equipmentBuilds?.builds||[]).slice(0,5))out.push({kind:'build',key:String(b.slot),title:safe(b.name)||'Saved build',detail:(b.crew||[]).map(i=>{const d=save.dinos?.find(d=>d.id===i);return species.find(s=>s.id===(d?.speciesId||i))?.species||'Companion';}).join(' / ').slice(0,180),verified:false});
 for(let i=0;i<RELIC_HUNTS.length;i++)if((save.operations?.exploration?.relics||0)&(1<<i))out.push({kind:'discovery',key:String(i),title:RELIC_HUNTS[i].name,detail:'Relic collection record',verified:false});
 for(const h of honours.slice(-50))out.push({kind:'achievement',key:h.key,title:h.title,detail:'Earned in server-resolved co-op expeditions',verified:true});
 return out;
}
export function profileSnapshot(raw,fields){
 const save=plainSave(raw),result={};
 if(fields.includes('milestones'))result.victories=count(save.wins,100000000);
 if(fields.includes('collection'))result.species=new Set((save.dinos||[]).filter(d=>d?.owned===true).map(d=>d.speciesId||d.id)).size;
 if(fields.includes('builds'))result.builds=(save.equipmentBuilds?.builds||[]).slice(0,5).map(b=>({name:safe(b.name,24),companions:count(b.crew?.length,3)}));
 return result;
}
export function newAttempt(run,user,formation,now){
 if(!['balanced','guardian','scout'].includes(formation))problem(400,'Choose a supported expedition formation.');
 return {id:id(),runId:run.id,packId:run.packId,user,formation,revision:1,status:'active',stage:0,turn:0,hp:formation==='guardian'?140:120,enemyHp:60,startedAt:now,nextAt:now+1000,expiresAt:now+20*60000,seed:id(),log:[]};
}
export function threat(attempt){
 const n=parseInt(digest(attempt.seed+':'+attempt.turn).slice(0,8),16)%3;
 return ['charge','ambush','exposed'][n];
}
export const counter=stance=>({charge:'guard',ambush:'scout',exposed:'assault'})[stance];
export function resolveTurn(attempt,order,now){
 if(attempt.status!=='active')problem(409,'This assignment has already ended.');
 if(now>=attempt.expiresAt)problem(409,'This assignment expired. Start another eligible assignment.');
 if(now<attempt.nextAt)problem(429,'Wait for the next server turn.');
 if(!ORDERS.includes(order))problem(400,'Choose assault, guard or scout.');
 const next=structuredClone(attempt),match=counter(threat(attempt))===order;
 const dealt=match?32+(attempt.formation==='scout'&&order==='scout'?4:0):12;
 const incoming=match?4:18;
 next.enemyHp=Math.max(0,next.enemyHp-dealt);next.hp=Math.max(0,next.hp-incoming);next.turn++;next.revision++;next.nextAt=now+1000;
 next.log=[...next.log,`${order}: ${dealt} damage dealt, ${incoming} taken.`].slice(-6);
 if(next.hp===0||next.turn>=24)next.status='lost';
 else if(next.enemyHp===0){next.stage++;if(next.stage===3)next.status='won';else next.enemyHp=60+10*next.stage;}
 return next;
}
export function attemptView(a,run){
 if(!a)return null;const m=MISSIONS.find(m=>m.id===run.mission);
 return {id:a.id,revision:a.revision,status:a.status,stage:a.stage,turn:a.turn,hp:a.hp,enemyHp:a.enemyHp,formation:a.formation,nextAt:a.nextAt,expiresAt:a.expiresAt,enemy:m.enemies[Math.min(a.stage,2)],stance:a.status==='active'?threat(a):null,log:a.log};
}
