import {randomBytes} from 'node:crypto';
import {decodeSave} from '../web/src/saveEncoding.js';
import {species} from '../web/src/game.js';
import {JOURNEY_GOALS} from '../web/src/journey.js';

export const COMMUNITY_LIMITS=Object.freeze({members:24,invitations:10,showcase:3,achievements:3,inviteDays:7});
export const PROFILE_CODE=/^[a-f0-9]{24}$/;
export const REPORT_REASONS=Object.freeze(['harassment','impersonation','inappropriate-content','spam']);
export const newCommunityId=()=>randomBytes(12).toString('hex');
export function problem(status,message){throw Object.assign(new Error(message),{status});}
export function objectFields(value,allowed){
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!allowed.includes(k)))problem(400,'Unsupported community request fields.');
 return value;
}
export function text(value,max,{min=0,name=false}={}){
 if(typeof value!=='string')problem(400,'Enter plain text.');
 const clean=value.normalize('NFC').trim();
 if(clean.length<min||clean.length>max||/[\p{Cc}\p{Cf}]/u.test(clean)||name&&!/^[\p{L}\p{N}][\p{L}\p{N} ._'’-]*$/u.test(clean))problem(400,`Use ${min}–${max} characters of plain ${name?'name ':''}text without hidden or control characters.`);
 return clean;
}
export function code(value){if(typeof value!=='string'||!PROFILE_CODE.test(value))problem(400,'Invalid community identifier.');return value;}
export function revision(value){if(!Number.isSafeInteger(value)||value<0||value>=2147483646)problem(400,'A current record revision is required.');return value;}
export function selectedIds(value,max){
 if(!Array.isArray(value)||value.length>max||value.some(x=>typeof x!=='string')||new Set(value).size!==value.length)problem(400,`Select at most ${max} different records.`);
 return value;
}
export function profileInput(body){
 objectFields(body,['action','revision','name','bio','visibility','allowInvites','showcase','achievements']);
 if(!['private','public'].includes(body.visibility)||typeof body.allowInvites!=='boolean')problem(400,'Choose explicit privacy and invitation settings.');
 return {revision:revision(body.revision),name:text(body.name,32,{min:2,name:true}),bio:text(body.bio,240),visibility:body.visibility,
  allowInvites:body.allowInvites,showcase:selectedIds(body.showcase,3),achievements:selectedIds(body.achievements,3)};
}
/** Whitelisted catalogue labels only. Uploaded progression is player-reported, not ranked proof. */
export function profileChoices(raw){
 let save;try{save=raw?decodeSave(raw):null;}catch{return {showcase:[],achievements:[]};}
 const owned=new Set((Array.isArray(save?.dinos)?save.dinos:[]).filter(d=>d?.owned===true).map(d=>d.speciesId||d.id));
 const earned=new Set([...(Array.isArray(save?.journey?.earned)?save.journey.earned:[]),...(Array.isArray(save?.journey?.claimed)?save.journey.claimed:[])]);
 return {showcase:species.filter(s=>owned.has(s.id)).map(s=>({id:s.id,name:s.species})),achievements:JOURNEY_GOALS.filter(g=>earned.has(g.id)).map(g=>({id:g.id,name:g.name}))};
}
export function selectShowcase(input,choices){
 const pick=(ids,options)=>ids.map(id=>{const found=options.find(row=>row.id===id);if(!found)problem(409,'A selected record is not in your current cloud save. Refresh before sharing.');return found;});
 return {showcase:pick(input.showcase,choices.showcase),achievements:pick(input.achievements,choices.achievements)};
}
export function profileView(row,{privateView=false}={}){
 if(!row)return null;
 const result={code:row.code,name:row.display_name,bio:row.bio,showcase:JSON.parse(row.showcase),achievements:JSON.parse(row.achievements),
  updatedAt:Number(row.updated_at),progressLabel:'Player-reported cloud-save showcase; not a verified ranking.'};
 if(privateView)Object.assign(result,{revision:row.revision,visibility:row.visibility===1?'public':'private',allowInvites:row.allow_invites===1,blocked:row.blocked===1});
 return result;
}
export function moderatorIds(value=''){
 if(!value)return new Set();
 const ids=value.split(',').map(x=>x.trim());
 if(ids.length>20||ids.some(id=>! /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)))throw Error('Community moderator IDs must be explicit account UUIDs.');
 return new Set(ids);
}
