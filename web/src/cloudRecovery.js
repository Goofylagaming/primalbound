import {serializeSave,decodeSave} from "./saveEncoding.js";
import {rememberDevicePlayed} from "./deviceSaveGuard.js";
import {archivePreviousFormat} from "./saveFormatArchive.js";
import {getSaveFormatVersion} from "./saveVersion.js";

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
  serialized=serializeSave(save);
  if(typeof serialized!=="string")return false;
  timestamp=String(Math.trunc(savedAt));
  previousBackup=storage.getItem(backupKey);
  previousSavedAt=storage.getItem(savedAtKey);
 }catch{return false;}
 const nextVersion=getSaveFormatVersion(save);
 if(nextVersion===null)return false;
 if(previousBackup!==null){
  let previousVersion;
  try{previousVersion=getSaveFormatVersion(JSON.parse(previousBackup));}catch{return false;}
  if(previousVersion===null||previousVersion>nextVersion)return false;
 }
 const rollback=()=>{
  try{if(previousBackup===null)storage.removeItem(backupKey);else storage.setItem(backupKey,previousBackup);}catch{}
  try{if(previousSavedAt===null)storage.removeItem(savedAtKey);else storage.setItem(savedAtKey,previousSavedAt);}catch{}
 };
 try{
  storage.setItem(backupKey,serialized);
  if(storage.getItem(backupKey)!==serialized){rollback();return false;}
  storage.setItem(savedAtKey,timestamp);
  if(storage.getItem(savedAtKey)!==timestamp){rollback();return false;}
  rememberDevicePlayed(storage);
  return true;
 }catch{rollback();return false;}
}

export function cloudLoadNeedsConfirmation(deviceSave,cloudSave){
 try{
  if(![deviceSave,cloudSave].every(save=>save&&typeof save==="object"&&!Array.isArray(save)&&Array.isArray(save.dinos)&&save.dinos.length>0))return true;
  const stable=value=>JSON.stringify(value,(_,item)=>item&&typeof item==="object"&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  return stable(decodeSave(deviceSave))!==stable(decodeSave(cloudSave));
 }catch{return true;}
}

export function preserveDeviceSave(storage,saveKey,save){
 const serialized=serializeSave(save);
 if(typeof serialized!=="string")throw new Error("The current device save could not be serialized.");
 const previous=storage.getItem(saveKey)??null;archivePreviousFormat(storage,saveKey,previous,save);
 if((storage.getItem(saveKey)??null)!==previous)throw new Error("The device save changed while its original was being kept.");
 storage.setItem(saveKey,serialized);
 if(storage.getItem(saveKey)!==serialized)throw new Error("Browser storage did not confirm the current device save.");
 rememberDevicePlayed(storage);
 return true;
}

export function trySaveDeviceProgress(storage,saveKey,save){
 try{
  const target=typeof storage==="function"?storage():storage;
  preserveDeviceSave(target,saveKey,save);
  return true;
 }catch{return false;}
}
