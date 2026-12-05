import {encodeSave} from "./saveEncoding.js";
import {useEffect,useRef,useState} from "react";
import {gameApiPath} from "./gameLocation.js";
import {restore} from "./game.js";
import {cloudLoadNeedsConfirmation,rememberCloudAccount,saveLocalAccountCopy} from "./cloudRecovery.js";
import {createDeviceSaveGuard,loadConflictSummary} from "./deviceSaveGuard.js";
import {SAVE_FORMAT_VERSION} from "./saveVersion.js";
export const CLOUD_PREVIEW_URL="https://primalbound-cloud-preview.onrender.com";
const DEVICE_LABEL_KEY="primalbound-device-label";
function cleanDeviceLabel(value){if(typeof value!=="string")return null;const label=value.replace(/\s+/g," ").trim();return label&&label.length<=40&&!/[\u0000-\u001f<>]/.test(label)?label:null;}
function cloudSyncDecision({baseRevision,cloudRevision=0,sameSave=false,cloudExists=false,connected=false}={}){if(!cloudExists||!cloudRevision)return "link";if(sameSave)return "adopt";if(connected&&baseRevision===cloudRevision)return "continue";return "choose";}
export async function request(path,{method="GET",body}={}){
 const apiPath=gameApiPath(typeof window!=="undefined"?window.location.pathname:"/",path);
 const cloudWrite=(path==="/api/cloud-save"&&method==="PUT")||(path==="/api/cloud-save/resolve"&&method==="POST");
 const headers=body===undefined?{}:{"Content-Type":"application/json"};
 if(path==="/api/cloud-save"&&method==="GET")Object.assign(headers,(await loadConflictSummary()).cloudReadHeaders(path,method,browserStorage()));
 const response=await fetch(apiPath,{
  method,credentials:"same-origin",cache:"no-store",headers,
  body:body===undefined?undefined:JSON.stringify(cloudWrite?{...body,data:encodeSave(body.data)}:body)
 });
 const json=await response.json().catch(()=>({error:"Invalid server response."}));
 if(!response.ok){
  const err=new Error(json.error||"Request failed ("+response.status+").");
  err.status=response.status;err.conflict=json.conflict===true;err.blocked=json.blocked===true;throw err;
 }
 return json;
}
const ACCOUNT_BACKUP=id=>"primalbound-cloud-local-"+id;
const LOCAL_ACCOUNT_BACKUP_WARNING="Recovery copy was not confirmed.";
const DEVICE_SAVE_WARNING="Device save was not confirmed.";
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
 const [baseRevision,setBaseRevision]=useState(null);
 const [deviceLabel,setDeviceLabelState]=useState(()=>cleanDeviceLabel(browserStorage()?.getItem(DEVICE_LABEL_KEY))||"This browser");
 const [choiceNotice,setChoiceNotice]=useState("");
 const revision=useRef(null);
 const lastPayload=useRef("");
 const queue=useRef(null);
 const sending=useRef(false);
 const flushTask=useRef(null);
 const autosaveTimer=useRef(null);
 const restorePhase=useRef("idle");
 const connectedRef=useRef(false),campaignOwner=useRef(null);
 const currentUser=useRef(null);
 const loading=useRef(false);
 const deviceGuard=useRef(null);
 if(!deviceGuard.current||deviceGuard.current.key!==guestSaveKey){
  deviceGuard.current={key:guestSaveKey,guard:createDeviceSaveGuard(browserStorage(),guestSaveKey,()=>setDeviceSaveConflict(true))};
 }
 const saveGuard=deviceGuard.current.guard;

 function storeLocalAccountCopy(id=campaignOwner.current||user?.id,data=latestSave.current){
  if(!id)return false;
  const saved=saveLocalAccountCopy(browserStorage(),id,data);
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
 async function downloadRevisionBackup(backupRevision,archiveKind="checkpoint",archiveId=""){
  const {downloadCloudRevision}=await import("./cloudRevisionDownload.js");
  return downloadCloudRevision(backupRevision,{user,connected,archiveKind,archiveId,request,onUnauthorized:()=>{connectedRef.current=false;setConnected(false);setUser(null);currentUser.current=null;setCloudRecord(null);},setError});
 }
 function rememberBase(id,value){
  revision.current=value;setBaseRevision(value);
  if(id&&Number.isSafeInteger(value))try{browserStorage()?.setItem("primalbound-cloud-base-"+id,String(value));}catch{}
 }
 function holdCloudRecord(record){setCloudRecord(current=>{const previous=current||{};return {...previous,...record,devices:record.devices??previous.devices??[],deviceLabel:"deviceLabel"in record?record.deviceLabel??null:previous.deviceLabel??null};});}
 function activeLabel(){return cleanDeviceLabel(deviceLabel)||"This browser";}
 function changeDeviceLabel(value){
  setDeviceLabelState(value);
  const clean=cleanDeviceLabel(value);
  if(clean)try{browserStorage()?.setItem(DEVICE_LABEL_KEY,clean);}catch{}
 }
 function syncChoice(record=cloudRecord,candidate=save){const cloudExists=Boolean(record?.data);return cloudSyncDecision({baseRevision:revision.current,cloudRevision:record?.revision||0,sameSave:cloudExists&&!cloudLoadNeedsConfirmation(candidate,record.data),cloudExists,connected:connectedRef.current});}
 async function refreshRecord(){
  const result=await request("/api/cloud-save");
  holdCloudRecord(result);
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
    const stored=Number(browserStorage()?.getItem("primalbound-cloud-base-"+me.user.id));
    const base=Number.isSafeInteger(stored)&&stored>=0?stored:null;
    revision.current=base;setBaseRevision(base);
    await refreshRecord();
    if(!cancelled){await refreshHistory().catch(()=>setHistory([]));if(!cancelled)setOpen(true);}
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
   setDeviceSaveWarning(typeof deviceSaveRecovery.raw==="string"?"The previous device save is protected. Download its original bytes before continuing.":"Browser storage could not read your save. Autosaving is paused. Reload when storage returns.");
   return;
  }
  if(campaignOwner.current){
   setDeviceSaveWarning("");storeLocalAccountCopy();
  }else if(!connected){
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
  if(!user){if(campaignOwner.current)rememberCloudAccount(browserStorage(),campaignOwner.current);void readOfflineCopy().then(setOfflineAccountCopy);}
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
   const {prepareDeviceCampaignReplacement,deviceCampaignForReplacement}=await import("./accountCampaignRecovery.js");
   const device=deviceCampaignForReplacement(storage,guestSaveKey,campaignOwner.current,latestSave.current);
   const result=await restoreLocalAccountBackup(storage,{saveKey:guestSaveKey,accountBackupKey,savedAtKey:accountBackupKey+"-saved-at",currentSave:device,expectedAccountRaw,expectedDeviceRaw:saveGuard.expectedRaw(),beforeReplace:()=>prepareDeviceCampaignReplacement(storage,guestSaveKey,campaignOwner.current,latestSave.current)});
   if(!result)return false;
   const currentAccepted=saveGuard.acceptSave(result.restored);
   setDeviceSaveConflict(!currentAccepted);
   if(!currentAccepted)setError("The backup was restored, but a newer device save appeared in another tab immediately afterward. Download this tab's progress or reload the latest campaign.");
   campaignOwner.current=null;setSave(result.restored);setConnected(false);connectedRef.current=false;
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
   const storedBase=Number(browserStorage()?.getItem("primalbound-cloud-base-"+result.user.id));
   const base=Number.isSafeInteger(storedBase)&&storedBase>=0?storedBase:null;
   queue.current=null;revision.current=base;setBaseRevision(base);lastPayload.current="";setChoiceNotice("");
   const remote=await refreshRecord();
   setCloudRecord(remote);setOpen(true);setSync("idle");
   await refreshHistory().catch(()=>setHistory([]));
   return true;
  }catch(err){setError(err.message);return false;}
  finally{loading.current=false;}
 }
 function conflictContext(){
  return {user,cloudRecord,save,recovery:deviceSaveRecovery,restorePhase,revision,lastPayload,queue,connectedRef,campaignOwner,saveGuard,storage:browserStorage,label:activeLabel,latestSave:()=>latestSave.current,syncChoice,rememberBase,holdCloudRecord,refreshRecord,refreshHistory,storeLocalAccountCopy,request,setConnected,setSync,setChoiceNotice,setError,setOpen,setSave,setLastSynced,needsConfirmation:cloudLoadNeedsConfirmation,localBackupWarning:LOCAL_ACCOUNT_BACKUP_WARNING};
 }
 async function loadRemote(){
  const {loadCloudOnDevice}=await import("./cloudConflictClient.js");
  return loadCloudOnDevice(conflictContext());
 }
 async function uploadDevice(){
  const {uploadCurrentDevice}=await import("./cloudConflictClient.js");
  return uploadCurrentDevice(conflictContext());
 }
 async function resolveChoice(choice){
  const {applyConflictChoice}=await import("./cloudConflictClient.js");
  return applyConflictChoice(choice,conflictContext());
 }
 function flush(){
  if(flushTask.current)return flushTask.current;
  if(restorePhase.current==="restoring"||!connectedRef.current||!currentUser.current)return Promise.resolve(false);
  const task=import("./cloudSyncQueue.js").then(({flushCloudQueue})=>flushCloudQueue({
   queue,sending,connected:connectedRef,revision,lastPayload,currentUser,
   request:async(entry,version)=>{const {ensureDeviceId}=await loadConflictSummary();return request("/api/cloud-save",{method:"PUT",body:{revision:version,data:entry.data,deviceId:ensureDeviceId(browserStorage()),deviceLabel:activeLabel()}});},
   setSync,setError,setLastSynced,setCloudRecord:holdCloudRecord,setOpen,setConnected,setUser,refreshRecord,
   onSynced:value=>rememberBase(currentUser.current?.id,value),onConflict:()=>setOpen(true)
  }));
  const pending=task.finally(()=>{flushTask.current=null;});
  flushTask.current=pending;
  return pending;
 }
 useEffect(()=>{
  const timer=setInterval(()=>{if(queue.current&&connectedRef.current&&restorePhase.current==="idle")void flush()},15000);
  return ()=>clearInterval(timer);
 },[]);
 async function recoverRevision(restoreRevision,archiveKind="checkpoint",archiveId=""){
  if(!user||!connected||restorePhase.current!=="idle")return false;
  const found=history.find(h=>h.revision===restoreRevision&&(h.archiveKind||"checkpoint")===archiveKind);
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
     restoreCloud:()=>request("/api/cloud-save/restore",{method:"POST",body:{revision:revision.current,restoreRevision,archiveKind,archiveId,clientSaveVersion:SAVE_FORMAT_VERSION}})
   });
   if(!outcome.ok){
     if(outcome.value){const current=outcome.value;rememberBase(user.id,current.revision);holdCloudRecord({data:current.data,revision:current.revision,updatedAt:current.updatedAt});setLastSynced(current.updatedAt);await refreshHistory().catch(()=>{});}
    if(outcome.message){setError(outcome.message);setSync("error");}
    return false;
   }
   const result=outcome.value;
   const restored=restore(result.data);
   lastPayload.current=JSON.stringify(restored);
   rememberBase(user.id,result.revision);
   queue.current=null;
   setSave(restored);
   holdCloudRecord({data:restored,revision:result.revision,updatedAt:result.updatedAt});
   setLastSynced(result.updatedAt);setSync("saved");setOpen(false);
   await refreshHistory().catch(()=>{});
   return true;
  }catch(err){
   restorePhase.current="idle";
   setError(err.message);setSync(err.blocked?"saved":"error");
   if(err.status===409&&err.conflict&&!err.blocked){connectedRef.current=false;setConnected(false);await refreshRecord().catch(()=>{});}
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
  const {signOutAccountCampaign}=await import("./accountCampaignRecovery.js");
  return signOutAccountCampaign({connected,syncNow,queue,connectedRef,campaignOwner,storeLocalAccountCopy,request,storage:browserStorage(),guestSaveKey,saveGuard,setError,setUser,currentUser,setConnected,setCloudRecord,setHistory,revision,lastPayload,setSave,setSync,setOpen,setLocalBackupWarning,setDeviceSaveWarning,setDeviceSaveConflict});
 }
 async function commitDeviceSaveImport(restored){
  if(deviceSaveRecovery)throw new Error("Download or recover the unreadable device save before importing another save.");
  const {commitAccountDeviceImport}=await import("./accountCampaignRecovery.js");
  await commitAccountDeviceImport(browserStorage(),guestSaveKey,campaignOwner.current,latestSave.current,saveGuard,restored);
  if(!connectedRef.current)campaignOwner.current=null;
  setDeviceSaveConflict(false);return true;
 }
 function cloudSaveSettled(){return connectedRef.current&&restorePhase.current==="idle"&&!sending.current&&!queue.current&&!autosaveTimer.current&&lastPayload.current!==""&&lastPayload.current===JSON.stringify(latestSave.current);}
 function acceptServerSave(record){
  if(!currentUser.current||!Number.isInteger(record?.revision))return false;
  const restored=restore(record.data);clearTimeout(autosaveTimer.current);autosaveTimer.current=null;queue.current=null;lastPayload.current=JSON.stringify(restored);
  rememberBase(currentUser.current.id,record.revision);campaignOwner.current=currentUser.current.id;setSave(restored);
  holdCloudRecord({data:restored,revision:record.revision,updatedAt:record.updatedAt||null});setLastSynced(record.updatedAt||null);setSync("saved");connectedRef.current=true;setConnected(true);return true;
 }
 async function restorePreviousDeviceSave(expectedBackupRaw){
  if(deviceSaveRecovery)throw new Error("Download or recover the unreadable device save before restoring another campaign.");
  const {restorePreviousCampaign}=await import("./accountCampaignRecovery.js");
  await restorePreviousCampaign(browserStorage(),guestSaveKey,campaignOwner.current,latestSave.current,saveGuard,expectedBackupRaw);
  campaignOwner.current=null;setDeviceSaveConflict(false);return true;
 }
 const decision=user?syncChoice():null;
 return {availability,temporary,recoveryWindowDays,user,open,setOpen,cloudRecord,connected,sync,error,setError,lastSynced,history,localBackupWarning,deviceSaveWarning,deviceSaveConflict,offlineAccountCopy,offlineCopyRestored,
  decision,deviceLabel,setDeviceLabel:changeDeviceLabel,choiceNotice,devices:cloudRecord?.devices||[],
  submit,loadRemote,loadDeviceBackup,hasLocalAccountBackup,restoreOfflineAccountCopy,uploadDevice,resolveChoice,syncNow,logout,refreshHistory,refreshRecord,recoverRevision,downloadCloudBackup,downloadRevisionBackup,commitDeviceSaveImport,restorePreviousDeviceSave,acceptServerSave,cloudSaveSettled};
}
