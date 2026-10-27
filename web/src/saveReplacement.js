import {serializeSave} from "./saveEncoding.js";
import {withDeviceSaveLock} from "./deviceSaveGuard.js";

export async function commitGuestImportTransaction(storage,saveKey,restored,options={}){
 const replace=async()=>{
  if(!storage)throw new Error("Browser storage is unavailable.");
  const beforeKey=saveKey+"-backup-before-import";
  let current,previousBackup;
  try{
   current=storage.getItem(saveKey)??null;
   previousBackup=storage.getItem(beforeKey)??null;
  }catch{throw new Error("Browser storage could not read the current save and its recovery copy.");}
  if(Object.prototype.hasOwnProperty.call(options,"expectedCurrentRaw")&&current!==options.expectedCurrentRaw)
   throw new Error("A newer device save was written in another tab. The import was stopped and the current campaign was kept; reload the latest save before importing.");
  const {archiveFlootImport}=await import("./flootMigration.js");
  const migrationReceipt=options.flootImport?await archiveFlootImport(storage,saveKey,restored):null;
  if(storage.getItem(saveKey)!==current)throw Error("The current save changed during archive verification. Reload before importing.");
  if(current!==null){
   try{
    storage.setItem(beforeKey,current);
    if(storage.getItem(beforeKey)!==current)throw new Error("Backup write was not confirmed.");
   }catch{
    try{if(previousBackup===null)storage.removeItem(beforeKey);else storage.setItem(beforeKey,previousBackup);}catch{}
    throw new Error("Browser storage did not confirm a backup of the current save. The current campaign was not replaced.");
   }
  }
  const serialized=serializeSave(restored);
  try{
   storage.setItem(saveKey,serialized);
   if(storage.getItem(saveKey)!==serialized)throw new Error("Replacement write was not confirmed.");
   if(migrationReceipt){storage.setItem(migrationReceipt.receipt,migrationReceipt.hash);if(storage.getItem(migrationReceipt.receipt)!==migrationReceipt.hash)throw Error("Import receipt could not be verified");}
  }catch{
   if(migrationReceipt){try{storage.removeItem(migrationReceipt.receipt)}catch{}}
   let currentRestored=current===null;
   try{
    if(current===null){storage.removeItem(saveKey);currentRestored=storage.getItem(saveKey)===null;}
    else{storage.setItem(saveKey,current);currentRestored=storage.getItem(saveKey)===current;}
   }catch{}
   if(currentRestored&&current!==null){
    try{if(previousBackup===null)storage.removeItem(beforeKey);else storage.setItem(beforeKey,previousBackup);}catch{}
   }
   throw new Error("Browser storage could not confirm the replacement save. The current campaign was restored where possible; review Legacy & Saves before continuing.");
  }
  return beforeKey;
 };
 return options.lockHeld?replace():withDeviceSaveLock(saveKey,replace,options.locks);
}
