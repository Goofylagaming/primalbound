import {useEffect,useRef,useState} from "react";
import {restore} from "./game.js";
import {cloudLoadNeedsConfirmation,preserveDeviceSave,readOfflineAccountCopy,rememberCloudAccount,saveLocalAccountCopy,trySaveDeviceProgress} from "./cloudRecovery.js";
export const CLOUD_PREVIEW_URL="https://primalbound-cloud-preview.onrender.com";
async function request(path,{method="GET",body}={}){
 const apiPath=typeof window!=="undefined"&&window.location.pathname.startsWith("/primalbound")?"/primalbound"+path:path;
 const response=await fetch(apiPath,{
  method,credentials:"same-origin",cache:"no-store",
  headers:body===undefined?{}:{"Content-Type":"application/json"},
  body:body===undefined?undefined:JSON.stringify(body)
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
async function downloadSaveBackup(data,revision){
 const {createCloudBackup}=await import("./cloudBackup.js");
 const backup=createCloudBackup(data,revision);
 const blob=new Blob([backup.contents],{type:"application/json"});
 const url=URL.createObjectURL(blob);
 const link=document.createElement("a");
 link.href=url;link.download=backup.filename;link.hidden=true;
 document.body.appendChild(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 return backup;
}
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
 const [offlineAccountCopy,setOfflineAccountCopy]=useState(null);
 const [offlineCopyRestored,setOfflineCopyRestored]=useState(false);
 const revision=useRef(0);
 const lastPayload=useRef("");
 const queue=useRef(null);
 const sending=useRef(false);
 const connectedRef=useRef(false);
 const currentUser=useRef(null);
 const loading=useRef(false);

 function storeLocalAccountCopy(){
  if(!user)return false;
  const saved=saveLocalAccountCopy(browserStorage(),user.id,save);
  setLocalBackupWarning(saved?"":LOCAL_ACCOUNT_BACKUP_WARNING);
  return saved;
 }

 async function downloadCloudBackup(){
  if(!user){setError("Sign in before downloading a cloud backup.");return false;}
  try{
   const record=await request("/api/cloud-save");
   if(!record?.data)throw new Error("This account does not have a saved cloud copy yet.");
   const backup=await downloadSaveBackup(record.data,record.revision);
   setError("");
   return {revision:backup.revision,updatedAt:record.updatedAt||null};
  }catch(err){
   if(err.status===401){connectedRef.current=false;setConnected(false);setUser(null);currentUser.current=null;setCloudRecord(null);}
   setError(err.message||"The saved cloud copy could not be downloaded.");
   return false;
  }
 }
 async function downloadRevisionBackup(backupRevision){
  if(!user||!connected){setError("Sign in and connect your progress before downloading a cloud backup.");return false;}
  if(!Number.isSafeInteger(backupRevision)||backupRevision<1){setError("That cloud backup revision is invalid.");return false;}
  try{
   const record=await request("/api/cloud-save/history/"+backupRevision);
   if(!record?.data||record.revision!==backupRevision)throw new Error("That cloud backup is no longer available.");
   const backup=await downloadSaveBackup(record.data,record.revision);
   setError("");
   return {revision:backup.revision};
  }catch(err){
   if(err.status===401){connectedRef.current=false;setConnected(false);setUser(null);currentUser.current=null;setCloudRecord(null);}
   setError(err.message||"The cloud backup could not be downloaded.");
   return false;
  }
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
    if(!capabilities.accounts){setAvailability(capabilities.pendingDatabaseConnection?"setup":"external");setOfflineAccountCopy(readOfflineAccountCopy(browserStorage()));return;}
    setTemporary(Boolean(capabilities.temporaryDatabase));
    const recoveryDays=Number(capabilities.recoveryWindowDays);
    setRecoveryWindowDays(Number.isSafeInteger(recoveryDays)&&recoveryDays>=1&&recoveryDays<=30?recoveryDays:null);
    setAvailability("available");
    const me=await request("/api/auth/me");
    if(cancelled)return;
    if(!me.user){setOfflineAccountCopy(readOfflineAccountCopy(browserStorage()));return;}
    rememberCloudAccount(browserStorage(),me.user.id);
    setUser(me.user);currentUser.current=me.user;
    await refreshRecord();
    if(!cancelled)setOpen(true);
   }catch{
    if(!cancelled){setAvailability("external");setOfflineAccountCopy(readOfflineAccountCopy(browserStorage()));}
   }
  })();
  return ()=>{cancelled=true};
 },[]);
 useEffect(()=>{
  if(!connected){
   if(!user)setLocalBackupWarning("");
   if(deviceSaveRecovery){
    setDeviceSaveWarning(typeof deviceSaveRecovery.raw==="string"?"The previous device save is still protected. Download its original bytes before continuing with this campaign.":"Browser storage could not read your save. Autosaving is paused; reload after storage access returns.");
    return;
   }
   setDeviceSaveWarning(trySaveDeviceProgress(browserStorage,guestSaveKey,save)?"":DEVICE_SAVE_WARNING);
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
   const result=await restoreLocalAccountBackup(storage,{saveKey:guestSaveKey,accountBackupKey,savedAtKey:accountBackupKey+"-saved-at",currentSave:latestSave.current,expectedAccountRaw});
   if(!result)return false;
   setSave(result.restored);setConnected(false);connectedRef.current=false;
   setSync("idle");setError("");if(markOffline)setOfflineCopyRestored(true);
   queue.current=null;lastPayload.current="";
   return true;
  }catch(err){setError(err.message||"The local account backup could not be restored safely.");return false;}
 }
 async function loadDeviceBackup(){if(!user)return false;return restoreLocalBackup(ACCOUNT_BACKUP(user.id));}
 async function restoreOfflineAccountCopy(){if(!offlineAccountCopy)return false;return restoreLocalBackup(offlineAccountCopy.key,offlineAccountCopy.raw,true);}
 async function submit(mode,username,password){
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
  if(deviceSaveRecovery){setError("Download the unreadable device save and continue before switching to cloud progress.");return false;}
  if(!cloudRecord?.data){setError("No cloud save exists yet. Upload this device's save instead.");return false;}
  const loaded=restore(cloudRecord.data);
  if(cloudLoadNeedsConfirmation(save,cloudRecord.data)&&!window.confirm("Load the cloud save on this device? Your current device save will stay saved separately in this browser. The saves will not be merged, and this choice will not upload or change the cloud save. You can return to the device save by signing out. Continue?"))return false;
  try{preserveDeviceSave(browserStorage(),guestSaveKey,save)}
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
 async function flush(){
  if(sending.current||!connectedRef.current||!currentUser.current)return;
  sending.current=true;
  try{
   while(queue.current&&connectedRef.current){
    const entry=queue.current;queue.current=null;
    if(entry.payload===lastPayload.current)continue;
    setSync("saving");
    try{
     const response=await request("/api/cloud-save",{method:"PUT",body:{revision:revision.current,data:entry.data}});
     revision.current=response.revision;
     lastPayload.current=entry.payload;
     setLastSynced(response.updatedAt||new Date().toISOString());
     setSync("saved");setError("");
    }catch(err){
     setSync("error");setError(err.message);
     if(err.status===409||err.status===401){
      connectedRef.current=false;setConnected(false);setOpen(true);
      if(err.status===409)await refreshRecord().catch(()=>{});
      if(err.status===401){setUser(null);currentUser.current=null;}
     }else{
      if(!queue.current)queue.current=entry;
     }
     break;
    }
   }
  }finally{sending.current=false;}
 }
 useEffect(()=>{
  const timer=setInterval(()=>{if(queue.current&&connectedRef.current&&!sending.current)void flush()},15000);
  return ()=>clearInterval(timer);
 },[]);
 async function recoverRevision(restoreRevision){
  if(!user||!connected)return false;
  const found=history.find(h=>h.revision===restoreRevision);
  if(!found){setError("That cloud backup is no longer available.");return false;}
  if(!window.confirm("Restore this revision? Device campaign is copied first; cloud history stays intact."))return false;
  setError("");setSync("saving");
  try{
   const {backupCloudCampaignBeforeRevisionRestore:backup}=await import("./cloudRestoreCopies.js");
   const {result}=await backup(browserStorage(),user.id,latestSave.current,
    ()=>request("/api/cloud-save/restore",{method:"POST",body:{revision:revision.current,restoreRevision}}));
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
   queue.current={payload,data:save};void flush();
  },2200);
  return ()=>clearTimeout(timer);
 },[save,connected,user]);
 async function syncNow(){
  if(!connected)return;
  queue.current={payload:JSON.stringify(save),data:save};
  await flush();
 }
 async function logout(){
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
  let restored=null;
  try{restored=raw?restore(JSON.parse(raw)):restore(null)}catch{restored=restore(null)}
  setSave(restored);setSync("idle");setOpen(false);
 }
 return {availability,temporary,recoveryWindowDays,user,open,setOpen,cloudRecord,connected,sync,error,setError,lastSynced,history,localBackupWarning,deviceSaveWarning,offlineAccountCopy,offlineCopyRestored,
  submit,loadRemote,loadDeviceBackup,hasLocalAccountBackup,restoreOfflineAccountCopy,uploadDevice,syncNow,logout,refreshHistory,recoverRevision,downloadCloudBackup,downloadRevisionBackup};
}
