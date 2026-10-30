import React,{useState,useRef} from 'react';
import {Download,ExternalLink,RefreshCw} from 'lucide-react';
import {CLOUD_PREVIEW_URL} from './cloudAccounts.js';
import {money} from './game.js';
import './accountWorkspace.css';
export default function DeviceSaveOptions({cloud,onExportDevice}){
 const [view,setView]=useState('device'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(''),lock=useRef(false);
 async function action(callback){if(lock.current)return;lock.current=true;setBusy(true);setNotice('');setError('');try{await callback();}catch(e){setError(e.message||'This action could not be completed. Your saved copies were not cleared.');}finally{lock.current=false;setBusy(false);}}
 function download(){return action(async()=>{const filename=await onExportDevice?.();if(filename)setNotice('Downloaded '+filename+'. This exports the campaign currently open in this tab; it does not upload a cloud save.');});}
 return <div className="account-content device-save-options">
  <h2>{cloud.availability==='setup'?'Cloud account setup is pending':'Cloud save not connected here'}</h2><p>Cloud saving is unavailable on this page or could not be reached. DEVICE SAVE does not confirm a cloud backup.</p>
  {cloud.localBackupWarning&&<p className="account-warning" role="alert">{cloud.localBackupWarning}</p>}
  {cloud.deviceSaveWarning&&<p className="account-warning" role="alert">{cloud.deviceSaveWarning}</p>}
  {cloud.deviceSaveConflict&&<div className="account-warning" role="alert"><p>A newer device save was found in another tab. This tab paused saving to protect it. Download this tab's progress before reloading if you want to keep it.</p></div>}
  {cloud.error&&<p role="alert">{cloud.error}</p>}{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  <nav className="aw-workspaces" aria-label="Device save workspaces">{[['device','Device backups'],['account','Local account recovery']].map(([id,label])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</nav>
  <section hidden={view!=='device'}><h3>Keep a downloadable copy</h3><p>Download the campaign currently open in this tab. Import its JSON file from Legacy &amp; Saves when needed. Browser saves do not move automatically between game addresses.</p><button type="button" className="account-local-recovery" disabled={busy} onClick={download}><Download size={16}/>{cloud.deviceSaveConflict?"DOWNLOAD THIS TAB'S PROGRESS":"DOWNLOAD CURRENT DEVICE SAVE"}</button><p>Earlier device originals and account recovery copies are available under Legacy &amp; Saves → Recovery copies.</p>
   {cloud.deviceSaveConflict&&<button type="button" className="account-local-recovery" disabled={busy} onClick={()=>{if(window.confirm("Reload the newest saved campaign? Unsaved progress in this tab will be lost. Download this tab's progress first if you want to keep it."))window.location.reload();}}><RefreshCw size={16}/>RELOAD LATEST SAVE</button>}
   <p>Export before opening a different game address.</p><a href={CLOUD_PREVIEW_URL} target="_blank" rel="noopener noreferrer">Open cloud game <ExternalLink size={13}/></a>
  </section>
  <section hidden={view!=='account'}><h3>Local account recovery</h3>{cloud.offlineCopyRestored?<p role="status">The saved account copy is loaded on this device. It has not been uploaded to the cloud.</p>:cloud.offlineAccountCopy?<><p>A local account copy is available: Stage {Math.max(1,cloud.offlineAccountCopy.summary.stage-1)} · {money(cloud.offlineAccountCopy.summary.bones)} Bones · {cloud.offlineAccountCopy.summary.dinosaurs} dinosaurs.{cloud.offlineAccountCopy.savedAt?` Saved ${new Date(cloud.offlineAccountCopy.savedAt).toLocaleString()}.`:''}</p>{cloud.offlineAccountCopy.warning&&<p role="status">{cloud.offlineAccountCopy.warning}</p>}<p>Review the confirmation before replacing device progress. Your current device campaign is kept as a recovery copy. This does not sign in or upload cloud progress.</p><button type="button" className="account-local-recovery" disabled={busy} onClick={()=>action(cloud.restoreOfflineAccountCopy)}><Download size={16}/>LOAD LOCAL ACCOUNT COPY</button></>:<p>No supported local account copy could be read in this browser. This does not confirm that an unreadable or newer copy is absent. Existing bytes are kept; you can download the current campaign from Device backups.</p>}</section>
 </div>;
}
