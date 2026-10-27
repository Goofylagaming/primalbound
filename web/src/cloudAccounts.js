import {encodeSave} from "./saveEncoding.js";
import {useEffect,useRef,useState} from "react";
import {gameApiPath} from "./gameLocation.js";
import {restore} from "./game.js";
import {cloudLoadNeedsConfirmation,rememberCloudAccount,saveLocalAccountCopy} from "./cloudRecovery.js";
import {createDeviceSaveGuard} from "./deviceSaveGuard.js";
import {SAVE_FORMAT_VERSION} from "./saveVersion.js";
export const CLOUD_PREVIEW_URL="https://primalbound-cloud-preview.onrender.com";
export async function request(path,{method="GET",body}={}){
 const apiPath=gameApiPath(typeof window!=="undefined"?window.location.pathname:"/",path);
 const response=await fetch(apiPath,{
  method,credentials:"same-origin",cache:"no-store",
  headers:body===undefined?{}:{"Content-Type":"application/json"},
  body:body===undefined?undefined:JSON.stringify(path==="/api/cloud-save"&&method==="PUT"?{...body,data:encodeSave(body.data)}:body)
 });
 const json=await response.json().catch(()=>({error:"Invalid server response."}));
 if(!response.ok){
  const err=new Error(json.error||"Request failed ("+response.status+").");
  err.status=response.status;throw err;
 }
 return json;
}
const ACCOUNT_BACKUP=id=>"primalbound-cloud-local-"+id;
const LOCAL_ACCOUNT_BACKUP_WARNING="This browser could not confirm a separate local recovery copy. Cloud sync may still work; download the current device save here or from Legacy & Saves for another copy.";
const DEVICE_SAVE_WARNING="This browser could not confirm saving your current device progress. Export a copy from Legacy & Saves before closing or reloading.";
function browserStorage(){try{return globalThis.localStorage}catch{return null}}
export function useCloudAccount(save,setSave,guestSaveKey,deviceSaveRecovery=null){
 const latestSave=useRef(save);latestSave.current=save;
 const [availability,setAvailability]=useState("checking");
 const [temporary,setTemporary]=useState(false);
 const [recoveryWindowDays,setRecoveryWindowDays]=useState(null);
 const [user,setUser]=useState(null);
 const [open,setOpen]=useState(false);
 const [cloudRecord,setCloudRecord]=useState(null);
 const [connected,setConnected]=useState(false);
 const [sync,setSync]=useState("idle");
 const [error,setError]=useState("");
 const [lastSynced,setLastSynced]=useState(null);
 const [history,setHistory]=useState([]);
 const [localBackupWarning,setLocalBackupWarning]=useState("");
 const [deviceSaveWarning,setDeviceSaveWarning]=useState("");
 const [deviceSaveConflict,setDeviceSaveConflict]=useState(false);
 const [offlineAccountCopy,setOfflineAccountCopy]=useState(null);
 const [offlineCopyRestored,setOfflineCopyRestored]=useState(false);
 const revision=useRef(0);
 const lastPayload=useRef("");
 const queue=useRef(null);
 const sending=useRef(false);
 const flushTask=useRef(null);
 const autosaveTimer=useRef(null);
 const restorePhase=useRef("idle");
 const connectedRef=useRef(false);
 const currentUser=useRef(null);
 const loading=useRef(false);
 const deviceGuard=useRef(null);
 if(!deviceGuard.current||deviceGuard.current.key!==guestSaveKey){
  deviceGuard.current={key:guestSaveKey,guard:createDeviceSaveGuard(browserStorage(),guestSaveKey,()=>setDeviceSaveConflict(true))};
 }
 const saveGuard=deviceGuard.current.guard;

 function storeLocalAccountCopy(){
  if(!user)return false;
  const saved=saveLocalAccountCopy(browserStorage(),user.id,save);
  setLocalBackupWarning(saved?"":LOCAL_ACCOUNT_BACKUP_WARNING);
  return saved;
 }
 async function readOfflineCopy(){
  try{
   const {readOfflineAccountCopy}=await import("./cloudOfflineCopy.js");
   return readOfflineAccountCopy(browserStorage());
  }catch{return null;}
 }

 async function downloadCloudBackup(){
  const {downloadCloudSave}=await import("./cloudRevisionDownload.js");
  return downloadCloudSave({user,request,onUnauthorized:()=>{connectedRef.current=false;setConnected(false);setUser(null);currentUser.current=null;setCloudRecord(null);},setError});
 }
 async function downloadRevisionBackup(backupRevision){
  const {downloadCloudRevision}=await import("./cloudRevisionDownload.js");
  return downloadCloudRevision(backupRevision,{user,connected,request,onUnauthorized:()=>{connectedRef.current=false;setConnected(false);setUser(null);currentUser.current=null;setCloudRecord(null);},setError});
 }
 async function refreshRecord(){
  const result=await request("/api/cloud-save");
  revision.current=result.revision;
  setCloudRecord(result);
  return result;
 }
 useEffect(()=>{
  let cancelled=false;
  (async()=>{
   try{
    const capabilities=await request("/api/capabilities");
    if(cancelled)return;
    if(!capabilities.accounts){setAvailability(capabilities.pendingDatabaseConnection?"setup":"external");const copy=await readOfflineCopy();if(!cancelled)setOfflineAccountCopy(copy);return;}
    setTemporary(Boolean(capabilities.temporaryDatabase));
    const recoveryDays=Number(capabilities.recoveryWindowDays);
    setRecoveryWindowDays(Number.isSafeInteger(recoveryDays)&&recoveryDays>=1&&recoveryDays<=30?recoveryDays:null);
    setAvailability("available");
    const me=await request("/api/auth/me");
    if(cancelled)return;
    if(!me.user){const copy=await readOfflineCopy();if(!cancelled)setOfflineAccountCopy(copy);return;}
    rememberCloudAccount(browserStorage(),me.user.id);
    setUser(me.user);currentUser.current=me.user;
    await refreshRecord();
    if(!cancelled)setOpen(true);
   }catch{
    if(!cancelled){setAvailability("external");const copy=await readOfflineCopy();if(!cancelled)setOfflineAccountCopy(copy);}
   }
  })();
  return ()=>{cancelled=true};
 },[]);
 useEffect(()=>{
  const onStorage=event=>{saveGuard.handleStorageEvent(event);setDeviceSaveConflict(saveGuard.isConflicted());};
  window.addEventListener("storage",onStorage);
  return ()=>window.removeEventListener("storage",onStorage);
 },[guestSaveKey]);
 useEffect(()=>{
  if(deviceSaveRecovery){
   setDeviceSaveWarning(typeof deviceSaveRecovery.raw==="string"?"The previous device save is still protected. Download its original bytes before continuing with this campaign.":"Browser storage could not read your save. Autosaving is paused; reload after storage access returns.");
   return;
  }
  if(!connected){
   if(!user)setLocalBackupWarning("");
   void saveGuard.write(save).then(result=>{
    const conflicted=saveGuard.isConflicted();
    setDeviceSaveConflict(conflicted);
    setDeviceSaveWarning(conflicted||result.ok?"":DEVICE_SAVE_WARNING);
   });
  }else if(user){
   setDeviceSaveWarning("");
   storeLocalAccountCopy();
  }
 },[save,user,connected,guestSaveKey,deviceSaveRecovery]);

 async function refreshHistory(){
  const result=await request("/api/cloud-save/history");
  setHistory(result.history||[]);
  return result.history||[];
 }
 function hasLocalAccountBackup(){
  try{return Boolean(user&&browserStorage()?.getItem(ACCOUNT_BACKUP(user.id)))}catch{return false;}
 }
 async function restoreLocalBackup(accountBackupKey,expectedAccountRaw=null,markOffline=false){
  if(deviceSaveRecovery){setError("Download or recover the unreadable device save before restoring a local account backup.");return false;}
  const storage=browserStorage();
  if(!storage){setError("Browser storage is unavailable.");return false;}
  try{
   const {restoreLocalAccountBackup}=await import("./localAccountRestore.js");
   const result=await restoreLocalAccountBackup(storage,{saveKey:guestSaveKey,accountBackupKey,savedAtKey:accountBackupKey+"-saved-at",currentSave:latestSave.current,expectedAccountRaw,expectedDeviceRaw:saveGuard.expectedRaw()});
   if(!result)return false;
   const currentAccepted=saveGuard.acceptSave(result.restored);
   setDeviceSaveConflict(!currentAccepted);
   if(!currentAccepted)setError("The backup was restored, but a newer device save appeared in another tab immediately afterward. Download this tab's progress or reload the latest campaign.");
   setSave(result.restored);setConnected(false);connectedRef.current=false;
   setSync("idle");setError("");if(markOffline)setOfflineCopyRestored(true);
   queue.current=null;lastPayload.current="";
   return true;
  }catch(err){saveGuard.check();setDeviceSaveConflict(saveGuard.isConflicted());setError(err.message||"The local account backup could not be restored safely.");return false;}
 }
 async function loadDeviceBackup(){if(!user)return false;return restoreLocalBackup(ACCOUNT_BACKUP(user.id));}
 async function restoreOfflineAccountCopy(){if(!offlineAccountCopy)return false;return restoreLocalBackup(offlineAccountCopy.key,offlineAccountCopy.raw,true);}
 async function submit(mode,username,password){
   if(restorePhase.current!=="idle")return false;
  setError("");loading.current=true;
  try{
   const result=await request(mode==="register"?"/api/auth/register":"/api/auth/login",{method:"POST",body:{username,password}});
   rememberCloudAccount(browserStorage(),result.user.id);
   setUser(result.user);currentUser.current=result.user;
   setConnected(false);connectedRef.current=false;
   queue.current=null;revision.current=0;lastPayload.current="";
   const remote=await refreshRecord();
   setCloudRecord(remote);setOpen(true);setSync("idle");
   await refreshHistory().catch(()=>setHistory([]));
   return true;
  }catch(err){setError(err.message);return false;}
  finally{loading.current=false;}
 }
 async function loadRemote(){
  if(restorePhase.current!=="idle")return false;
  if(deviceSaveRecovery){setError("Download the unreadable device save and continue before switching to cloud progress.");return false;}
  if(!cloudRecord?.data){setError("No cloud save exists yet. Upload this device's save instead.");return false;}
  let loaded;
  try{
   const {inspectSaveImport}=await import("./saveTransfer.js");
   loaded=inspectSaveImport(cloudRecord.data).restored;
  }catch(err){setError(err.message);return false;}
  if(cloudLoadNeedsConfirmation(save,cloudRecord.data)&&!window.confirm("Load the cloud save on this device? Your current device save will stay saved separately in this browser. The saves will not be merged, and this choice will not upload or change the cloud save. You can return to the device save by signing out. Continue?"))return false;
  try{const result=await saveGuard.write(save);if(!result.ok)throw new Error(result.conflict?"A newer device save was written in another tab. Reload the latest campaign before switching to cloud progress.":DEVICE_SAVE_WARNING);}
  catch(err){setError(err.message||"The current device save could not be kept before switching.");return false;}
  const payload=JSON.stringify(loaded);
  revision.current=cloudRecord.revision;
  lastPayload.current=payload;
  queue.current=null;connectedRef.current=true;
  setSave(loaded);setConnected(true);setSync("saved");
  setLastSynced(cloudRecord.updatedAt||null);setOpen(false);setError("");
  return true;
 }
 async function uploadDevice(){
  if(restorePhase.current!=="idle")return false;
  if(deviceSaveRecovery){setError("Download the unreadable device save and continue before uploading this campaign.");return false;}
  if(!user)return false;
  if(cloudRecord?.data&&!window.confirm("Replace this account's existing cloud progress with the current device's save? Export a backup first if unsure."))return false;
  setError("");setSync("saving");
  try{
   const payload=JSON.stringify(save);
   const result=await request("/api/cloud-save",{method:"PUT",body:{revision:cloudRecord?.revision||0,data:save}});
   revision.current=result.revision;
   lastPayload.current=payload;
   queue.current=null;connectedRef.current=true;
   setConnected(true);setCloudRecord({data:save,revision:result.revision,updatedAt:result.updatedAt});
   setSync("saved");setLastSynced(result.updatedAt||null);setOpen(false);
   await refreshHistory().catch(()=>{});
   return true;
  }catch(err){setSync("error");setError(err.message);if(err.status===409)await refreshRecord().catch(()=>{});return false;}
 }
 function flush(){
  if(flushTask.current)return flushTask.current;
  if(restorePhase.current==="restoring"||!connectedRef.current||!currentUser.current)return Promise.resolve(false);
  const task=import("./cloudSyncQueue.js").then(({flushCloudQueue})=>flushCloudQueue({
   queue,sending,connected:connectedRef,revision,lastPayload,currentUser,
   request:(entry,version)=>request("/api/cloud-save",{method:"PUT",body:{revision:version,data:entry.data}}),
   setSync,setError,setLastSynced,setCloudRecord,setOpen,setConnected,setUser,refreshRecord
  }));
  const pending=task.finally(()=>{flushTask.current=null;});
  flushTask.current=pending;
  return pending;
 }
 useEffect(()=>{
  const timer=setInterval(()=>{if(queue.current&&connectedRef.current&&restorePhase.current==="idle")void flush()},15000);
  return ()=>clearInterval(timer);
 },[]);
 async function recoverRevision(restoreRevision){
  if(!user||!connected||restorePhase.current!=="idle")return false;
  const found=history.find(h=>h.revision===restoreRevision);
  if(!found){setError("That cloud backup is no longer available.");return false;}
  if(!window.confirm("Restore this revision? Device campaign is copied first; cloud history stays intact."))return false;
  setError("");setSync("saving");restorePhase.current="preparing";
  try{
   const {performCloudRevisionRestore}=await import("./cloudRestoreCoordinator.js");
   const outcome=await performCloudRevisionRestore({
     phase:restorePhase,
     clearAutosave:()=>{if(autosaveTimer.current){clearTimeout(autosaveTimer.current);autosaveTimer.current=null;}},
     getLatestSave:()=>latestSave.current,lastPayload,queue,flush,
     storage:browserStorage(),userId:user.id,
     restoreCloud:()=>request("/api/cloud-save/restore",{method:"POST",body:{revision:revision.current,restoreRevision,clientSaveVersion:SAVE_FORMAT_VERSION}})
   });
   if(!outcome.ok){
     if(outcome.value){const current=outcome.value;revision.current=current.revision;setCloudRecord({data:current.data,revision:current.revision,updatedAt:current.updatedAt});setLastSynced(current.updatedAt);await refreshHistory().catch(()=>{});}
    if(outcome.message){setError(outcome.message);setSync("error");}
    return false;
   }
   const result=outcome.value;
   const restored=restore(result.data);
   lastPayload.current=JSON.stringify(restored);
   revision.current=result.revision;
   queue.current=null;
   setSave(restored);
   setCloudRecord({data:restored,revision:result.revision,updatedAt:result.updatedAt});
   setLastSynced(result.updatedAt);setSync("saved");setOpen(false);
   await refreshHistory().catch(()=>{});
   return true;
  }catch(err){
   restorePhase.current="idle";
   setError(err.message);setSync("error");
   if(err.status===409){connectedRef.current=false;setConnected(false);await refreshRecord().catch(()=>{});}
   return false;
  }
 }
 useEffect(()=>{
  if(!connected||!user)return;
  const payload=JSON.stringify(save);
  if(payload===lastPayload.current)return;
  const timer=setTimeout(()=>{
   if(restorePhase.current!=="idle")return;
   autosaveTimer.current=null;
   queue.current={payload,data:save};void flush();
  },2200);
  autosaveTimer.current=timer;
  return ()=>{clearTimeout(timer);if(autosaveTimer.current===timer)autosaveTimer.current=null;};
 },[save,connected,user]);
 async function syncNow(){
  if(!connected||restorePhase.current!=="idle")return false;
  queue.current={payload:JSON.stringify(save),data:save};
  await flush();
 }
 async function logout(){
  if(restorePhase.current!=="idle")return false;
  setError("");
  if(connected){
   await syncNow();
   if(queue.current||!connectedRef.current){setError("Cloud save not confirmed. Export a backup before signing out.");return;}
  }
  try{await request("/api/auth/logout",{method:"POST",body:{}});}
  catch(err){setError(err.message);return;}
  setUser(null);currentUser.current=null;connectedRef.current=false;
  setLocalBackupWarning("");setDeviceSaveWarning("");
  setConnected(false);setCloudRecord(null);setHistory([]);revision.current=0;
  queue.current=null;lastPayload.current="";
  let raw=null;
  try{raw=browserStorage()?.getItem(guestSaveKey)??null}catch{}
  if(raw!==null&&saveGuard.acceptRaw(raw))setDeviceSaveConflict(false);
  let restored=null;
  try{restored=raw?restore(JSON.parse(raw)):restore(null)}catch{restored=restore(null)}
  setSave(restored);setSync("idle");setOpen(false);
 }
 async function commitDeviceSaveImport(restored){
  if(deviceSaveRecovery)throw new Error("Download or recover the unreadable device save before importing another save.");
  const result=await saveGuard.write(latestSave.current);
  if(!result.ok)throw new Error(result.conflict?"A newer device save was written in another tab. Reload the latest campaign before importing.":DEVICE_SAVE_WARNING);
  const expectedCurrentRaw=saveGuard.expectedRaw();
  const {commitGuestImport}=await import("./saveTransfer.js");
  await commitGuestImport(browserStorage(),guestSaveKey,restored,{expectedCurrentRaw});
  if(!saveGuard.acceptSave(restored))throw new Error("The save was imported, but another tab changed it immediately afterward. Reload the latest campaign before continuing.");
  setDeviceSaveConflict(false);return true;
 }
 async function restorePreviousDeviceSave(expectedBackupRaw){
  if(deviceSaveRecovery)throw new Error("Download or recover the unreadable device save before restoring another campaign.");
  const {restoreGuestImportBackup}=await import("./guestImportRecovery.js");
  await restoreGuestImportBackup(browserStorage(),guestSaveKey,expectedBackupRaw,{expectedCurrentRaw:saveGuard.expectedRaw()});
  if(!saveGuard.acceptRaw(expectedBackupRaw)){
   setDeviceSaveConflict(true);
   throw new Error("The backup was restored, but a newer device save appeared in another tab. Reload Legacy & Saves and review the latest campaign.");
  }
  setDeviceSaveConflict(false);return true;
 }
 return {availability,temporary,recoveryWindowDays,user,open,setOpen,cloudRecord,connected,sync,error,setError,lastSynced,history,localBackupWarning,deviceSaveWarning,deviceSaveConflict,offlineAccountCopy,offlineCopyRestored,
  submit,loadRemote,loadDeviceBackup,hasLocalAccountBackup,restoreOfflineAccountCopy,uploadDevice,syncNow,logout,refreshHistory,recoverRevision,downloadCloudBackup,downloadRevisionBackup,commitDeviceSaveImport,restorePreviousDeviceSave};
}
