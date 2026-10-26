import React from "react";
import {Cloud,CloudOff,UserRound,ExternalLink,AlertTriangle} from "lucide-react";
import {CLOUD_PREVIEW_URL} from "./cloudAccounts.js";
import {cloudStatus} from "./cloudStatus.js";

export function AccountButton({cloud,onExportDevice}){
 const status=cloudStatus(cloud);
 const conflictWarning=cloud.deviceSaveConflict?"A newer device save was found in another tab. This tab paused saving to protect it.":"";
 const recoveryWarnings=[cloud.localBackupWarning,cloud.deviceSaveWarning,conflictWarning].filter(Boolean);
 const recoveryWarning=recoveryWarnings.join(" ");
 const warningBadge=cloud.deviceSaveConflict?"SAVE CONFLICT":cloud.localBackupWarning&&cloud.deviceSaveWarning?"SAVE WARNINGS":cloud.localBackupWarning?"BACKUP":"DEVICE SAVE";
 if(cloud.availability==="checking")return <span className="account-status" role={recoveryWarning?"alert":undefined} title={recoveryWarning||undefined}>{recoveryWarning?"SAVE STORAGE ISSUE":"CLOUD CHECK…"}</span>;
 if(cloud.availability==="setup"&&!cloud.offlineAccountCopy)return <span className="account-status" role={recoveryWarning?"alert":undefined} title={recoveryWarning||"Database connection is not configured yet."}>{recoveryWarning?"SAVE STORAGE ISSUE":"CLOUD SETUP PENDING"}</span>;
 if(cloud.availability==="external"||cloud.availability==="setup")return <details className="account-fallback">
  <summary className="account-launch" title={recoveryWarning||"Cloud saving is not connected here. Open save options."}><CloudOff size={15}/> DEVICE SAVE{recoveryWarning&&<><AlertTriangle size={14}/><small className="account-backup-warning">WARNING</small></>}</summary>
  <div className="account-fallback-note" role="region" aria-label="Cloud save options"><strong>{cloud.availability==="setup"?"Cloud account setup is pending":"Cloud save not connected here"}</strong>
   <p>Cloud saving is unavailable on this page or could not be reached. This label does not confirm a cloud backup.</p>
   {cloud.offlineCopyRestored?<p role="status">The saved account copy is loaded on this device. It has not been uploaded to the cloud.</p>:cloud.offlineAccountCopy&&<>
    <p>A local account copy is available: stage {cloud.offlineAccountCopy.summary.stage}, {cloud.offlineAccountCopy.summary.dinosaurs} dinosaurs.{cloud.offlineAccountCopy.savedAt?` Saved ${new Date(cloud.offlineAccountCopy.savedAt).toLocaleString()}.`:""}</p>
    {cloud.offlineAccountCopy.warning&&<p>{cloud.offlineAccountCopy.warning}</p>}
    <button className="account-fallback-recovery" onClick={()=>cloud.restoreOfflineAccountCopy()}>LOAD LOCAL ACCOUNT COPY</button>
   </>}
   {cloud.localBackupWarning&&<p role="alert">{cloud.localBackupWarning}</p>}
   {cloud.deviceSaveWarning&&<p role="alert">{cloud.deviceSaveWarning}</p>}
   {cloud.deviceSaveConflict&&<><p role="alert">{conflictWarning} Download this tab's progress if you want to keep it, then reload the latest campaign.</p><button className="account-fallback-recovery" onClick={()=>onExportDevice?.()}>DOWNLOAD THIS TAB'S PROGRESS</button><button className="account-fallback-recovery" onClick={()=>{if(window.confirm("Reload the newest saved campaign? Unsaved progress in this tab will be lost. Download this tab's progress first if you want to keep it."))window.location.reload();}}>RELOAD LATEST SAVE</button></>}
   {cloud.error&&<p role="alert">{cloud.error}</p>}
   <p>Export a backup under <b>Legacy &amp; Saves</b> before moving to another game address. Browser saves do not transfer between websites automatically.</p>
   <a href={CLOUD_PREVIEW_URL} target="_blank" rel="noopener noreferrer">Open cloud game <ExternalLink size={13}/></a>
  </div>
 </details>;
 return <button className="account-launch" title={recoveryWarning?status.detail+". "+recoveryWarning:(cloud.user?status.detail:undefined)} aria-label={recoveryWarning?("Player account. "+(cloud.user?status.detail+". ":"")+recoveryWarning):undefined} onClick={()=>cloud.setOpen(true)}>
  {cloud.user?<><UserRound size={15}/> {cloud.user.username} <small>{status.badge}</small>{recoveryWarning&&<><AlertTriangle size={14}/><small className="account-backup-warning">{warningBadge}</small></>}</>:<><Cloud size={16}/> PLAYER ACCOUNT{recoveryWarning&&<><AlertTriangle size={14}/><small className="account-backup-warning">{warningBadge}</small></>}</>}
 </button>;
}
