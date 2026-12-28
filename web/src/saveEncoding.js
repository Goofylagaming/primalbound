import {packSnapshot,unpackSnapshot} from './ascentSnapshotEncoding.js';
import {packGear,unpackGear} from './gearSaveEncoding.js';
import {SAVE_FORMAT_VERSION} from './saveVersion.js';
import {BOND_MEMBER_LIMIT as ROSTER} from './packBondState.js';
// Persistence v1: fixed positions must never follow a reordered UI/catalog enum.
const deeds=['campaign','guardians','sweeps','missions','routes','dungeons','ancients','trials','frontier','titans'];
const titles=['trail-companion','trailblazer','guardian-veteran','seasoned-scout','pathfinder','field-researcher','delver','ancient-witness','prime-challenger','frontier-pioneer','titan-slayer'];
const behaviours=['instinctive','bold','watchful','nurturing','sentinel','finisher','triage','herbalist','excavator','quartermaster'];
const pieces=['skull','vertebra','limb','rare-specimen'];
const object=x=>x&&typeof x==='object'&&!Array.isArray(x),own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
const clone=x=>JSON.parse(JSON.stringify(x));
const invalid=()=>{throw Object.assign(new Error('This save uses invalid or unsupported compact data. Its original copy was kept.'),{code:'INVALID_SAVE_ENCODING'});};
function integer(token,max){const n=parseInt(token,36);if(!/^[0-9a-z]+$/.test(token)||!Number.isSafeInteger(n)||n<0||n>max||n.toString(36)!==token)invalid();return n;}
function recordRow(r){
 if(!object(r)||Object.keys(r).some(k=>!deeds.includes(k)&&!['since','title','builds'].includes(k)))return null;
 if(deeds.some(k=>own(r,k)&&(!Number.isSafeInteger(r[k])||r[k]<1||r[k]>1000000)))return null;
 if(own(r,'since')&&(!Number.isSafeInteger(r.since)||r.since<0||r.since>253402300799999)||own(r,'title')&&!titles.includes(r.title))return null;
 const vector=deeds.map(k=>(r[k]||0).toString(36).padStart(4,'0')).join('');
 return [vector+':'+(own(r,'since')?r.since.toString(36):'-')+':'+(own(r,'title')?titles.indexOf(r.title).toString(36):'-'),...(own(r,'builds')?[r.builds]:[])];
}
function expandRecord(row){
 if(row.length<1||row.length>2||typeof row[0]!=='string')invalid();
 const [vector,since,title,...extra]=row[0].split(':');if(extra.length||!/^([0-9a-z]{40})$/.test(vector)||since===undefined||title===undefined)invalid();
 const record={};deeds.forEach((kind,i)=>{const n=parseInt(vector.slice(i*4,i*4+4),36);if(n>1000000)invalid();if(n)record[kind]=n;});
 if(since!=='-')record.since=integer(since,253402300799999);if(title!=='-')record.title=titles[integer(title,titles.length-1)];if(row.length===2)record.builds=row[1];return record;
}
// Format 38 creature rows leave out what is empty. Text talents mark a short row, and field order is kept.
const branches=['ferocity','fortitude','instinct'];
function shortDino(d){
 const {primeGrowth,mutations,...row}=d,ranks=branches.map(k=>d.talents?.[k]).join('');if(!/^\d{3}$/.test(ranks))return d;
 row.talents=ranks==='000'?'':ranks;if(primeGrowth!==0)row.primeGrowth=primeGrowth;if(mutations?.length!==0)row.mutations=mutations;
 return JSON.stringify(fullDino(row))===JSON.stringify(d)?row:d;
}
function fullDino({primeGrowth=0,mutations=[],talents,...row}){
 if(!/^(\d{3})?$/.test(talents))invalid();const d={};
 for(const k in row){d[k]=row[k];if(k==='level')d.primeGrowth=primeGrowth;if(k==='prime'){d.mutations=mutations;d.talents=Object.fromEntries(branches.map((b,i)=>[b,+(talents[i]||0)]));}}
 return d;
}
/** Runtime state stays plain. Only schema 23+ persistence uses this envelope. */
export function encodeSave(save){
 if(!object(save)||!Number.isSafeInteger(save.version)||save.version<23||save.version>SAVE_FORMAT_VERSION)return save;
 if(own(save,'saveEncoding')){decodeSave(save);return clone(save);}
 const result=clone(save),ids=new Set((result.dinos||[]).map(d=>d?.id));let changed=false;
 if(result.inventory?.items?.some?.(Array.isArray)||result.dinos?.some?.(d=>typeof d?.talents==='string'))return save;
 // Legacy malformed arrays stay unencoded: never reinterpret them as new finds.
 if(Object.values(result.companionChronicle?.records||{}).some(Array.isArray)||Object.values(result.researchArchive?.fossils||{}).some(Array.isArray))return save;
 for(const [id,record] of Object.entries(result.companionChronicle?.records||{})){
  if(!ids.has(id))continue;const row=recordRow(record);if(row&&JSON.stringify(row).length<JSON.stringify(record).length){result.companionChronicle.records[id]=row;changed=true;}
 }
 for(const [id,record] of Object.entries(result.researchArchive?.fossils||{})){
  if(!ids.has(id)||!object(record)||Object.keys(record).some(k=>!pieces.includes(k))||Object.values(record).some(n=>!Number.isSafeInteger(n)||n<0))continue;
  const row=pieces.map(k=>own(record,k)?record[k]:null);if(JSON.stringify(row).length<JSON.stringify(record).length){result.researchArchive.fossils[id]=row;changed=true;}
 }
 let coded=0;
 if(save.version>=26&&Array.isArray(result.dinos)&&result.dinos.length<=ROSTER&&result.dinos.every(d=>object(d)&&typeof d.behaviour!=='number')){
  for(const d of result.dinos){const i=behaviours.indexOf(d.behaviour);if(i>=0&&(i<(save.version>=28?10:save.version>=27?7:4))){d.behaviour=i;coded++;}}
 }
 if(save.version>=38&&result.dinos?.length<=ROSTER)result.dinos=result.dinos.map(d=>{const row=object(d)?shortDino(d):d;changed||=row!==d;return row;});
 let ascent=false;if(save.version>=30&&object(result.primeAscent?.active)&&object(result.primeAscent?.origin)){const delta=packSnapshot(result.primeAscent.active,result.primeAscent.origin);if(JSON.stringify(delta).length<JSON.stringify(result.primeAscent.active).length){result.primeAscent.active=delta;ascent=true;}}
 let gear=false;
 // A behaviour that is already numeric is not one of our codes. Encoding 4 decodes every
 // numeric behaviour, so leave that rare save on the older envelope and keep its gear plain.
 const preexistingNumeric=Array.isArray(save.dinos)&&save.dinos.some(d=>object(d)&&typeof d.behaviour==='number');
 if(save.version>=36&&!preexistingNumeric){const packed=packGear(result);if(packed){const before=JSON.stringify(result.inventory).length+JSON.stringify(result.equipmentBuilds??null).length,after=JSON.stringify(packed.inventory).length+JSON.stringify(packed.equipmentBuilds??null).length;if(after<before){result.inventory=packed.inventory;if(packed.equipmentBuilds!==undefined||own(result,'equipmentBuilds'))result.equipmentBuilds=packed.equipmentBuilds;gear=true;}}}
 if(!changed&&!coded&&!ascent&&!gear)return save;result.saveEncoding=gear?4:ascent?3:coded?2:1;
 if(ascent&&object(result.primeAscent.records?.clears)&&Object.values(result.primeAscent.records.clears).every(r=>object(r)&&Object.keys(r).length===3&&['count','bestRounds','bestSurvivors'].every(k=>own(r,k))))result.primeAscent.records.clears=Object.entries(result.primeAscent.records.clears).map(([k,r])=>[k,r.count,r.bestRounds,r.bestSurvivors]);
 if(ascent&&!gear&&Array.isArray(result.inventory?.items))result.inventory.items=result.inventory.items.map(r=>object(r)&&['uid','baseId','level','obtainedAt'].every(k=>own(r,k))&&Object.keys(r).every(k=>['uid','baseId','level','obtainedAt','locked'].includes(k))?[r.uid,r.baseId,r.level,r.obtainedAt,...(own(r,'locked')?[r.locked]:[])]:r);
 // For small records the envelope itself can cost more than the saved fields.
 return JSON.stringify(result).length<JSON.stringify(save).length?result:save;
}
export function decodeSave(save){
 if(!object(save)||!own(save,'saveEncoding'))return save;
 if(![1,2,3,4].includes(save.saveEncoding)||save.saveEncoding===4&&save.version<36||save.saveEncoding===3&&save.version<30||save.saveEncoding===2&&save.version<26||!Number.isSafeInteger(save.version)||save.version<23||save.version>SAVE_FORMAT_VERSION||!Array.isArray(save.dinos)||save.dinos.length>ROSTER)invalid();
 const result=clone(save),ids=new Set(result.dinos.map(d=>d?.id));let records=0,fossils=0;
 for(const [id,row] of Object.entries(result.companionChronicle?.records||{}))if(Array.isArray(row)){if(!ids.has(id)||++records>result.dinos.length)invalid();result.companionChronicle.records[id]=expandRecord(row);}
 for(const [id,row] of Object.entries(result.researchArchive?.fossils||{}))if(Array.isArray(row)){
  if(!ids.has(id)||++fossils>result.dinos.length||row.length!==4||row.some(n=>n!==null&&(!Number.isSafeInteger(n)||n<0)))invalid();
  result.researchArchive.fossils[id]=Object.fromEntries(pieces.flatMap((piece,i)=>row[i]===null?[]:[[piece,row[i]]]));
 }
 if(save.saveEncoding>=2){let coded=0;for(const d of result.dinos){if(!object(d))invalid();if(typeof d.behaviour==='number'){if(!Number.isInteger(d.behaviour)||d.behaviour<0||d.behaviour>=(save.version>=28?behaviours.length:save.version>=27?7:4))invalid();d.behaviour=behaviours[d.behaviour];coded++;}}if(!coded&&save.saveEncoding===2)invalid();}
 if(save.version>=38)result.dinos=result.dinos.map(d=>typeof d?.talents==='string'?fullDino(d):d);
 if(save.saveEncoding===3||save.saveEncoding===4&&Array.isArray(result.primeAscent?.active)){if(save.saveEncoding===3&&Array.isArray(result.inventory?.items))result.inventory.items=result.inventory.items.map(r=>{if(!Array.isArray(r))return r;if(r.length!==4&&r.length!==5)invalid();return {uid:r[0],baseId:r[1],level:r[2],obtainedAt:r[3],...(r.length===5?{locked:r[4]}:{})};});if(!object(result.primeAscent?.origin)||!Array.isArray(result.primeAscent?.active))invalid();if(Array.isArray(result.primeAscent.records?.clears)){const clears={};for(const r of result.primeAscent.records.clears){if(!Array.isArray(r)||r.length!==4||typeof r[0]!=='string'||['__proto__','constructor','prototype'].includes(r[0])||own(clears,r[0]))invalid();clears[r[0]]={count:r[1],bestRounds:r[2],bestSurvivors:r[3]};}result.primeAscent.records.clears=clears;}result.primeAscent.active=unpackSnapshot(result.primeAscent.active,result.primeAscent.origin);if(JSON.stringify(result.primeAscent.active).length>65536)invalid();}
 if(save.saveEncoding===4)unpackGear(result);
 delete result.saveEncoding;return result;
}
export const serializeSave=save=>JSON.stringify(encodeSave(save));
