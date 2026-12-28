import React,{useState,useEffect,useRef} from "react";
import {Cloud,CloudOff,UserRound,KeyRound,ShieldCheck,Download,Upload,RefreshCw,LogOut,X,AlertTriangle,CheckCircle2} from "lucide-react";
import "./accountWorkspace.css";
import EventAdminEntry from "./EventAdminEntry.jsx";
import {CLOUD_PREVIEW_URL} from "./cloudAccounts.js";
import {money} from "./game.js";
import {cloudStatus,cloudRecoveryNotice} from "./cloudStatus.js";
import {getSaveFormatVersion,SAVE_FORMAT_VERSION} from "./saveVersion.js";
import {DeviceSyncList,SaveConflictChooser} from "./SaveConflictChooser.jsx";
import {WORLD_SAVE_NOTE,saveConflictSummary,cleanDeviceLabel,readDevicePlayedAt} from "./saveConflictSummary.js";

export default function AccountPanel({cloud,save,onExportDevice,onOpenEventControls}){
 const [mode,setMode]=useState("login");
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [reveal,setReveal]=useState(false);
 const [backupNotice,setBackupNotice]=useState("");
 const [workspace,setWorkspace]=useState('connection'),[selectedCopy,setSelectedCopy]=useState(null),[PlayerCounts,setPlayerCounts]=useState(null),dialog=useRef(null),actionLock=useRef(false);
 useEffect(()=>{setWorkspace('connection');},[cloud.user?.id,cloud.connected]);
 useEffect(()=>{
  let current=true;
  import("./PlayerCountsEntry.jsx").then(mod=>{if(current)setPlayerCounts(()=>mod.default);}).catch(()=>{});
  return()=>{current=false;};
 },[]);
 useEffect(()=>{
  if(cloud.availability!=='available'||!cloud.open)return;
  const previous=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow='hidden';
  const controls=()=>[...dialog.current.querySelectorAll('button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href],[tabindex="0"]')].filter(el=>el.getClientRects().length);
  (dialog.current.querySelector('input:not(:disabled)')||controls()[0]||dialog.current).focus();
  const key=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();cloud.setOpen(false);}else if(event.key==='Tab'){const items=controls(),first=items[0],last=items.at(-1);if(!dialog.current.contains(document.activeElement)||document.activeElement===dialog.current){event.preventDefault();(event.shiftKey?last:first)?.focus();}else if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};
  document.addEventListener('keydown',key,true);return()=>{document.removeEventListener('keydown',key,true);document.body.style.overflow=overflow;if(previous?.isConnected)previous.focus({preventScroll:true});};
 },[cloud.availability,cloud.open,cloud.user?.id,cloud.connected]);
 if(cloud.availability!=="available"||!cloud.open)return null;
 const view=workspace==='history'&&!cloud.connected&&!cloud.history.length?'connection':workspace;
 const historyKey=h=>h?String(h.revision)+":"+(h.archiveKind||"checkpoint")+":"+(h.id||""):"";
 const history=cloud.history.find(h=>historyKey(h)===historyKey(selectedCopy))||cloud.history[0];
 const hasCloud=Boolean(cloud.cloudRecord?.data);
 const cloudData=cloud.cloudRecord?.data;
 const cloudVersion=hasCloud?getSaveFormatVersion(cloudData):null;
 const deviceVersion=getSaveFormatVersion(save);
 const cloudRequiresUpdate=hasCloud&&(cloudVersion===null||cloudVersion>SAVE_FORMAT_VERSION);
 const cannotReplaceCloud=hasCloud&&(cloudVersion===null||deviceVersion===null||cloudVersion>deviceVersion);
 const signup=mode==="register";
 const localSummary=saveConflictSummary(save,{playedAt:readDevicePlayedAt(browserStorage()),deviceLabel:cleanDeviceLabel(cloud.deviceLabel)||"This browser"});
 const cloudSummary=cloud.cloudRecord?.data?saveConflictSummary(cloud.cloudRecord.data,{playedAt:cloud.cloudRecord.updatedAt,deviceLabel:cloud.cloudRecord.deviceLabel||"Cloud save"}):null;
 const status=cloudStatus(cloud);
 function browserStorage(){try{return globalThis.localStorage;}catch{return null;}}
 function historySection(){
  return <section hidden={view!=='history'}><section className="cloud-history">
      <div><h3>GO BACK TO AN EARLIER SAVE</h3><button disabled={busy} onClick={()=>action(cloud.refreshHistory)}><RefreshCw size={14}/> REFRESH</button></div>
      <p>We keep up to ten of your earlier cloud saves. If you go back to one, your current cloud save joins this list and a copy of this device's save is kept in Legacy &amp; Saves, so you can change your mind. Downloading one changes nothing.</p>
      {cloud.history.length>0&&<label className="aw-revision">Choose a save<select aria-label="Cloud recovery revision" disabled={busy} value={historyKey(history)} onChange={e=>{const [revision,archiveKind,id]=e.target.value.split(":");setSelectedCopy({revision:Number(revision),archiveKind,id});}}>{cloud.history.map(h=><option key={historyKey(h)} value={historyKey(h)}>Save {h.revision} · Stage {h.stage} · {h.archiveKind==="device"?"Kept from a device":"Saved to the cloud"}</option>)}</select></label>}
      {cloud.history.length===0?<small>No earlier saves yet. They appear here as you play.</small>:(()=>{const h=history;const version=getSaveFormatVersion({version:h.version}),unsupported=version===null||version>SAVE_FORMAT_VERSION;const restoreTitle=!cloud.connected?"Choose which save to use first. You can still download this one.":unsupported?"This save needs a newer version of the game":"";return <div className="cloud-history-row" key={h.revision}>
        <span><b>Save {h.revision} · Stage {h.stage}</b><small>{h.archiveKind==="device"?"Kept from a device":"Saved to the cloud"} · {money(h.bones)} Bones · {new Date(h.savedAt).toLocaleString("en-AU")}</small></span>
        <div className="cloud-history-actions"><button disabled={busy} aria-label={"Download save "+h.revision} onClick={()=>downloadHistoryBackup(h.revision,h.archiveKind||"checkpoint",h.id||"")}><Download size={13}/> DOWNLOAD</button><button disabled={busy||unsupported||!cloud.connected} title={restoreTitle} onClick={()=>action(()=>cloud.recoverRevision(h.revision,h.archiveKind||"checkpoint",h.id||""))}>{unsupported?"UPDATE TO RESTORE":"RESTORE"}</button></div>
      </div>;})()}
    </section></section>;
 }
 const recoveryNotice=cloudRecoveryNotice(cloud.recoveryWindowDays);
 async function submit(e){
  e.preventDefault();if(actionLock.current)return;
  const success=await action(()=>cloud.submit(mode,username,password));
  if(success){setPassword("");setUsername("");}
 }
 async function action(fn){if(actionLock.current)return false;actionLock.current=true;setBusy(true);try{return await fn();}finally{actionLock.current=false;setBusy(false);}}
 async function downloadBackup(){
  setBackupNotice("");
  const result=await action(cloud.downloadCloudBackup);
  if(result)setBackupNotice("Your cloud save was downloaded. To use it later, import the file in Legacy & Saves.");
 }
 async function downloadHistoryBackup(revision,archiveKind="checkpoint",archiveId=""){
  setBackupNotice("");
  const result=await action(()=>cloud.downloadRevisionBackup(revision,archiveKind,archiveId));
  if(result)setBackupNotice("Save "+result.revision+" was downloaded. To use it later, import the file in Legacy & Saves. Your current saves have not changed.");
 }
 function downloadDeviceBackup(){
  setBackupNotice("");
  const filename=onExportDevice?.();
  if(filename)setBackupNotice("This device's save was downloaded as "+filename+". To use it later, import the file in Legacy & Saves.");
 }
 return <div className="account-overlay" role="presentation" onClick={()=>cloud.setOpen(false)}>
  <section ref={dialog} tabIndex={-1} className="account-modal" role="dialog" aria-modal="true" aria-label="Primalbound player account" onClick={e=>e.stopPropagation()}>
   <header><div><Cloud size={21}/><strong>YOUR PRIMALBOUND ACCOUNT</strong></div><button aria-label="Close account panel" onClick={()=>cloud.setOpen(false)}><X size={21}/></button></header>
   {cloud.temporary&&<div className="account-warning"><AlertTriangle size={20}/><p><b>This is a test version of cloud saving.</b> Cloud saves here are deleted after 30 days and are not backed up. Download your save often so you do not lose it.</p></div>}
   {cloud.localBackupWarning&&<div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>We could not keep a spare copy on this device.</b> {cloud.localBackupWarning}</p></div>}
   {cloud.deviceSaveConflict&&<><div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>The game is open in another tab with a newer save.</b> This tab has stopped saving so it cannot replace it. Download this tab's progress if you want to keep it, then load the newest save.</p></div><button type="button" className="account-local-recovery" disabled={busy} onClick={downloadDeviceBackup}><Download size={15}/> DOWNLOAD THIS TAB'S PROGRESS</button><button type="button" className="account-local-recovery" disabled={busy} onClick={()=>{if(window.confirm("Load the newest save? Progress in this tab that was not saved will be lost. Download it first if you want to keep it."))window.location.reload();}}><RefreshCw size={15}/> LOAD THE NEWEST SAVE</button></>}
   {cloud.deviceSaveWarning&&<><div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>Your game may not be saved on this device.</b> {cloud.deviceSaveWarning}</p></div><button type="button" className="account-local-recovery" disabled={busy} onClick={downloadDeviceBackup}><Download size={15}/> DOWNLOAD THIS DEVICE'S SAVE</button></>}
   {recoveryNotice&&<div className="account-recovery" role="note"><ShieldCheck size={20}/><p><b>Your cloud save is backed up.</b> {recoveryNotice}</p></div>}
   {cloud.error&&<div role="alert" className="account-error"><AlertTriangle size={18}/>{cloud.error}</div>}
   {cloud.user&&cloudRequiresUpdate&&<div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>This cloud save needs a newer game version.</b> Refresh the page to get the newest version. Until then you cannot load or replace this cloud save, but you can download it. Nothing has changed.</p></div>}
   {cloud.user&&!cloudRequiresUpdate&&cannotReplaceCloud&&<div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>This device's save is from an older version of the game.</b> Refresh the page, or load your cloud save. You cannot replace the cloud save with this one yet. Nothing has changed.</p></div>}
   {cloud.user&&<nav className="aw-workspaces" aria-label="Account workspaces">{[['connection','My save'],['backups','Download a backup'],...(cloud.connected||cloud.history.length?[['history','Earlier saves']]:[])].map(([id,label])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>setWorkspace(id)}>{label}</button>)}</nav>}
   {!cloud.user?<div className="account-content">
    <div className="account-tabs"><button disabled={busy} className={!signup?"active":""} onClick={()=>{setMode("login");cloud.setError("");}}>SIGN IN</button><button disabled={busy} className={signup?"active":""} onClick={()=>{setMode("register");cloud.setError("");}}>CREATE ACCOUNT</button></div>
    <h2>{signup?"Create your account":"Welcome back, explorer"}</h2>
    <p>{signup?"Pick a username and password just for Primalbound. This is not your Steam account.":"Sign in to load your cloud save."}</p>
    <form onSubmit={submit} className="account-form">
     <label>USERNAME<input disabled={busy} required autoComplete="username" minLength={3} maxLength={24} pattern="[A-Za-z][A-Za-z0-9_]{2,23}" value={username} onChange={e=>setUsername(e.target.value)} placeholder="ExplorerName"/></label>
     <label>PASSWORD<div><input aria-label="PASSWORD" disabled={busy} required autoComplete={signup?"new-password":"current-password"} type={reveal?"text":"password"} minLength={signup?12:1} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder={signup?"12+ characters":"Your password"}/><button type="button" onClick={()=>setReveal(x=>!x)}>{reveal?"HIDE":"SHOW"}</button></div></label>
     <button type="submit" className="primary" disabled={busy}><ShieldCheck size={17}/>{busy?"CHECKING…":signup?"CREATE MY ACCOUNT":"SIGN IN"} </button>
    </form>
    <p className="account-footnote"><KeyRound size={14}/> Use a password of at least 12 characters that you do not use anywhere else. We cannot reset a forgotten password yet, so keep it safe. If you have already been playing on this device, you can keep that progress after you sign in. {WORLD_SAVE_NOTE}</p>
    {cloud.offlineAccountCopy&&!cloud.offlineCopyRestored&&<section className="account-local-options"><p>This device has a copy of your account's save: Stage {Math.max(1,cloud.offlineAccountCopy.summary.stage-1)} · {money(cloud.offlineAccountCopy.summary.bones)} Bones. You can load it without signing in. The save you are playing now is kept as a backup, and your cloud save does not change.</p><button type="button" className="account-local-recovery" disabled={busy} onClick={()=>action(cloud.restoreOfflineAccountCopy)}><Download size={15}/> LOAD THIS COPY</button></section>}
    {cloud.offlineCopyRestored&&<p role="status">Your account's save is loaded on this device. Your cloud save has not changed.</p>}
   </div>:!cloud.connected?<div className="account-content">
    <div className="account-identity"><UserRound size={20}/><span><b>{cloud.user.username}</b><small>Signed in · Choose a save</small></span></div>
    <section hidden={view!=='connection'}><h2>Choose your save</h2>
    <p>Pick which save to use with this account, so nothing is replaced by mistake. The two saves are <b>not</b> added together.</p>
    {(cloud.decision==="choose"||cloud.decision==="continue")&&cloudSummary?<SaveConflictChooser local={localSummary} cloud={cloudSummary} busy={busy||cloudRequiresUpdate} note={WORLD_SAVE_NOTE} onChoose={choice=>action(()=>cloud.resolveChoice(choice))}/>:cloud.decision==="link"?<section aria-label="Link this device"><h2>Link this device's save</h2><p>Your account {cloud.user.username} has no save yet. You can use the one on this device.</p><p>{WORLD_SAVE_NOTE}</p><div className="account-compare"><div><span><Upload size={19}/> THIS DEVICE</span><strong>{localSummary.stageLabel}</strong><small>Last played {localSummary.playedAt}</small><small>{localSummary.creatures} creatures · {localSummary.gear} gear</small><small>{localSummary.deviceLabel}</small></div><div><span><Cloud size={19}/> CLOUD SAVE</span><strong>EMPTY</strong><small>Nothing saved yet.</small></div></div><div className="account-actions"><button type="button" disabled={busy} onClick={()=>action(cloud.uploadDevice)}>Link this device's save</button></div></section>:<><div className="account-compare">
     <div><span><Cloud size={19}/> CLOUD SAVE</span>{hasCloud?<><strong>Stage {Math.max(1,(cloudData?.stage||1)-1)}</strong><small>{money(cloudData?.bones||0)} Bones · {money(cloudData?.wins||0)} victories</small></>:<><strong>EMPTY</strong><small>Nothing saved yet.</small></>}</div>
     <div><span><Upload size={19}/> THIS DEVICE</span><strong>Stage {Math.max(1,(save.stage||1)-1)}</strong><small>{money(save.bones||0)} Bones · {money(save.wins||0)} victories</small><small>Coming from the old website? Import your downloaded save in Legacy first.</small></div>
    </div>
    {hasCloud&&<p className="account-footnote">If you load the cloud save, this device's save is kept in this browser as a separate copy.</p>}
    <p>{WORLD_SAVE_NOTE}</p>
    <div className="account-actions">{cloud.decision==="adopt"?<button type="button" disabled={busy||cloudRequiresUpdate} onClick={()=>action(cloud.loadRemote)}>Use this cloud save on this device</button>:<><button disabled={!hasCloud||busy||cloudRequiresUpdate} onClick={()=>action(cloud.loadRemote)}><Download size={18}/> LOAD MY CLOUD SAVE</button><button disabled={busy||cannotReplaceCloud} onClick={()=>action(cloud.uploadDevice)}><Upload size={18}/> {hasCloud?"Save this device to the cloud":"Link this device's save"}</button></>}</div></>}
    {cloud.choiceNotice&&<p role="status">{cloud.choiceNotice}</p>}
    <DeviceSyncList devices={cloud.devices||[]} label={cloud.deviceLabel||""} onLabel={cloud.setDeviceLabel}/>
    </section><section hidden={view!=='backups'}>
    <button type="button" className="account-local-recovery" disabled={busy} onClick={downloadDeviceBackup}><Download size={15}/> DOWNLOAD THIS DEVICE'S SAVE</button>
    <p className="account-footnote">Saves a file with the game on this device. You can import it later in Legacy &amp; Saves. Nothing else changes.</p>
    {hasCloud&&<button type="button" className="account-local-recovery" disabled={busy} onClick={downloadBackup}><Download size={15}/> DOWNLOAD MY CLOUD SAVE</button>}
    {hasCloud&&<p className="account-footnote">Saves a file with your last cloud save. Anything you did since then is not in it.</p>}
    {backupNotice&&<p className="account-footnote" role="status">{backupNotice}</p>}
    {cloud.hasLocalAccountBackup()&&<button className="account-local-recovery" disabled={busy} onClick={()=>action(async()=>{if(await cloud.loadDeviceBackup())setBackupNotice("Your backup is loaded. The save you had before is kept in Legacy & Saves. Your cloud save has not changed.");})}><RefreshCw size={15}/> LOAD THE BACKUP KEPT ON THIS DEVICE</button>}
    <p className="account-footnote"><AlertTriangle size={14}/> Progress from primalbound-web-preview.onrender.com does not move here by itself. Download your save in Legacy on the old site, then import that file in Legacy here.</p>
    </section>
    {historySection()}
   </div>:<div className="account-content">
    <div className="account-identity"><UserRound size={20}/><span><b>{cloud.user.username}</b><small>{status.detail}</small></span></div>

    <section hidden={view!=='connection'}><div className="account-connected">{cloud.sync==="saved"?<CheckCircle2 size={25}/>:<CloudOff size={25}/>}<div><h2>{status.heading}</h2><p>{cloud.sync==="error"?"Your last save did not reach the cloud. "+(cloud.localBackupWarning||cloud.deviceSaveWarning?"We could not keep a spare copy on this device either. Download your save now from Download a backup.":"Your progress is still safe on this device. You can also download a backup."):cloud.localBackupWarning?"Your game is saved to the cloud, but we could not keep a spare copy on this device.":cloud.deviceSaveWarning?"We could not check the save on this device. Your cloud save may be missing things you did while offline.":"Your game is saved to the cloud, and a spare copy is kept on this device."}</p></div></div>
    <div className="account-details"><div><b>Stage</b><span>{Math.max(1,save.stage-1)}</span></div><div><b>Dinosaurs</b><span>{save.dinos.filter(d=>d.owned).length}</span></div><div><b>Cloud save</b><span>{({saved:"Up to date",saving:"Saving…",error:"Not saved"})[cloud.sync]||"Waiting"}</span></div><div><b>Last saved</b><span>{cloud.lastSynced?new Date(cloud.lastSynced).toLocaleString("en-AU"):"Not yet"}</span></div></div>
    <div className="account-actions"><button disabled={busy||cloudRequiresUpdate} onClick={()=>action(cloud.syncNow)}><RefreshCw size={16}/> SAVE TO CLOUD NOW</button></div>
    <p>{WORLD_SAVE_NOTE}</p>
    {cloud.decision==="choose"&&cloudSummary&&<SaveConflictChooser local={localSummary} cloud={cloudSummary} busy={busy||cloudRequiresUpdate} note={WORLD_SAVE_NOTE} onChoose={choice=>action(()=>cloud.resolveChoice(choice))}/>}
    <DeviceSyncList devices={cloud.devices||[]} label={cloud.deviceLabel||""} onLabel={cloud.setDeviceLabel}/>
    </section><section hidden={view!=='backups'}>
    <button type="button" className="account-local-recovery" disabled={busy} onClick={downloadBackup}><Download size={15}/> DOWNLOAD MY CLOUD SAVE</button>
    <p className="account-footnote">Saves a file with your last cloud save. Anything you did since then is not in it.</p>
    <button type="button" className="account-local-recovery" disabled={busy} onClick={downloadDeviceBackup}><Download size={15}/> DOWNLOAD THIS DEVICE'S SAVE</button>
    <p className="account-footnote">Saves a file with the game on this device. You can import it later in Legacy &amp; Saves. Nothing else changes.</p>
    {backupNotice&&<p className="account-footnote" role="status">{backupNotice}</p>}
    </section>
    {historySection()}
    {cloud.sync==="error"&&<p className="account-footnote"><AlertTriangle size={15}/> Your last save did not reach the cloud. Your progress is still on this device. Press Save to cloud now to try again.</p>}
   </div>}
   {cloud.user&&<footer className="aw-footer">{PlayerCounts&&<PlayerCounts accountId={cloud.user.id} disabled={busy}/>}<EventAdminEntry accountId={cloud.user.id} onOpen={onOpenEventControls} disabled={busy}/><button disabled={busy} onClick={()=>action(cloud.logout)}><LogOut size={16}/> SIGN OUT</button></footer>}
  </section>
 </div>;
}
