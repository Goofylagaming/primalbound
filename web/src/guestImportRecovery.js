import {inspectSaveImport} from "./saveTransfer.js";
import {withDeviceSaveLock} from "./deviceSaveGuard.js";

export function inspectGuestImportBackup(storage,saveKey){
 const key=saveKey+"-backup-before-import";
 if(!storage)return {key,valid:false,error:"Browser storage is unavailable."};
 let raw;
 try{raw=storage.getItem(key)}catch{return {key,valid:false,error:"Browser storage could not read the previous-save backup."};}
 if(raw===null)return null;
 try{return {key,raw,valid:true,...inspectSaveImport(JSON.parse(raw))}}
 catch(error){return {key,raw,valid:false,error:error instanceof SyntaxError?"The previous-save copy is not valid JSON.":error.message||"The previous-save backup is not a recognizable Primalbound save."};}
}

export async function restoreGuestImportBackup(storage,saveKey,expectedRaw=null,options={}){
 const restore=()=>{
 if(!storage)throw new Error("Browser storage is unavailable.");
 const backupKey=saveKey+"-backup-before-import";
 let previousRaw,current;
 try{
  previousRaw=storage.getItem(backupKey);
  current=storage.getItem(saveKey)??null;
 }catch{throw new Error("Browser storage could not read the previous-save backup.");}
 if(previousRaw===null)throw new Error("No previous-save backup was found.");
 if(expectedRaw!==null&&previousRaw!==expectedRaw)throw new Error("The previous-save backup changed while this recovery was open. Reload Legacy & Saves and review the current backup.");
 let snapshot;
 try{snapshot=inspectSaveImport(JSON.parse(previousRaw))}
 catch(error){throw new Error(error instanceof SyntaxError?"The previous-save copy is not valid JSON.":error.message||"The previous-save backup is not a recognizable Primalbound save.");}
 try{if(storage.getItem(backupKey)!==previousRaw||storage.getItem(saveKey)!==current)throw new Error("The save changed while this recovery was open. Reload Legacy & Saves and review the current backup.");}
 catch(error){throw new Error(error.message||"Browser storage could not recheck the current save.");}
 if(Object.prototype.hasOwnProperty.call(options,"expectedCurrentRaw")&&current!==options.expectedCurrentRaw)
  throw new Error("The device save changed while this recovery was open. Reload Legacy & Saves and review the current campaign.");
 if(current!==null){
  try{
   storage.setItem(backupKey,current);
   if(storage.getItem(backupKey)!==current)throw new Error("Browser storage did not confirm a backup of the current campaign.");
  }catch{
   try{storage.setItem(backupKey,previousRaw)}catch{}
   throw new Error("Browser storage could not confirm a backup of the current campaign. The previous save was not restored.");
  }
 }
 try{
  storage.setItem(saveKey,previousRaw);
  if(storage.getItem(saveKey)!==previousRaw)throw new Error("Browser storage did not confirm the previous save.");
 }catch{
  if(current!==null){
   let currentRestored=false;
   try{storage.setItem(saveKey,current);currentRestored=storage.getItem(saveKey)===current}catch{}
   if(currentRestored){try{storage.setItem(backupKey,previousRaw)}catch{}}
  }else{
   try{storage.removeItem(saveKey)}catch{}
  }
  throw new Error("The previous save could not be confirmed as restored. The current campaign was kept where possible; reload and review your saved copies.");
 }
 return snapshot;
 };
 return options.lockHeld?restore():withDeviceSaveLock(saveKey,restore,options.locks);
}
