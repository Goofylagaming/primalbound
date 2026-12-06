import {serializeSave} from "./saveEncoding.js";
import {inspectSaveImport} from "./saveTransfer.js";

const ACCOUNT_COPY_PREFIX="primalbound-cloud-local-";
const RECOVERY_MARKER="-before-recovery";
const SAFE_ACCOUNT_ID=/^[A-Za-z0-9_-]{1,128}$/;

export function createCloudRestoreCopy(storage,accountId,save,savedAt=Date.now()){
 if(!storage||typeof accountId!=="string"||!SAFE_ACCOUNT_ID.test(accountId)||!Number.isSafeInteger(savedAt)||savedAt<1)return false;
 let raw,summary;
 try{
  raw=serializeSave(save);
  if(typeof raw!=="string")return false;
  summary=inspectSaveImport(JSON.parse(raw)).summary;
 }catch{return false;}
 const base=ACCOUNT_COPY_PREFIX+accountId+RECOVERY_MARKER+"-"+String(Math.trunc(savedAt));
 let key=base;
 try{
  let copy=2;
  while(storage.getItem(key)!==null)key=base+"-"+copy++;
 }catch{return false;}
 const savedAtKey=key+"-saved-at",savedAtRaw=String(Math.trunc(savedAt));
 try{
  storage.setItem(key,raw);
  if(storage.getItem(key)!==raw)throw new Error("Save write was not confirmed.");
  storage.setItem(savedAtKey,savedAtRaw);
  if(storage.getItem(savedAtKey)!==savedAtRaw)throw new Error("Timestamp write was not confirmed.");
  return {key,savedAtKey,raw,savedAtRaw,savedAt:Number(savedAtRaw),summary,valid:true};
 }catch{
  try{if(storage.getItem(key)===raw)storage.removeItem(key);}catch{}
  try{if(storage.getItem(savedAtKey)===savedAtRaw)storage.removeItem(savedAtKey);}catch{}
  return false;
 }
}

export function listCloudRestoreCopies(storage){
 if(!storage)return [];
 try{
  const copies=[];
  for(let index=0;index<storage.length;index++){
   const key=storage.key(index);
   if(!isCloudRestoreCopyKey(key))continue;
   const raw=storage.getItem(key);
   if(raw===null)continue;
   const savedAtKey=key+"-saved-at",savedAtRaw=storage.getItem(savedAtKey);
   const parsed=Number(savedAtRaw),encoded=key.match(/-before-recovery-(\d+)(?:-\d+)?$/)?.[1];
   const savedAt=Number.isFinite(parsed)&&parsed>0?parsed:Number(encoded)||null;
   try{
    const {restored,summary,warning}=inspectSaveImport(JSON.parse(raw));
    copies.push({key,savedAtKey,raw,savedAtRaw,savedAt,valid:true,restored,summary,warning});
   }catch(error){
    copies.push({key,savedAtKey,raw,savedAtRaw,savedAt,valid:false,error:error instanceof SyntaxError?"The recovery copy is not valid JSON.":error.message||"The recovery copy is not a recognizable Primalbound save."});
   }
  }
  return copies.sort((left,right)=>(right.savedAt||0)-(left.savedAt||0)||left.key.localeCompare(right.key));
 }catch{return [];}
}

export function removeCloudRestoreCopy(storage,copy){
 if(!storage||!copy||!isCloudRestoreCopyKey(copy.key)||typeof copy.raw!=="string")return {ok:false,reason:"invalid"};
 const savedAtKey=copy.savedAtKey||copy.key+"-saved-at";
 let current,currentSavedAt;
 try{current=storage.getItem(copy.key);currentSavedAt=storage.getItem(savedAtKey);}catch{return {ok:false,reason:"unverified"};}
 if(current!==copy.raw||currentSavedAt!==(copy.savedAtRaw??null))return {ok:false,reason:"changed"};
 let removedRaw=false;
 try{
  storage.removeItem(copy.key);
  if(storage.getItem(copy.key)!==null)throw new Error("Recovery data remains.");
  removedRaw=true;
  if(currentSavedAt!==null){
   storage.removeItem(savedAtKey);
   if(storage.getItem(savedAtKey)!==null)throw new Error("Recovery timestamp remains.");
  }
  return {ok:true};
 }catch{
  try{if(removedRaw)storage.setItem(copy.key,current);}catch{}
  try{if(currentSavedAt!==null&&storage.getItem(savedAtKey)===null)storage.setItem(savedAtKey,currentSavedAt);}catch{}
  return {ok:false,reason:"unverified"};
 }
}

export async function backupCloudCampaignBeforeRevisionRestore(storage,accountId,save,restoreCloud,onSaved=()=>{}){
 if(typeof restoreCloud!=="function")throw new Error("Cloud recovery is unavailable.");
 const copy=createCloudRestoreCopy(storage,accountId,save);
 if(!copy)throw new Error("This browser could not confirm a recovery copy of your current campaign in Legacy & Saves. The cloud restore was not started.");
 try{if(typeof window!=="undefined")window.dispatchEvent(new Event("primalbound:cloud-recovery-copy-saved"));}catch{}
 onSaved(copy);
 const result=await restoreCloud();
 return {copy,result};
}

function isCloudRestoreCopyKey(key){
 if(typeof key!=="string"||!key.startsWith(ACCOUNT_COPY_PREFIX)||key.endsWith("-saved-at"))return false;
 const marker=key.lastIndexOf(RECOVERY_MARKER);
 if(marker<ACCOUNT_COPY_PREFIX.length)return false;
 const accountId=key.slice(ACCOUNT_COPY_PREFIX.length,marker),suffix=key.slice(marker+RECOVERY_MARKER.length);
 return SAFE_ACCOUNT_ID.test(accountId)&&(/^(?:-\d+(?:-\d+)*)?$/.test(suffix));
}
