import React,{useState} from "react";
import {Download,RotateCcw} from "lucide-react";
import {listDeviceSaveRecoveryCopies,removeDeviceSaveRecoveryCopy} from "./deviceSaveArchives.js";
import {inspectGuestImportBackup,restoreGuestImportBackup} from "./guestImportRecovery.js";

export default function DeviceRecoveryCopies({saveKey}){
 const [copies,setCopies]=useState(()=>listDeviceSaveRecoveryCopies(browserStorage(),saveKey));
 const [previousImport,setPreviousImport]=useState(()=>inspectGuestImportBackup(browserStorage(),saveKey));
 const [downloadedKeys,setDownloadedKeys]=useState(()=>new Set());
 const [status,setStatus]=useState("");
 const [previousStatus,setPreviousStatus]=useState("");
 if(!copies.length&&!previousImport)return null;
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
 return <>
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
 </>;
}

function browserStorage(){try{return globalThis.localStorage}catch{return null}}
