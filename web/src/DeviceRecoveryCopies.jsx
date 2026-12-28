import React,{useEffect,useState} from "react";
import {Download,RotateCcw} from "lucide-react";
import {listDeviceSaveRecoveryCopies,removeDeviceSaveRecoveryCopy} from "./deviceSaveArchives.js";
import {inspectGuestImportBackup} from "./guestImportRecovery.js";
import {listCloudRestoreCopies,removeCloudRestoreCopy} from "./cloudRestoreCopies.js";
import RecoveryCopyBrowser from "./RecoveryCopyBrowser.jsx";
import "./recoveryWorkspace.css";
import {restoreLocalAccountBackup} from "./localAccountRestore.js";

export default function DeviceRecoveryCopies({saveKey,currentSave,cloud,showEmpty=false}){
 const [copies,setCopies]=useState(()=>listDeviceSaveRecoveryCopies(browserStorage(),saveKey));
 const [previousImport,setPreviousImport]=useState(()=>inspectGuestImportBackup(browserStorage(),saveKey));
 const [cloudCopies,setCloudCopies]=useState(()=>listCloudRestoreCopies(browserStorage()));
 const [downloadedKeys,setDownloadedKeys]=useState(()=>new Map());
 const [downloadedCloudKeys,setDownloadedCloudKeys]=useState(()=>new Map());
 const [workspace,setWorkspace]=useState(()=>previousImport?'previous':copies.length?'device':'cloud');
 const [status,setStatus]=useState("");
 const [previousStatus,setPreviousStatus]=useState("");
 const [cloudStatus,setCloudStatus]=useState("");
 useEffect(()=>{
  const refresh=()=>setCloudCopies(listCloudRestoreCopies(browserStorage()));
  window.addEventListener("primalbound:cloud-recovery-copy-saved",refresh);
  return ()=>window.removeEventListener("primalbound:cloud-recovery-copy-saved",refresh);
 },[]);
 if(!copies.length&&!previousImport&&!cloudCopies.length)return showEmpty?<section className="save-tools panel"><h3>NO OLDER COPIES</h3><p>This browser has no older copies of your game. You can download a backup from Backups &amp; import.</p></section>:null;
 function downloadPreviousImport(){
  if(typeof previousImport?.raw!=="string")return;
  const blob=new Blob([previousImport.raw],{type:"application/json;charset=utf-8"});
  const url=URL.createObjectURL(blob),anchor=document.createElement("a");
  anchor.href=url;anchor.download="primalbound-before-last-replacement.json";anchor.click();URL.revokeObjectURL(url);
  setPreviousStatus("Your earlier save was downloaded.");
 }
 async function restorePreviousImport(){
  if(!previousImport?.valid)return;
  if(!window.confirm("Go back to the save you had before the last change? The save you are playing now is kept as a copy. Your cloud save will not change. To put this save in the cloud, open Account afterwards."))return;
  try{
   await cloud.restorePreviousDeviceSave(previousImport.raw);
   window.location.reload();
  }catch(error){setPreviousStatus(error.message||"Your earlier save could not be loaded.");}
 }
 function downloadCopy(copy,index){
  const blob=new Blob([copy.raw],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),anchor=document.createElement("a");
  anchor.href=url;anchor.download="primalbound-device-recovery-"+(index+1)+(copy.format?".json":".txt");anchor.click();URL.revokeObjectURL(url);
  setDownloadedKeys(previous=>new Map(previous).set(copy.key,copy.raw));
  setStatus("Copy downloaded. You can now remove it from this browser if you like.");
 }
 function removeCopy(copy,index){
  if(downloadedKeys.get(copy.key)!==copy.raw)return;
  if(!window.confirm("Remove copy "+(index+1)+" from this browser? You cannot undo this, so keep the downloaded file somewhere safe."))return;
  const result=removeDeviceSaveRecoveryCopy(browserStorage(),saveKey,copy);
  if(result.ok){
   setCopies(previous=>previous.filter(entry=>entry.key!==copy.key));
   setDownloadedKeys(previous=>{const next=new Map(previous);next.delete(copy.key);return next;});
   setStatus("Copy removed. The game you are playing has not changed.");
  }else setStatus(result.reason==="changed"?"This copy changed, so it was not removed. Refresh the page and look again.":"We could not tell if the copy was removed. Refresh the page and look again.");
 }
 function downloadCloudCopy(copy,index){
  if(typeof copy?.raw!=="string")return;
  const blob=new Blob([copy.raw],{type:"application/json;charset=utf-8"});
  const url=URL.createObjectURL(blob),anchor=document.createElement("a");
  anchor.href=url;anchor.download="primalbound-before-cloud-restore-"+(index+1)+".json";anchor.click();URL.revokeObjectURL(url);
  setDownloadedCloudKeys(previous=>new Map(previous).set(copy.key,copy.raw));
  setCloudStatus("Copy downloaded. You can now remove it from this browser if you like.");
 }
 async function restoreCloudCopy(copy){
  if(!copy.valid)return;
  try{
   const result=await restoreLocalAccountBackup(browserStorage(),{saveKey,accountBackupKey:copy.key,savedAtKey:copy.savedAtKey,currentSave,expectedAccountRaw:copy.raw});
   if(result)window.location.reload();
  }catch(error){setCloudStatus(error.message||"This copy could not be loaded safely.");}
 }
 function removeCloudCopy(copy,index){
  if(downloadedCloudKeys.get(copy.key)!==copy.raw)return;
  if(!window.confirm("Remove copy "+(index+1)+" from this browser? You cannot undo this, so keep the downloaded file somewhere safe."))return;
  const result=removeCloudRestoreCopy(browserStorage(),copy);
  if(result.ok){
   setCloudCopies(previous=>previous.filter(entry=>entry.key!==copy.key));
   setDownloadedCloudKeys(previous=>{const next=new Map(previous);next.delete(copy.key);return next;});
   setCloudStatus("Copy removed. The game you are playing and your cloud save have not changed.");
  }else setCloudStatus(result.reason==="changed"?"This copy changed, so it was not removed. Refresh the page and look again.":"We could not tell if the copy was removed. Refresh the page and look again.");
 }
 return <div className="rw-page"><nav className="rw-groups" aria-label="Recovery archive groups">{[['previous','Before the last change',previousImport?(typeof previousImport.raw==='string'?1:'Cannot read'):0],['device','From this device',copies.length],['cloud','From your account',cloudCopies.length]].map(([id,label,count])=><button type="button" key={id} aria-pressed={workspace===id} onClick={()=>setWorkspace(id)}>{label} · {count}</button>)}</nav>
  <div hidden={workspace!=='previous'}>{!previousImport&&<p>There is no earlier save here.</p>}{previousImport&&<section className="save-tools panel" aria-labelledby="previous-import-save-title">
   <h3 id="previous-import-save-title">{typeof previousImport.raw==='string'?'YOUR SAVE BEFORE THE LAST CHANGE':'YOUR EARLIER SAVE COULD NOT BE READ'}</h3>
   {previousImport.valid?<><p>Stage {previousImport.summary.stage} · {previousImport.summary.dinosaurs} dinosaurs · {Number(previousImport.summary.bones).toLocaleString()} Bones. Load this to undo your last import or change of save. The save you are playing now is kept as a copy.</p>
    <button type="button" onClick={restorePreviousImport}><RotateCcw size={16}/> GO BACK TO THIS SAVE</button>
   </>:<p role="status">{typeof previousImport.raw==='string'?'There is a copy here, but it does not look like a Primalbound save, so it cannot be loaded.':'This browser would not let the game read its saved data. Check your browser settings, then refresh the page.'} {previousImport.error}</p>}
   {typeof previousImport.raw==="string"&&<button type="button" onClick={downloadPreviousImport}><Download size={16}/> DOWNLOAD THIS COPY</button>}
   {previousStatus&&<p role="status" aria-live="polite">{previousStatus}</p>}
  </section>}
  </div><div hidden={workspace!=='device'}>{!copies.length&&<p>There are no copies from this device.</p>}{copies.length>0&&<section className="save-tools panel" aria-labelledby="device-recovery-copies-title">
   <h3 id="device-recovery-copies-title">COPIES FROM THIS DEVICE</h3>
   <p>These are copies of older saves from this device. Download a copy before you remove it. Removing one does not change the game you are playing.</p>
   <RecoveryCopyBrowser copies={copies} kind="Device" renderSelected={(copy,index)=><React.Fragment key={copy.key}>
    {copy.format&&<p>This is your save from before a game update.</p>}
    <button type="button" onClick={()=>downloadCopy(copy,index)}><Download size={16}/> DOWNLOAD COPY {index+1}</button>
    <button type="button" className="restart" disabled={downloadedKeys.get(copy.key)!==copy.raw} onClick={()=>removeCopy(copy,index)}>REMOVE COPY {index+1} FROM THIS BROWSER</button>
   </React.Fragment>}/>
   {status&&<p role="status" aria-live="polite">{status}</p>}
  </section>}
  </div><div hidden={workspace!=='cloud'}>{!cloudCopies.length&&<p>There are no copies from your account.</p>}{cloudCopies.length>0&&<section className="save-tools panel" aria-labelledby="cloud-recovery-copies-title">
   <h3 id="cloud-recovery-copies-title">COPIES FROM YOUR ACCOUNT</h3>
   <p>When you switch to a different save, the old one is kept here. Loading a copy only changes this device, not your cloud save. Download a copy before you remove it.</p>
   <RecoveryCopyBrowser copies={cloudCopies} kind="Account" renderSelected={(copy,index)=><div className="cloud-recovery-copy" key={copy.key}>
    {copy.valid?<p><b>Stage {Math.max(1,copy.summary.stage-1)}</b> · {copy.summary.dinosaurs} dinosaurs · {Number(copy.summary.bones).toLocaleString()} Bones · {copy.savedAt?new Date(copy.savedAt).toLocaleString("en-AU"):"Date not known"}</p>:<p role="status">This does not look like a Primalbound save, so it cannot be loaded.</p>}
    <button type="button" onClick={()=>downloadCloudCopy(copy,index)}><Download size={16}/> DOWNLOAD COPY {index+1}</button>
    {copy.valid&&<button type="button" onClick={()=>restoreCloudCopy(copy)}><RotateCcw size={16}/> LOAD ON THIS DEVICE</button>}
    <button type="button" className="restart" disabled={downloadedCloudKeys.get(copy.key)!==copy.raw} onClick={()=>removeCloudCopy(copy,index)}>REMOVE COPY {index+1} FROM THIS BROWSER</button>
   </div>}/>
   {cloudStatus&&<p role="status" aria-live="polite">{cloudStatus}</p>}
  </section>}
 </div></div>;
}

function browserStorage(){try{return globalThis.localStorage}catch{return null}}
