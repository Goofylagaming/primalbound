import {DEED_KINDS,DEED_CAP,ACCOLADES} from '../../src/companionChronicle.js';
// Capacity experiment only. No production save path imports this codec.
const width=4,maximum=36**width;
if(DEED_CAP>=maximum)throw Error('Prototype encoding cannot hold the deed cap.');
export function packChronicle(save){
 const result=structuredClone(save),state=result.companionChronicle;
 if(state.capacityCodec!==undefined)throw Error('Already encoded or unsupported chronicle.');
 state.capacityCodec=1;
 for(const record of Object.values(state.records)){
  const vector=DEED_KINDS.map(kind=>{const n=record[kind]??0;if(!Number.isSafeInteger(n)||n<0||n>DEED_CAP)throw Error('Invalid deed count.');return n.toString(36).padStart(width,'0');}).join('');
  const since=Object.hasOwn(record,'since')?record.since:null,title=Object.hasOwn(record,'title')?ACCOLADES.findIndex(a=>a.id===record.title):null;
  if(since!==null&&(!Number.isSafeInteger(since)||since<0||since>253402300799999)||title===-1)throw Error('Invalid personal metadata.');
  record.deedTotals=vector+':'+(since===null?'-':since.toString(36))+':'+(title===null?'-':title.toString(36));delete record.since;delete record.title;
  for(const kind of DEED_KINDS)delete record[kind];
 }
 return result;
}
export function unpackChronicle(save){
 const result=structuredClone(save),state=result.companionChronicle;
 if(state.capacityCodec!==1)throw Error('Unsupported prototype codec.');
 delete state.capacityCodec;
 for(const record of Object.values(state.records)){
  if(typeof record.deedTotals!=='string')throw Error('Invalid deed vector.');const parts=record.deedTotals.split(':'),[vector,since,title]=parts;
  if(parts.length!==3||!new RegExp('^[0-9a-z]{'+DEED_KINDS.length*width+'}$').test(vector)||Object.hasOwn(record,'since')||Object.hasOwn(record,'title'))throw Error('Invalid deed vector.');
  function number(token,max){const n=parseInt(token,36);if(!/^[0-9a-z]+$/.test(token)||!Number.isSafeInteger(n)||n<0||n>max||n.toString(36)!==token)throw Error('Invalid personal metadata.');return n;}
  if(since!=='-')record.since=number(since,253402300799999);if(title!=='-')record.title=ACCOLADES[number(title,ACCOLADES.length-1)].id;
  const values=DEED_KINDS.map((kind,i)=>{if(Object.hasOwn(record,kind))throw Error('Ambiguous counters.');const n=parseInt(vector.slice(i*width,(i+1)*width),36);if(n>DEED_CAP)throw Error('Invalid deed count.');return n;});
  delete record.deedTotals;DEED_KINDS.forEach((kind,i)=>{if(values[i])record[kind]=values[i];});
 }
 return result;
}
const pieces=['skull','vertebra','limb','rare-specimen'];
export function packArchive(save){
 const result=structuredClone(save),archive=result.researchArchive;
 if(archive.capacityCodec!==undefined)throw Error('Unsupported archive codec.');
 archive.capacityCodec=1;
 for(const [id,record] of Object.entries(archive.fossils)){
  if(!record||Array.isArray(record)||Object.keys(record).some(key=>!pieces.includes(key)))throw Error('Unsupported fossil record.');
  archive.fossils[id]=pieces.map(piece=>{if(!Object.hasOwn(record,piece))return null;const n=record[piece];if(!Number.isSafeInteger(n)||n<0)throw Error('Invalid fragment count.');return n;});
 }
 return result;
}
export function unpackArchive(save){
 const result=structuredClone(save),archive=result.researchArchive;
 if(archive.capacityCodec!==1)throw Error('Unsupported archive codec.');delete archive.capacityCodec;
 for(const [id,row] of Object.entries(archive.fossils)){
  if(!Array.isArray(row)||row.length!==4||row.some(n=>n!==null&&(!Number.isSafeInteger(n)||n<0)))throw Error('Invalid fossil vector.');
  archive.fossils[id]=Object.fromEntries(pieces.flatMap((piece,i)=>row[i]===null?[]:[[piece,row[i]]]));
 }
 return result;
}
