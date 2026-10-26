import React from "react";
import {Cloud,CloudOff,UserRound,ExternalLink,AlertTriangle} from "lucide-react";
import {CLOUD_PREVIEW_URL} from "./cloudAccounts.js";
import {cloudStatus} from "./cloudStatus.js";

export function AccountButton({cloud}){
 const status=cloudStatus(cloud);
 if(cloud.availability==="checking")return <span className="account-status">CLOUD CHECK…</span>;
 if(cloud.availability==="setup"&&!cloud.offlineAccountCopy)return <span className="account-status" title="Database connection is not configured yet.">CLOUD SETUP PENDING</span>;
 if(cloud.availability==="external"||cloud.availability==="setup")return <details className="account-fallback">
  <summary className="account-launch" title="Cloud saving is not connected here. Open save options."><CloudOff size={15}/> DEVICE SAVE</summary>
  <div className="account-fallback-note" role="region" aria-label="Cloud save options"><strong>{cloud.availability==="setup"?"Cloud account setup is pending":"Cloud save not connected here"}</strong>
   <p>Cloud saving is unavailable on this page or could not be reached. This label does not confirm a cloud backup.</p>
   {cloud.offlineCopyRestored?<p role="status">The saved account copy is loaded on this device. It has not been uploaded to the cloud.</p>:cloud.offlineAccountCopy&&<>
    <p>A local account copy is available: stage {cloud.offlineAccountCopy.summary.stage}, {cloud.offlineAccountCopy.summary.dinosaurs} dinosaurs.{cloud.offlineAccountCopy.savedAt?` Saved ${new Date(cloud.offlineAccountCopy.savedAt).toLocaleString()}.`:""}</p>
    {cloud.offlineAccountCopy.warning&&<p>{cloud.offlineAccountCopy.warning}</p>}
    <button className="account-fallback-recovery" onClick={()=>cloud.restoreOfflineAccountCopy()}>LOAD LOCAL ACCOUNT COPY</button>
   </>}
   {cloud.error&&<p role="alert">{cloud.error}</p>}
   <p>Export a backup under <b>Legacy &amp; Saves</b> before moving to another game address. Browser saves do not transfer between websites automatically.</p>
   <a href={CLOUD_PREVIEW_URL} target="_blank" rel="noopener noreferrer">Open cloud game <ExternalLink size={13}/></a>
  </div>
 </details>;
 return <button className="account-launch" title={cloud.localBackupWarning?status.detail+". "+cloud.localBackupWarning:(cloud.user?status.detail:undefined)} aria-label={cloud.localBackupWarning?"Player account. "+status.detail+". "+cloud.localBackupWarning:undefined} onClick={()=>cloud.setOpen(true)}>
  {cloud.user?<><UserRound size={15}/> {cloud.user.username} <small>{status.badge}</small>{cloud.localBackupWarning&&<><AlertTriangle size={14}/><small className="account-backup-warning">BACKUP</small></>}</>:<><Cloud size={16}/> PLAYER ACCOUNT</>}
 </button>;
}
