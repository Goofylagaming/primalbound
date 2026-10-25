import React from "react";
import {Cloud,CloudOff,UserRound,ExternalLink} from "lucide-react";
import {CLOUD_PREVIEW_URL} from "./cloudAccounts.js";
import {cloudStatus} from "./cloudStatus.js";

export function AccountButton({cloud}){
 const status=cloudStatus(cloud);
 if(cloud.availability==="checking")return <span className="account-status">CLOUD CHECK…</span>;
 if(cloud.availability==="setup")return <span className="account-status" title="Database connection is not configured yet.">CLOUD SETUP PENDING</span>;
 if(cloud.availability==="external")return <details className="account-fallback">
  <summary className="account-launch" title="Cloud saving is not connected here. Open save options."><CloudOff size={15}/> DEVICE SAVE</summary>
  <div className="account-fallback-note" role="region" aria-label="Cloud save options"><strong>Cloud save not connected here</strong>
   <p>Cloud saving is unavailable on this page or could not be reached. This label does not confirm a cloud backup.</p>
   <p>Export a backup under <b>Legacy &amp; Saves</b> before moving to another game address. Browser saves do not transfer between websites automatically.</p>
   <a href={CLOUD_PREVIEW_URL} target="_blank" rel="noopener noreferrer">Open cloud game <ExternalLink size={13}/></a>
  </div>
 </details>;
 return <button className="account-launch" title={cloud.user?status.detail:undefined} onClick={()=>cloud.setOpen(true)}>
  {cloud.user?<><UserRound size={15}/> {cloud.user.username} <small>{status.badge}</small></>:<><Cloud size={16}/> PLAYER ACCOUNT</>}
 </button>;
}
