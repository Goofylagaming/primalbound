import React,{useState,useRef} from 'react';
import {Download,ExternalLink,RefreshCw} from 'lucide-react';
import {CLOUD_PREVIEW_URL} from './cloudAccounts.js';
import {money} from './game.js';
import './accountWorkspace.css';
export default function DeviceSaveOptions({cloud,onExportDevice}){
 const [view,setView]=useState('device'),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState(''),lock=useRef(false);
 async function action(callback){if(lock.current)return;lock.current=true;setBusy(true);setNotice('');setError('');try{await callback();}catch(e){setError(e.message||'That did not work. Your saves are safe.');}finally{lock.current=false;setBusy(false);}}
 function download(){return action(async()=>{const filename=await onExportDevice?.();if(filename)setNotice('Downloaded '+filename+'. This is the game open in this tab. It was not saved to the cloud.');});}
 return <div className="account-content device-save-options">
  <h2>{cloud.availability==='setup'?'Cloud saving is not ready yet':'Cloud saving is not working here'}</h2><p>Your game is only being saved in this browser. If you clear your browser data, you will lose it, so download a backup.</p>
  {cloud.localBackupWarning&&<p className="account-warning" role="alert">{cloud.localBackupWarning}</p>}
  {cloud.deviceSaveWarning&&<p className="account-warning" role="alert">{cloud.deviceSaveWarning}</p>}
  {cloud.deviceSaveConflict&&<div className="account-warning" role="alert"><p>The game is open in another tab with a newer save. This tab has stopped saving so it cannot replace it. Download this tab's progress if you want to keep it.</p></div>}
  {cloud.error&&<p role="alert">{cloud.error}</p>}{error&&<p role="alert">{error}</p>}{notice&&<p role="status">{notice}</p>}
  <nav className="aw-workspaces" aria-label="Device save workspaces">{[['device','Download a backup'],['account','My account copy']].map(([id,label])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</nav>
  <section hidden={view!=='device'}><h3>Download a backup</h3><p>This saves a file with the game open in this tab. To use it later, import the file in Legacy &amp; Saves.</p><button type="button" className="account-local-recovery" disabled={busy} onClick={download}><Download size={16}/>{cloud.deviceSaveConflict?"DOWNLOAD THIS TAB'S PROGRESS":"DOWNLOAD THIS DEVICE'S SAVE"}</button><p>Older copies are in Legacy &amp; Saves, under Recovery copies.</p>
   {cloud.deviceSaveConflict&&<button type="button" className="account-local-recovery" disabled={busy} onClick={()=>{if(window.confirm("Load the newest save? Progress in this tab that was not saved will be lost. Download it first if you want to keep it."))window.location.reload();}}><RefreshCw size={16}/>LOAD THE NEWEST SAVE</button>}
   <p>Your save does not move to other web addresses by itself. Download it before you open this link.</p><a href={CLOUD_PREVIEW_URL} target="_blank" rel="noopener noreferrer">Open the game with cloud saving <ExternalLink size={13}/></a>
  </section>
  <section hidden={view!=='account'}><h3>My account copy</h3>{cloud.offlineCopyRestored?<p role="status">Your account's save is loaded on this device. Your cloud save has not changed.</p>:cloud.offlineAccountCopy?<><p>This device has a copy of your account's save: Stage {Math.max(1,cloud.offlineAccountCopy.summary.stage-1)} · {money(cloud.offlineAccountCopy.summary.bones)} Bones · {cloud.offlineAccountCopy.summary.dinosaurs} dinosaurs.{cloud.offlineAccountCopy.savedAt?` Saved ${new Date(cloud.offlineAccountCopy.savedAt).toLocaleString()}.`:''}</p>{cloud.offlineAccountCopy.warning&&<p role="status">{cloud.offlineAccountCopy.warning}</p>}<p>You can load it without signing in. The save you are playing now is kept as a backup, and your cloud save does not change.</p><button type="button" className="account-local-recovery" disabled={busy} onClick={()=>action(cloud.restoreOfflineAccountCopy)}><Download size={16}/>LOAD THIS COPY</button></>:<p>We could not find a copy of an account save that this version can read. Nothing has been deleted.</p>}</section>
 </div>;
}
