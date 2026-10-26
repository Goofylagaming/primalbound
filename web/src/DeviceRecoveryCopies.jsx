import React,{useEffect,useState} from "react";
import {Download,RotateCcw} from "lucide-react";
import {listDeviceSaveRecoveryCopies,removeDeviceSaveRecoveryCopy,listImportRecoveryCopies} from "./deviceSaveArchives.js";
import {inspectGuestImportBackup,restoreGuestImportBackup} from "./guestImportRecovery.js";
import {listCloudRestoreCopies,removeCloudRestoreCopy} from "./cloudRestoreCopies.js";
import {restoreLocalAccountBackup} from "./localAccountRestore.js";

export default function DeviceRecoveryCopies({saveKey,currentSave}){
 const [copies,setCopies]=useState(()=>listDeviceSaveRecoveryCopies(browserStorage(),saveKey));
 const [importCopies]=useState(()=>listImportRecoveryCopies(browserStorage(),saveKey));
 const [previousImport,setPreviousImport]=useState(()=>inspectGuestImportBackup(browserStorage(),saveKey));
 const [cloudCopies,setCloudCopies]=useState(()=>listCloudRestoreCopies(browserStorage()));
 const [downloadedKeys,setDownloadedKeys]=useState(()=>new Set());
 const [downloadedCloudKeys,setDownloadedCloudKeys]=useState(()=>new Set());
 const [status,setStatus]=useState("");
 const [previousStatus,setPreviousStatus]=useState("");
 const [cloudStatus,setCloudStatus]=useState("");
 useEffect(()=>{
  const refresh=()=>setCloudCopies(listCloudRestoreCopies(browserStorage()));
  window.addEventListener("primalbound:cloud-recovery-copy-saved",refresh);
  return ()=>window.removeEventListener("primalbound:cloud-recovery-copy-saved",refresh);
 },[]);
 if(!copies.length&&!previousImport&&!cloudCopies.length&&!importCopies.length)return null;
 function downloadImportArchive(copy){
  if(browserStorage()?.getItem(copy.key)!==copy.raw){setStatus("This recovery copy changed. Reload before downloading it.");return;}
  const url=URL.createObjectURL(new Blob([copy.raw],{type:"application/json;charset=utf-8"})),anchor=document.createElement("a");
  anchor.href=url;anchor.download="primalbound-import-original-"+copy.key.slice(-12)+".json";anchor.click();URL.revokeObjectURL(url);
 }
 function downloadPreviousImport(){
  if(typeof previousImport?.raw!=="string")return;
  const blob=new Blob([previousImport.raw],{type:"application/json;charset=utf-8"});
  const url=URL.createObjectURL(blob),anchor=document.createElement("a");
  anchor.href=url;anchor.download="primalbound-before-last-replacement.json";anchor.click();URL.revokeObjectURL(url);
  setPreviousStatus("Previous-save backup downloaded.");
 }
 function restorePreviousImport(){
  if(!previousImport?.valid)return;
  if(!window.confirm("Restore this device to the valid save kept before the last replacement? Your current campaign will be kept as the new recovery copy. This recovery will not change your cloud save. If you want the recovered campaign in the cloud, upload it from Account after reloading."))return;
  try{
   restoreGuestImportBackup(browserStorage(),saveKey,previousImport.raw);
   window.location.reload();
  }catch(error){setPreviousStatus(error.message||"The previous save could not be restored.");}
 }
 function downloadCopy(copy,index){
  const blob=new Blob([copy.raw],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),anchor=document.createElement("a");
  anchor.href=url;anchor.download="primalbound-device-recovery-"+(index+1)+".txt";anchor.click();URL.revokeObjectURL(url);
  setDownloadedKeys(previous=>new Set(previous).add(copy.key));
  setStatus("Recovery copy downloaded. You may remove its browser copy after confirming.");
 }
 function removeCopy(copy,index){
  if(!downloadedKeys.has(copy.key))return;
  if(!window.confirm("Remove recovery copy "+(index+1)+" from this browser? Keep the downloaded file somewhere safe; this browser copy cannot be restored after deletion."))return;
  const result=removeDeviceSaveRecoveryCopy(browserStorage(),saveKey,copy);
  if(result.ok){
   setCopies(previous=>previous.filter(entry=>entry.key!==copy.key));
   setDownloadedKeys(previous=>{const next=new Set(previous);next.delete(copy.key);return next;});
   setStatus("Recovery copy removed from this browser. Your active campaign was not changed.");
  }else setStatus(result.reason==="changed"?"This browser copy changed, so it was not removed. Reload this page to review the current copy.":"The browser could not confirm removal. Reload this page to check the recovery copy.");
 }
 function downloadCloudCopy(copy,index){
  if(typeof copy?.raw!=="string")return;
  const blob=new Blob([copy.raw],{type:"application/json;charset=utf-8"});
  const url=URL.createObjectURL(blob),anchor=document.createElement("a");
  anchor.href=url;anchor.download="primalbound-before-cloud-restore-"+(index+1)+".json";anchor.click();URL.revokeObjectURL(url);
  setDownloadedCloudKeys(previous=>new Set(previous).add(copy.key));
  setCloudStatus("Recovery copy downloaded. You may remove its browser copy after confirming.");
 }
 async function restoreCloudCopy(copy){
  if(!copy.valid)return;
  try{
   const result=await restoreLocalAccountBackup(browserStorage(),{saveKey,accountBackupKey:copy.key,savedAtKey:copy.savedAtKey,currentSave,expectedAccountRaw:copy.raw});
   if(result)window.location.reload();
  }catch(error){setCloudStatus(error.message||"The local recovery copy could not be restored safely.");}
 }
 function removeCloudCopy(copy,index){
  if(!downloadedCloudKeys.has(copy.key))return;
  if(!window.confirm("Remove cloud recovery copy "+(index+1)+" from this browser? Keep the downloaded JSON file somewhere safe; this browser copy cannot be restored after deletion."))return;
  const result=removeCloudRestoreCopy(browserStorage(),copy);
  if(result.ok){
   setCloudCopies(previous=>previous.filter(entry=>entry.key!==copy.key));
   setDownloadedCloudKeys(previous=>{const next=new Set(previous);next.delete(copy.key);return next;});
   setCloudStatus("Recovery copy removed from this browser. Your campaign and cloud save were not changed.");
  }else setCloudStatus(result.reason==="changed"?"This recovery copy changed, so it was not removed. Reload Legacy & Saves to review it.":"The browser could not confirm removal. Reload Legacy & Saves to check the copy.");
 }
 return <>
  {importCopies.length>0&&<section className="save-tools panel" aria-labelledby="import-originals-title">
   <h3 id="import-originals-title">ORIGINAL IMPORT RECOVERY COPIES</h3>
   <p>Original imported files and displaced saves are retained unchanged. Download these copies somewhere safe before moving devices or clearing browser storage.</p>
   {importCopies.map((copy,index)=><button type="button" key={copy.key} onClick={()=>downloadImportArchive(copy)}><Download size={16}/> DOWNLOAD ORIGINAL COPY {index+1}</button>)}
   {status&&<p role="status">{status}</p>}
  </section>}
  {previousImport&&<section className="save-tools panel" aria-labelledby="previous-import-save-title">
   <h3 id="previous-import-save-title">PREVIOUS SAVE BEFORE LAST REPLACEMENT</h3>
   {previousImport.valid?<><p>Stage {previousImport.summary.stage} · {previousImport.summary.dinosaurs} dinosaurs · {Number(previousImport.summary.bones).toLocaleString()} Bones. Restore this save to undo the last import or local account recovery. Your current campaign will be kept as the latest recovery copy.</p>
    <button type="button" onClick={restorePreviousImport}><RotateCcw size={16}/> RESTORE PREVIOUS SAVE</button>
   </>:<p role="status">A previous-save copy exists, but it cannot be recognized as a game save and will not be restored. {previousImport.error}</p>}
   {typeof previousImport.raw==="string"&&<button type="button" onClick={downloadPreviousImport}><Download size={16}/> DOWNLOAD PREVIOUS-SAVE COPY</button>}
   {previousStatus&&<p role="status" aria-live="polite">{previousStatus}</p>}
  </section>}
  {copies.length>0&&<section className="save-tools panel" aria-labelledby="device-recovery-copies-title">
   <h3 id="device-recovery-copies-title">SAVED DEVICE RECOVERY COPIES</h3>
   <p>Download an original before removing its browser copy. Removing a recovery copy does not change your active campaign.</p>
   {copies.map((copy,index)=><React.Fragment key={copy.key}>
    <button type="button" onClick={()=>downloadCopy(copy,index)}><Download size={16}/> DOWNLOAD RECOVERY COPY {index+1}</button>
    <button type="button" className="restart" disabled={!downloadedKeys.has(copy.key)} onClick={()=>removeCopy(copy,index)}>REMOVE COPY {index+1} FROM THIS BROWSER</button>
   </React.Fragment>)}
   {status&&<p role="status" aria-live="polite">{status}</p>}
  </section>}
  {cloudCopies.length>0&&<section className="save-tools panel" aria-labelledby="cloud-recovery-copies-title">
   <h3 id="cloud-recovery-copies-title">CAMPAIGNS SAVED BEFORE CLOUD RESTORE</h3>
   <p>Before restoring an earlier cloud revision, this browser keeps a copy of your current campaign here. Restore it to this device only; this does not change cloud progress. Download a copy before removing it from this browser.</p>
   {cloudCopies.map((copy,index)=><div className="cloud-recovery-copy" key={copy.key}>
    {copy.valid?<p><b>Stage {Math.max(1,copy.summary.stage-1)}</b> · {copy.summary.dinosaurs} dinosaurs · {Number(copy.summary.bones).toLocaleString()} Bones · {copy.savedAt?new Date(copy.savedAt).toLocaleString("en-AU"):"Saved before cloud restore"}</p>:<p role="status">A local cloud-recovery copy is not recognized as a Primalbound save. It will not be restored.</p>}
    <button type="button" onClick={()=>downloadCloudCopy(copy,index)}><Download size={16}/> DOWNLOAD COPY {index+1}</button>
    {copy.valid&&<button type="button" onClick={()=>restoreCloudCopy(copy)}><RotateCcw size={16}/> RESTORE TO THIS DEVICE</button>}
    <button type="button" className="restart" disabled={!downloadedCloudKeys.has(copy.key)} onClick={()=>removeCloudCopy(copy,index)}>REMOVE COPY {index+1} FROM THIS BROWSER</button>
   </div>)}
   {cloudStatus&&<p role="status" aria-live="polite">{cloudStatus}</p>}
  </section>}
 </>;
}

function browserStorage(){try{return globalThis.localStorage}catch{return null}}
