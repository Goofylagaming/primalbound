/**
 * W76 local preview helper. Published profiles are resolved by the authenticated server.
 * No API writes or public sharing. Callers must opt in explicitly.
 */
export const PROFILE_FIELDS=Object.freeze(['displayName','milestones','collection','builds']);
export const PRIVATE_PROFILE=Object.freeze({version:1,visibility:'private',fields:[]});
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const fail=()=>{throw new Error('Invalid profile privacy settings; nothing was published.');};
export function readProfilePrivacy(raw){
 if(raw===undefined)return {version:1,visibility:'private',fields:[]};
 if(!record(raw)||Object.keys(raw).sort().join('|')!=='fields|version|visibility'||raw.version!==1||!['private','unlisted','public'].includes(raw.visibility)||!Array.isArray(raw.fields)||raw.fields.length>PROFILE_FIELDS.length)fail();
 if(raw.fields.some(f=>typeof f!=='string'||!PROFILE_FIELDS.includes(f))||new Set(raw.fields).size!==raw.fields.length)fail();
 if(raw.visibility==='private'&&raw.fields.length)fail();
 return {version:1,visibility:raw.visibility,fields:[...raw.fields]};
}
export function planProfilePrivacy(current,change){
 let previous;try{previous=readProfilePrivacy(current);}catch(error){return {ok:false,reason:error.message};}
 if(!record(change)||Object.keys(change).some(k=>!['visibility','fields'].includes(k)))return {ok:false,reason:'Invalid privacy change.'};
 const next={version:1,visibility:own(change,'visibility')?change.visibility:previous.visibility,fields:own(change,'fields')?change.fields:previous.fields};
 if(next.visibility==='private')next.fields=[];
 try{return {ok:true,before:previous,after:readProfilePrivacy(next),requiresConfirmation:true};}catch(error){return {ok:false,reason:error.message};}
}
const safeText=(value,max)=>typeof value==='string'?value.normalize('NFC').replace(/[\u0000-\u001f\u007f]/g,'').trim().slice(0,max):'';
const bounded=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0;
/** Returns only explicitly allowed, whitelisted primitive fields. */
export function previewPublicProfile(save,privacy,{guest=false}={}){
 const p=readProfilePrivacy(privacy);
 if(guest||p.visibility==='private')return {visible:false,profile:null};
 const allow=new Set(p.fields),profile={schema:1};
 if(allow.has('displayName'))profile.displayName=safeText(save?.playerName,40)||'Primalbound Player';
 if(allow.has('milestones'))profile.milestones=bounded(save?.wins,100000000);
 if(allow.has('collection'))profile.collection=bounded(new Set((Array.isArray(save?.dinos)?save.dinos:[]).filter(d=>d?.owned===true&&typeof (d.speciesId||d.id)==='string').map(d=>d.speciesId||d.id)).size,192);
 if(allow.has('builds'))profile.builds=bounded(save?.equipmentBuilds?.builds?.filter?.(x=>x&&typeof x==='object'&&Number.isSafeInteger(x.slot)&&x.slot>=0&&x.slot<5).length,5);
 return {visible:true,profile};
}
/** Privacy changes never transmit, save, or modify game progress. */
export function confirmProfilePrivacy(current,review){
 const fresh=planProfilePrivacy(current,{visibility:review?.after?.visibility,fields:review?.after?.fields});
 if(!fresh.ok||JSON.stringify(fresh.before)!==JSON.stringify(review?.before)||JSON.stringify(fresh.after)!==JSON.stringify(review?.after))return {ok:false,reason:'Privacy review changed; please review again.'};
 return {ok:true,privacy:fresh.after};
}
