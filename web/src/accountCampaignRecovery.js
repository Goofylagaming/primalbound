import {restore} from './game.js';
import {saveLocalAccountCopy} from './cloudRecovery.js';
import {inspectSaveImport,commitGuestImport} from './saveTransfer.js';
import {createCloudRestoreCopy} from './cloudRestoreCopies.js';
import {clearCloudBase} from './saveConflictSummary.js';
import {forgetStory} from './storyMarker.js';

/** Keep the loaded account and the actual device slot before an explicit replacement. */
export function deviceCampaignForReplacement(storage,saveKey,ownerId,activeSave){
 if(!ownerId)return activeSave;
 const raw=storage.getItem(saveKey);
 if(raw===null)throw new Error('The separate device campaign could not be found. No progress was replaced.');
 return inspectSaveImport(JSON.parse(raw)).restored;
}
export function prepareDeviceCampaignReplacement(storage,saveKey,ownerId,activeSave){
 const device=deviceCampaignForReplacement(storage,saveKey,ownerId,activeSave);
 if(!ownerId)return device;
 if(!saveLocalAccountCopy(storage,ownerId,activeSave)||!createCloudRestoreCopy(storage,ownerId,activeSave))throw new Error('The current account campaign could not be kept. Download it before replacing progress.');
 try{globalThis.window?.dispatchEvent?.(new Event('primalbound:cloud-recovery-copy-saved'));}catch{}
 return device;
}

export async function commitAccountDeviceImport(storage,saveKey,ownerId,activeSave,guard,restored){
 const device=prepareDeviceCampaignReplacement(storage,saveKey,ownerId,activeSave);
 const result=await guard.write(device);
 if(!result.ok)throw new Error(result.conflict?'A newer device save was written in another tab. Reload the latest campaign before importing.':'This browser could not confirm saving your current device progress. Export a copy from Legacy & Saves before closing or reloading.');
 await commitGuestImport(storage,saveKey,restored,{expectedCurrentRaw:guard.expectedRaw()});
 forgetStory(storage,ownerId);
 if(!guard.acceptSave(restored))throw new Error('The save was imported, but another tab changed it immediately afterward. Reload the latest campaign before continuing.');
}

export async function keepCampaignBeforeCloudSwitch(storage,ownerId,activeSave,guard,targetId){
 if(ownerId){if(!saveLocalAccountCopy(storage,ownerId,activeSave)||!createCloudRestoreCopy(storage,ownerId,activeSave))throw new Error('This browser could not confirm a separate local recovery copy. Download the current device save before switching.');}
 else{const result=await guard.write(activeSave);if(!result.ok)throw new Error(result.conflict?'A newer device save was written in another tab. Reload the latest campaign before switching to cloud progress.':'The current device save could not be kept before switching.');}
 if(targetId&&targetId!==ownerId){const raw=storage?.getItem('primalbound-cloud-local-'+targetId);if(raw){let data;try{data=JSON.parse(raw);inspectSaveImport(data);}catch{return;}if(!createCloudRestoreCopy(storage,targetId,data))throw new Error('The existing local account copy could not be kept before loading cloud progress.');}}
 try{globalThis.window?.dispatchEvent?.(new Event('primalbound:cloud-recovery-copy-saved'));}catch{}
}

export async function restorePreviousCampaign(storage,saveKey,ownerId,activeSave,guard,expectedBackupRaw){
 prepareDeviceCampaignReplacement(storage,saveKey,ownerId,activeSave);
 const {restoreGuestImportBackup}=await import('./guestImportRecovery.js');
 await restoreGuestImportBackup(storage,saveKey,expectedBackupRaw,{expectedCurrentRaw:guard.expectedRaw()});
 forgetStory(storage);
 if(!guard.acceptRaw(expectedBackupRaw))throw new Error('The backup was restored, but a newer device save appeared in another tab. Reload Legacy & Saves and review the latest campaign.');
}

export function deviceCampaignForSignout(storage,saveKey){
 if(!storage)throw new Error('Browser storage is unavailable. Download the current campaign before signing out.');
 const raw=storage.getItem(saveKey);
 return {raw,save:raw===null?restore(null):inspectSaveImport(JSON.parse(raw)).restored};
}
export async function signOutAccountCampaign(context){
 const {connected,syncNow,queue,connectedRef,campaignOwner,storeLocalAccountCopy,request,storage,guestSaveKey,saveGuard,setError,setUser,currentUser,setConnected,setCloudRecord,setHistory,revision,lastPayload,setSave,setSync,setOpen,setLocalBackupWarning,setDeviceSaveWarning,setDeviceSaveConflict}=context;
  setError("");
  if(connected){
   await syncNow();
   if(queue.current||!connectedRef.current){setError("Cloud save not confirmed. Export a backup before signing out.");return;}
  }
  if(campaignOwner.current&&!storeLocalAccountCopy()){setError('The account campaign could not be kept locally. Export it before signing out.');return;}
  try{deviceCampaignForSignout(storage,guestSaveKey);}catch(err){setError(err.message);return;}
  try{await request("/api/auth/logout",{method:"POST",body:{}});}
  catch(err){setError(err.message);return;}
  clearCloudBase(storage,currentUser?.current?.id||campaignOwner?.current);
  let device;
  try{device=deviceCampaignForSignout(storage,guestSaveKey);if(!saveGuard.acceptRaw(device.raw))throw new Error('The device campaign changed while signing out. Reload the latest campaign.');}
  catch(err){setUser(null);currentUser.current=null;connectedRef.current=false;setConnected(false);queue.current=null;setSync('error');setError(err.message);setOpen(true);return;}
  campaignOwner.current=null;setUser(null);currentUser.current=null;connectedRef.current=false;
  setLocalBackupWarning("");setDeviceSaveWarning("");
  setConnected(false);setCloudRecord(null);setHistory([]);revision.current=null;
  queue.current=null;lastPayload.current="";
  setDeviceSaveConflict(false);
  setSave(device.save);setSync("idle");setOpen(false);

}
