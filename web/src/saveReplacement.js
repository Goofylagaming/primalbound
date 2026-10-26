export function commitGuestImportTransaction(storage,saveKey,restored){
 if(!storage)throw new Error("Browser storage is unavailable.");
 const beforeKey=saveKey+"-backup-before-import";
 let current,previousBackup;
 try{
  current=storage.getItem(saveKey)??null;
  previousBackup=storage.getItem(beforeKey)??null;
 }catch{throw new Error("Browser storage could not read the current save and its recovery copy.");}
 const serialized=JSON.stringify(restored);
 if(current===serialized)return beforeKey;
 if(current!==null){
  try{
   storage.setItem(beforeKey,current);
   if(storage.getItem(beforeKey)!==current)throw new Error("Backup write was not confirmed.");
  }catch{
   try{if(previousBackup===null)storage.removeItem(beforeKey);else storage.setItem(beforeKey,previousBackup);}catch{}
   throw new Error("Browser storage did not confirm a backup of the current save. The current campaign was not replaced.");
  }
 }
 try{
  storage.setItem(saveKey,serialized);
  if(storage.getItem(saveKey)!==serialized)throw new Error("Replacement write was not confirmed.");
 }catch{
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
}
