import {createPortal} from "react-dom";
import React,{lazy,useState,useRef,useEffect} from "react";
import {Cloud,CloudOff,UserRound,AlertTriangle,X} from "lucide-react";
import ActivityBoundary from "./ActivityBoundary.jsx";
const DeviceSaveOptions=lazy(()=>import("./DeviceSaveOptions.jsx"));
import {cloudStatus} from "./cloudStatus.js";
import PendingGrantNotice from "./PendingGrantNotice.jsx";

export function AccountButton({cloud,onExportDevice}){
 const [optionsOpen,setOptionsOpen]=useState(false),dialog=useRef(null),[header,setHeader]=useState(null);
 useEffect(()=>{setHeader(document.querySelector(".op-top"));},[]);
 const fallback=cloud.availability==='external'||cloud.availability==='setup';
 useEffect(()=>{
  if(!optionsOpen||!fallback)return;
  const previous=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow='hidden';
  const controls=()=>[...dialog.current.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')].filter(el=>el.getClientRects().length);
  (controls()[0]||dialog.current).focus();
  const key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setOptionsOpen(false);}else if(event.key==='Tab'){const items=controls(),first=items[0],last=items.at(-1);if(!dialog.current.contains(document.activeElement)||document.activeElement===dialog.current){event.preventDefault();(event.shiftKey?last:first)?.focus();}else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};
  document.addEventListener('keydown',key,true);return()=>{document.removeEventListener('keydown',key,true);document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[optionsOpen,fallback]);
 const status=cloudStatus(cloud);
 const conflictWarning=cloud.deviceSaveConflict?"A newer device save was found in another tab. This tab paused saving to protect it.":"";
 const recoveryWarnings=[cloud.localBackupWarning,cloud.deviceSaveWarning,conflictWarning].filter(Boolean);
 const recoveryWarning=recoveryWarnings.join(" ");
 const warningBadge=cloud.deviceSaveConflict?"SAVE CONFLICT":cloud.localBackupWarning&&cloud.deviceSaveWarning?"SAVE WARNINGS":cloud.localBackupWarning?"BACKUP":"DEVICE SAVE";
 if(cloud.availability==="checking")return <span className="account-status" role={recoveryWarning?"alert":undefined} title={recoveryWarning||undefined}>{recoveryWarning?"SAVE STORAGE ISSUE":"CLOUD CHECK…"}</span>;
 if(fallback)return <><button type="button" className="account-launch" title={recoveryWarning||"Open device backups and local account recovery"} onClick={()=>setOptionsOpen(true)}><CloudOff size={15}/> DEVICE SAVE{recoveryWarning&&<><AlertTriangle size={14}/><small className="account-backup-warning">WARNING</small></>}</button>
  {optionsOpen&&createPortal(<div className="account-overlay" role="presentation" onClick={()=>setOptionsOpen(false)}><section ref={dialog} tabIndex={-1} className="account-modal" role="dialog" aria-modal="true" aria-label="Device save options" onClick={e=>e.stopPropagation()}><header><div><CloudOff size={21}/><strong>DEVICE SAVE OPTIONS</strong></div><button type="button" aria-label="Close save options" onClick={()=>setOptionsOpen(false)}><X size={21}/></button></header><ActivityBoundary label="save options" onHome={()=>setOptionsOpen(false)} homeLabel="Close save options" onExport={onExportDevice}><DeviceSaveOptions cloud={cloud} onExportDevice={onExportDevice}/></ActivityBoundary></section></div>,document.body)}
 </>;
 const notice=cloud.user&&header?createPortal(<PendingGrantNotice cloud={cloud}/>,header):null;
 return <>{notice}<button className="account-launch" title={recoveryWarning?status.detail+". "+recoveryWarning:(cloud.user?status.detail:undefined)} aria-label={recoveryWarning?("Player account. "+(cloud.user?status.detail+". ":"")+recoveryWarning):undefined} onClick={()=>cloud.setOpen(true)}>
  {cloud.user?<><UserRound size={15}/> {cloud.user.username} <small>{status.badge}</small>{recoveryWarning&&<><AlertTriangle size={14}/><small className="account-backup-warning">{warningBadge}</small></>}</>:<><Cloud size={16}/> PLAYER ACCOUNT{recoveryWarning&&<><AlertTriangle size={14}/><small className="account-backup-warning">{warningBadge}</small></>}</>}
 </button></>;
}

// The header loads both of its buttons together.
export {default as HelpButton} from './HelpButton.jsx';
