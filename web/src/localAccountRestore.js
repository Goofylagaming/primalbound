import {serializeSave} from "./saveEncoding.js";
import {commitGuestImport,inspectSaveImport} from "./saveTransfer.js";
import {preserveDeviceSave} from "./cloudRecovery.js";
import {withDeviceSaveLock} from "./deviceSaveGuard.js";

export async function commitLocalAccountBackupRestore(storage,saveKey,restored,currentSave,{accountBackupKey,expectedAccountRaw,expectedDeviceRaw,locks}){
 return withDeviceSaveLock(saveKey,async()=>{
  if(!storage)throw new Error("This browser will not let the game save.");
  try{
   if(storage.getItem(accountBackupKey)!==expectedAccountRaw)throw new Error("The account backup changed while this was open. Look at it again.");
   if((storage.getItem(saveKey)??null)!==expectedDeviceRaw)throw new Error("This device save changed while this was open. Refresh the page and try again.");
  }catch(error){throw new Error(error.message||"This browser could not check your saves.");}
  const originalDeviceRaw=storage.getItem(saveKey)??null;
  preserveDeviceSave(storage,saveKey,currentSave);
  try{return await commitGuestImport(storage,saveKey,restored,{expectedCurrentRaw:serializeSave(currentSave),lockHeld:true});}
  catch(error){
   try{if(originalDeviceRaw===null)storage.removeItem(saveKey);else if(storage.getItem(saveKey)!==originalDeviceRaw)storage.setItem(saveKey,originalDeviceRaw);}catch{}
   throw error;
  }
 },locks);
}

export async function restoreLocalAccountBackup(storage,options){
 const {saveKey,accountBackupKey,savedAtKey,currentSave,expectedAccountRaw=null,expectedDeviceRaw:expectedDeviceRawOverride,locks}=options;
 if(!storage)throw new Error("This browser will not let the game save.");
 let raw,savedAtRaw,expectedDeviceRaw;
 try{
  raw=storage.getItem(accountBackupKey);
  savedAtRaw=savedAtKey?storage.getItem(savedAtKey):null;
  expectedDeviceRaw=Object.prototype.hasOwnProperty.call(options,"expectedDeviceRaw")?expectedDeviceRawOverride:(storage.getItem(saveKey)??null);
 }catch{throw new Error("This browser could not read your saves.");}
 if(!raw)throw new Error("No backup was found.");
 if(expectedAccountRaw!==null&&raw!==expectedAccountRaw)throw new Error("The account backup changed while this was open. Look at it again.");
 let backup,current;
 try{backup=inspectSaveImport(JSON.parse(raw));current=inspectSaveImport(currentSave);}
 catch{throw new Error("One of these saves could not be read. Nothing was changed.");}
 const savedAt=Number(savedAtRaw),savedLabel=Number.isFinite(savedAt)&&savedAt>0?" saved "+new Date(savedAt).toLocaleString("en-AU"):"";
 const confirmation="Load this copy"+savedLabel+"? It is at Stage "+Math.max(1,backup.summary.stage-1)+" · "+backup.summary.dinosaurs+" dinosaurs · "+Number(backup.summary.bones).toLocaleString()+" Bones. The save you are playing now (Stage "+Math.max(1,current.summary.stage-1)+" · "+Number(current.summary.bones).toLocaleString()+" Bones) is kept as a copy in Legacy & Saves. Your cloud save will not change.";
 if(!window.confirm(confirmation))return null;
 await options.beforeReplace?.();
 await commitLocalAccountBackupRestore(storage,saveKey,backup.restored,currentSave,{accountBackupKey,expectedAccountRaw:raw,expectedDeviceRaw,locks});
 return {restored:backup.restored,summary:backup.summary};
}
