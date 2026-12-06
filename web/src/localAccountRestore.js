import {serializeSave} from "./saveEncoding.js";
import {commitGuestImport,inspectSaveImport} from "./saveTransfer.js";
import {preserveDeviceSave} from "./cloudRecovery.js";
import {withDeviceSaveLock} from "./deviceSaveGuard.js";

export async function commitLocalAccountBackupRestore(storage,saveKey,restored,currentSave,{accountBackupKey,expectedAccountRaw,expectedDeviceRaw,locks}){
 return withDeviceSaveLock(saveKey,async()=>{
  if(!storage)throw new Error("Browser storage is unavailable.");
  try{
   if(storage.getItem(accountBackupKey)!==expectedAccountRaw)throw new Error("The local account backup changed while this recovery was open. Review the current copy and try again.");
   if((storage.getItem(saveKey)??null)!==expectedDeviceRaw)throw new Error("The device save changed while this recovery was open. Review the current campaign and try again.");
  }catch(error){throw new Error(error.message||"Browser storage could not recheck the current save copies.");}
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
 if(!storage)throw new Error("Browser storage is unavailable.");
 let raw,savedAtRaw,expectedDeviceRaw;
 try{
  raw=storage.getItem(accountBackupKey);
  savedAtRaw=savedAtKey?storage.getItem(savedAtKey):null;
  expectedDeviceRaw=Object.prototype.hasOwnProperty.call(options,"expectedDeviceRaw")?expectedDeviceRawOverride:(storage.getItem(saveKey)??null);
 }catch{throw new Error("Browser storage could not be read.");}
 if(!raw)throw new Error("No local account backup was found.");
 if(expectedAccountRaw!==null&&raw!==expectedAccountRaw)throw new Error("The local account backup changed while this recovery was open. Review the current copy and try again.");
 let backup,current;
 try{backup=inspectSaveImport(JSON.parse(raw));current=inspectSaveImport(currentSave);}
 catch{throw new Error("The local account backup or current device save could not be verified. Neither save was replaced.");}
 const savedAt=Number(savedAtRaw),savedLabel=Number.isFinite(savedAt)&&savedAt>0?" saved "+new Date(savedAt).toLocaleString("en-AU"):"";
 const confirmation="Restore this local recovery copy"+savedLabel+"? Target: Stage "+Math.max(1,backup.summary.stage-1)+" · "+backup.summary.dinosaurs+" dinosaurs · "+Number(backup.summary.bones).toLocaleString()+" Bones. Your current device save (Stage "+Math.max(1,current.summary.stage-1)+" · "+Number(current.summary.bones).toLocaleString()+" Bones) will be kept as a recovery copy in Legacy & Saves first. This will not change or upload cloud progress. Continue?";
 if(!window.confirm(confirmation))return null;
 await options.beforeReplace?.();
 await commitLocalAccountBackupRestore(storage,saveKey,backup.restored,currentSave,{accountBackupKey,expectedAccountRaw:raw,expectedDeviceRaw,locks});
 return {restored:backup.restored,summary:backup.summary};
}
