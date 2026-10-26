import {inspectSaveImport} from "./saveTransfer.js";

const LAST_ACCOUNT_KEY="primalbound-cloud-last-account";
const ACCOUNT_BACKUP=id=>"primalbound-cloud-local-"+id;
const ACCOUNT_BACKUP_SAVED_AT=id=>ACCOUNT_BACKUP(id)+"-saved-at";
const SAFE_ACCOUNT_ID=/^[A-Za-z0-9_-]{1,128}$/;

export function rememberCloudAccount(storage,id){
 if(!storage||typeof id!=="string"||!SAFE_ACCOUNT_ID.test(id))return false;
 try{storage.setItem(LAST_ACCOUNT_KEY,id);return true}catch{return false;}
}

export function saveLocalAccountCopy(storage,id,save,savedAt=Date.now()){
 if(!storage||typeof id!=="string"||!SAFE_ACCOUNT_ID.test(id)||!Number.isFinite(savedAt))return false;
 const backupKey=ACCOUNT_BACKUP(id),savedAtKey=ACCOUNT_BACKUP_SAVED_AT(id);
 let serialized,previousBackup,previousSavedAt,timestamp;
 try{
  serialized=JSON.stringify(save);
  if(typeof serialized!=="string")return false;
  timestamp=String(Math.trunc(savedAt));
  previousBackup=storage.getItem(backupKey);
  previousSavedAt=storage.getItem(savedAtKey);
 }catch{return false;}
 const rollback=()=>{
  try{if(previousBackup===null)storage.removeItem(backupKey);else storage.setItem(backupKey,previousBackup);}catch{}
  try{if(previousSavedAt===null)storage.removeItem(savedAtKey);else storage.setItem(savedAtKey,previousSavedAt);}catch{}
 };
 try{
  storage.setItem(backupKey,serialized);
  if(storage.getItem(backupKey)!==serialized){rollback();return false;}
  storage.setItem(savedAtKey,timestamp);
  if(storage.getItem(savedAtKey)!==timestamp){rollback();return false;}
  return true;
 }catch{rollback();return false;}
}

export function readOfflineAccountCopy(storage){
 if(!storage)return null;
 try{
  const id=storage.getItem(LAST_ACCOUNT_KEY);
  if(typeof id!=="string"||!SAFE_ACCOUNT_ID.test(id))return null;
  const key=ACCOUNT_BACKUP(id),raw=storage.getItem(key);
  if(!raw)return null;
  const {restored,summary,warning}=inspectSaveImport(JSON.parse(raw));
  const savedAtRaw=storage.getItem(ACCOUNT_BACKUP_SAVED_AT(id)),parsedSavedAt=Number(savedAtRaw);
  return {key,raw,restored,summary,warning,savedAt:Number.isFinite(parsedSavedAt)&&parsedSavedAt>0?parsedSavedAt:null,savedAtRaw};
 }catch{return null;}
}

export function cloudLoadNeedsConfirmation(deviceSave,cloudSave){
 try{
  inspectSaveImport(deviceSave);
  inspectSaveImport(cloudSave);
  const stable=value=>JSON.stringify(value,(_,item)=>item&&typeof item==="object"&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  return stable(deviceSave)!==stable(cloudSave);
 }catch{return true;}
}

export function preserveDeviceSave(storage,saveKey,save){
 const serialized=JSON.stringify(save);
 if(typeof serialized!=="string")throw new Error("The current device save could not be serialized.");
 storage.setItem(saveKey,serialized);
 if(storage.getItem(saveKey)!==serialized)throw new Error("Browser storage did not confirm the current device save.");
 return true;
}

export function trySaveDeviceProgress(storage,saveKey,save){
 try{
  const target=typeof storage==="function"?storage():storage;
  preserveDeviceSave(target,saveKey,save);
  return true;
 }catch{return false;}
}
