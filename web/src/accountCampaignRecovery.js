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
 if(raw===null)throw new Error('This device’s own save could not be found. Nothing was changed.');
 return inspectSaveImport(JSON.parse(raw)).restored;
}
export function prepareDeviceCampaignReplacement(storage,saveKey,ownerId,activeSave){
 const device=deviceCampaignForReplacement(storage,saveKey,ownerId,activeSave);
 if(!ownerId)return device;
 if(!saveLocalAccountCopy(storage,ownerId,activeSave)||!createCloudRestoreCopy(storage,ownerId,activeSave))throw new Error('We could not keep a copy of your save. Download it first.');
 try{globalThis.window?.dispatchEvent?.(new Event('primalbound:cloud-recovery-copy-saved'));}catch{}
 return device;
}

export async function commitAccountDeviceImport(storage,saveKey,ownerId,activeSave,guard,restored){
 const device=prepareDeviceCampaignReplacement(storage,saveKey,ownerId,activeSave);
 const result=await guard.write(device);
 if(!result.ok)throw new Error(result.conflict?'Another tab has a newer save. Refresh the page before you import.':'Your progress may not be saved. Download a copy from Legacy & Saves before you close this page.');
 await commitGuestImport(storage,saveKey,restored,{expectedCurrentRaw:guard.expectedRaw()});
 forgetStory(storage,ownerId);
 if(!guard.acceptSave(restored))throw new Error('Your save was imported, but another tab then changed it. Refresh the page.');
}

export async function keepCampaignBeforeCloudSwitch(storage,ownerId,activeSave,guard,targetId){
 if(ownerId){if(!saveLocalAccountCopy(storage,ownerId,activeSave)||!createCloudRestoreCopy(storage,ownerId,activeSave))throw new Error('We could not keep a copy of this save. Download it before you switch.');}
 else{const result=await guard.write(activeSave);if(!result.ok)throw new Error(result.conflict?'Another tab has a newer save. Refresh the page before you switch.':'We could not keep a copy of this device’s save, so nothing changed.');}
 if(targetId&&targetId!==ownerId){const raw=storage?.getItem('primalbound-cloud-local-'+targetId);if(raw){let data;try{data=JSON.parse(raw);inspectSaveImport(data);}catch{return;}if(!createCloudRestoreCopy(storage,targetId,data))throw new Error('We could not keep a copy of your account’s save on this device.');}}
 try{globalThis.window?.dispatchEvent?.(new Event('primalbound:cloud-recovery-copy-saved'));}catch{}
}

export async function restorePreviousCampaign(storage,saveKey,ownerId,activeSave,guard,expectedBackupRaw){
 prepareDeviceCampaignReplacement(storage,saveKey,ownerId,activeSave);
 const {restoreGuestImportBackup}=await import('./guestImportRecovery.js');
 await restoreGuestImportBackup(storage,saveKey,expectedBackupRaw,{expectedCurrentRaw:guard.expectedRaw()});
 forgetStory(storage);
 if(!guard.acceptRaw(expectedBackupRaw))throw new Error('The backup loaded, but another tab then saved a newer game. Refresh the page.');
}

export function deviceCampaignForSignout(storage,saveKey){
 if(!storage)throw new Error('This browser will not let the game save. Download your save before you sign out.');
 const raw=storage.getItem(saveKey);
 return {raw,save:raw===null?restore(null):inspectSaveImport(JSON.parse(raw)).restored};
}
export async function signOutAccountCampaign(context){
 const {connected,syncNow,queue,connectedRef,campaignOwner,storeLocalAccountCopy,request,storage,guestSaveKey,saveGuard,setError,setUser,currentUser,setConnected,setCloudRecord,setHistory,revision,lastPayload,setSave,setSync,setOpen,setLocalBackupWarning,setDeviceSaveWarning,setDeviceSaveConflict}=context;
  setError("");
  if(connected){
   await syncNow();
   if(queue.current||!connectedRef.current){setError("Your cloud save did not finish. Download a backup before you sign out.");return;}
  }
  if(campaignOwner.current&&!storeLocalAccountCopy()){setError('We could not keep a copy on this device. Download your save before you sign out.');return;}
  try{deviceCampaignForSignout(storage,guestSaveKey);}catch(err){setError(err.message);return;}
  try{await request("/api/auth/logout",{method:"POST",body:{}});}
  catch(err){setError(err.message);return;}
  clearCloudBase(storage,currentUser?.current?.id||campaignOwner?.current);
  let device;
  try{device=deviceCampaignForSignout(storage,guestSaveKey);if(!saveGuard.acceptRaw(device.raw))throw new Error('Your save changed while you were signing out. Refresh the page.');}
  catch(err){setUser(null);currentUser.current=null;connectedRef.current=false;setConnected(false);queue.current=null;setSync('error');setError(err.message);setOpen(true);return;}
  campaignOwner.current=null;setUser(null);currentUser.current=null;connectedRef.current=false;
  setLocalBackupWarning("");setDeviceSaveWarning("");
  setConnected(false);setCloudRecord(null);setHistory([]);revision.current=null;
  queue.current=null;lastPayload.current="";
  setDeviceSaveConflict(false);
  setSave(device.save);setSync("idle");setOpen(false);

}
