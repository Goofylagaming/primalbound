import React,{useState} from "react";
import {Cloud,CloudOff,UserRound,KeyRound,ShieldCheck,Download,Upload,RefreshCw,LogOut,X,AlertTriangle,CheckCircle2} from "lucide-react";
import {CLOUD_PREVIEW_URL} from "./cloudAccounts.js";
import {money} from "./game.js";
import {cloudStatus,cloudRecoveryNotice} from "./cloudStatus.js";
import {getSaveFormatVersion,SAVE_FORMAT_VERSION} from "./saveVersion.js";

export default function AccountPanel({cloud,save,onExportDevice}){
 const [mode,setMode]=useState("login");
 const [username,setUsername]=useState("");
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [reveal,setReveal]=useState(false);
 const [backupNotice,setBackupNotice]=useState("");
 if(cloud.availability!=="available"||!cloud.open)return null;
 const hasCloud=Boolean(cloud.cloudRecord?.data);
 const cloudData=cloud.cloudRecord?.data;
 const cloudVersion=hasCloud?getSaveFormatVersion(cloudData):null;
 const deviceVersion=getSaveFormatVersion(save);
 const cloudRequiresUpdate=hasCloud&&(cloudVersion===null||cloudVersion>SAVE_FORMAT_VERSION);
 const cannotReplaceCloud=hasCloud&&(cloudVersion===null||deviceVersion===null||cloudVersion>deviceVersion);
 const signup=mode==="register";
 const status=cloudStatus(cloud);
 const recoveryNotice=cloudRecoveryNotice(cloud.recoveryWindowDays);
 async function submit(e){
  e.preventDefault();if(busy)return;
  setBusy(true);
  const success=await cloud.submit(mode,username,password);
  if(success){setPassword("");setUsername("");}
  setBusy(false);
 }
 async function action(fn){setBusy(true);try{return await fn();}finally{setBusy(false);}}
 async function downloadBackup(){
  setBackupNotice("");
  const result=await action(cloud.downloadCloudBackup);
  if(result)setBackupNotice("Downloaded saved cloud revision "+result.revision+". Import the JSON file from Legacy & Saves if you need to restore it.");
 }
 async function downloadHistoryBackup(revision){
  setBackupNotice("");
  const result=await action(()=>cloud.downloadRevisionBackup(revision));
  if(result)setBackupNotice("Downloaded cloud revision "+result.revision+" as a Legacy & Saves backup. Current cloud and device progress were not changed.");
 }
 function downloadDeviceBackup(){
  setBackupNotice("");
  const filename=onExportDevice?.();
  if(filename)setBackupNotice("Downloaded the current device save as "+filename+". Restore it from Legacy & Saves when needed; this did not upload it.");
 }
 return <div className="account-overlay" role="presentation" onClick={()=>cloud.setOpen(false)}>
  <section className="account-modal" role="dialog" aria-modal="true" aria-label="Primalbound player account" onClick={e=>e.stopPropagation()}>
   <header><div><Cloud size={21}/><strong>PRIMALBOUND PLAYER ACCOUNTS</strong></div><button aria-label="Close account panel" onClick={()=>cloud.setOpen(false)}><X size={21}/></button></header>
   {cloud.temporary&&<div className="account-warning"><AlertTriangle size={20}/><p><b>Temporary cloud preview.</b> This test database expires after 30 days and has no automated backups. Do not treat it as permanent storage. Download the latest saved cloud copy here or export your device save from Legacy regularly. We'll need a durable database before moving everyone here.</p></div>}
   {cloud.localBackupWarning&&<div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>Local recovery copy not confirmed.</b> {cloud.localBackupWarning}</p></div>}
   {cloud.deviceSaveConflict&&<><div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>A newer device save was found in another tab.</b> This tab has paused local saving so it cannot overwrite that progress. Download this tab's progress if you want to keep it, then reload the latest campaign.</p></div><button type="button" className="account-local-recovery" disabled={busy} onClick={downloadDeviceBackup}><Download size={15}/> DOWNLOAD THIS TAB'S PROGRESS</button><button type="button" className="account-local-recovery" disabled={busy} onClick={()=>{if(window.confirm("Reload the newest saved campaign? Unsaved progress in this tab will be lost. Download this tab's progress first if you want to keep it."))window.location.reload();}}><RefreshCw size={15}/> RELOAD LATEST SAVE</button></>}
   {cloud.deviceSaveWarning&&<><div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>Device save not confirmed.</b> {cloud.deviceSaveWarning}</p></div><button type="button" className="account-local-recovery" disabled={busy} onClick={downloadDeviceBackup}><Download size={15}/> DOWNLOAD CURRENT DEVICE SAVE</button></>}
   {recoveryNotice&&<div className="account-recovery" role="note"><ShieldCheck size={20}/><p><b>Cloud recovery available.</b> {recoveryNotice}</p></div>}
   {cloud.error&&<div role="alert" className="account-error"><AlertTriangle size={18}/>{cloud.error}</div>}
   {!cloud.user?<div className="account-content">
    <div className="account-tabs"><button className={!signup?"active":""} onClick={()=>{setMode("login");cloud.setError("");}}>SIGN IN</button><button className={signup?"active":""} onClick={()=>{setMode("register");cloud.setError("");}}>CREATE ACCOUNT</button></div>
    <h2>{signup?"Create your explorer identity":"Welcome back, explorer"}</h2>
    <p>{signup?"Register a Primalbound-only username and password. This is not your Hollow Valley Steam account.":"Sign in to access your individual Primalbound cloud save."}</p>
    <form onSubmit={submit} className="account-form">
     <label>USERNAME<input required autoComplete="username" minLength={3} maxLength={24} pattern="[A-Za-z][A-Za-z0-9_]{2,23}" value={username} onChange={e=>setUsername(e.target.value)} placeholder="ExplorerName"/></label>
     <label>PASSWORD<div><input required autoComplete={signup?"new-password":"current-password"} type={reveal?"text":"password"} minLength={signup?12:1} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder={signup?"12+ characters":"Your password"}/><button type="button" onClick={()=>setReveal(x=>!x)}>{reveal?"HIDE":"SHOW"}</button></div></label>
     <button type="submit" className="primary" disabled={busy}><ShieldCheck size={17}/>{busy?"CHECKING…":signup?"CREATE SECURE ACCOUNT":"SIGN IN"} </button>
    </form>
    <p className="account-footnote"><KeyRound size={14}/> Use a unique password of at least 12 characters. Email recovery isn't enabled in this preview, so keep your credentials safe. Passwords are never saved in the browser.</p>
    {cloud.offlineAccountCopy&&!cloud.offlineCopyRestored&&<section className="account-local-options"><p>A local account copy is available: Stage {Math.max(1,cloud.offlineAccountCopy.summary.stage-1)} · {money(cloud.offlineAccountCopy.summary.bones)} Bones. Load it on this device without signing in. Your current device campaign will be kept as a recovery copy; this does not upload cloud progress.</p><button type="button" className="account-local-recovery" disabled={busy} onClick={()=>action(cloud.restoreOfflineAccountCopy)}><Download size={15}/> LOAD LOCAL ACCOUNT COPY</button></section>}
    {cloud.offlineCopyRestored&&<p role="status">The saved account copy is loaded on this device. It has not been uploaded to the cloud.</p>}
   </div>:!cloud.connected?<div className="account-content">
    <div className="account-identity"><UserRound size={20}/><span><b>{cloud.user.username}</b><small>Signed in · Choose your progress</small></span></div>
    <h2>Connect your game progress</h2>
    <p>To prevent accidental overwrites, choose which progress you want for this account. The two saves will <b>not</b> be merged.</p>
    <div className="account-compare">
     <div><span><Cloud size={19}/> CLOUD SAVE</span>{hasCloud?<><strong>Stage {Math.max(1,(cloudData?.stage||1)-1)}</strong><small>{money(cloudData?.bones||0)} Bones · {money(cloudData?.wins||0)} victories</small><small>Revision {cloud.cloudRecord.revision}</small></>:<><strong>EMPTY</strong><small>No existing cloud progress.</small></>}</div>
     <div><span><Upload size={19}/> CURRENT DEVICE</span><strong>Stage {Math.max(1,(save.stage||1)-1)}</strong><small>{money(save.bones||0)} Bones · {money(save.wins||0)} victories</small><small>Import a JSON backup in the Legacy tab first if moving from the old website.</small></div>
    </div>
    {cloudRequiresUpdate&&<div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>This cloud save needs a newer game version.</b> Its save format is {cloudVersion===null?"unverified":"v"+cloudVersion}, and this game supports v{SAVE_FORMAT_VERSION}. You can download a backup, but loading or replacing this cloud save is blocked until you update. Neither save has changed.</p></div>}
    {!cloudRequiresUpdate&&cannotReplaceCloud&&<div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>This device save uses an older format.</b> Update Primalbound or load the newer cloud copy before replacing it. Cloud progress has not changed.</p></div>}
    {hasCloud&&<p className="account-footnote">Loading cloud progress switches this device to the cloud copy. Your current device save stays in this browser; it is not merged or uploaded.</p>}
    <div className="account-actions"><button disabled={!hasCloud||busy||cloudRequiresUpdate} onClick={()=>action(cloud.loadRemote)}><Download size={18}/> LOAD CLOUD PROGRESS</button><button disabled={busy||cannotReplaceCloud} onClick={()=>action(cloud.uploadDevice)}><Upload size={18}/> {hasCloud?"REPLACE CLOUD WITH DEVICE":"UPLOAD THIS DEVICE TO CLOUD"}</button></div>
    <button type="button" className="account-local-recovery" disabled={busy} onClick={downloadDeviceBackup}><Download size={15}/> DOWNLOAD CURRENT DEVICE SAVE</button>
    <p className="account-footnote">Exports this device's current save in the Legacy &amp; Saves import format. It does not upload or change either save.</p>
    {hasCloud&&<button type="button" className="account-local-recovery" disabled={busy} onClick={downloadBackup}><Download size={15}/> DOWNLOAD SAVED CLOUD BACKUP</button>}
    {hasCloud&&<p className="account-footnote">Downloads the last confirmed cloud revision, not device changes that have not synced.</p>}
    {backupNotice&&<p className="account-footnote" role="status">{backupNotice}</p>}
    {cloud.hasLocalAccountBackup()&&<button className="account-local-recovery" disabled={busy} onClick={()=>action(async()=>{if(await cloud.loadDeviceBackup())setBackupNotice("Local account progress restored. Your previous device campaign is kept in Legacy & Saves; cloud progress was not changed.");})}><RefreshCw size={15}/> RESTORE AN UNSYNCED LOCAL BACKUP FROM THIS DEVICE</button>}
    <p className="account-footnote"><AlertTriangle size={14}/> Previous progress on primalbound-web-preview.onrender.com cannot automatically transfer to a different address. Export your JSON from the old game's Legacy tab, then import it on the cloud preview before uploading.</p>
    <button className="account-link" disabled={busy} onClick={()=>action(cloud.logout)}><LogOut size={14}/> SIGN OUT</button>
   </div>:<div className="account-content">
    <div className="account-identity"><UserRound size={20}/><span><b>{cloud.user.username}</b><small>{status.detail}</small></span></div>
    {cloudRequiresUpdate&&<div className="account-warning" role="alert"><AlertTriangle size={20}/><p><b>This cloud save needs a newer game version.</b> This game cannot load or sync format {cloudVersion===null?"unverified":"v"+cloudVersion}. The saved cloud copy is still available to download, and sign-in will not replace it.</p></div>}
    <div className="account-connected">{cloud.sync==="saved"?<CheckCircle2 size={25}/>:<CloudOff size={25}/>}<div><h2>{status.heading}</h2><p>{cloud.sync==="error"?"The latest save was not confirmed. "+(cloud.localBackupWarning||cloud.deviceSaveWarning?"This browser could not confirm a local recovery copy; download the last saved cloud copy here or export the current device save.":"Your browser copy is retained; download the last saved cloud copy here or export your device save from Legacy."):cloud.localBackupWarning?"Cloud progress is saved under your username, but this browser could not confirm a separate local recovery copy.":cloud.deviceSaveWarning?"This browser could not confirm the current device save. Your latest cloud sync may not include changes made while disconnected.":"Cloud progress is saved under your username, with a separate local backup for this device."}</p></div></div>
    <div className="account-details"><div><b>Campaign Stage</b><span>{Math.max(1,save.stage-1)}</span></div><div><b>Dinosaur Collection</b><span>{save.dinos.filter(d=>d.owned).length}</span></div><div><b>Sync Status</b><span>{cloud.sync.toUpperCase()}</span></div><div><b>Last Saved</b><span>{cloud.lastSynced?new Date(cloud.lastSynced).toLocaleString("en-AU"):"Initialising"}</span></div></div>
    <div className="account-actions"><button disabled={busy||cloudRequiresUpdate} onClick={()=>action(cloud.syncNow)}><RefreshCw size={16}/> SAVE TO CLOUD NOW</button><button disabled={busy} onClick={()=>action(cloud.logout)}><LogOut size={16}/> SIGN OUT</button></div>
    <button type="button" className="account-local-recovery" disabled={busy} onClick={downloadBackup}><Download size={15}/> DOWNLOAD SAVED CLOUD BACKUP</button>
    <p className="account-footnote">Downloads the last confirmed cloud revision, not device changes that have not synced.</p>
    <button type="button" className="account-local-recovery" disabled={busy} onClick={downloadDeviceBackup}><Download size={15}/> DOWNLOAD CURRENT DEVICE SAVE</button>
    <p className="account-footnote">Exports this device's current save in the Legacy &amp; Saves import format. It does not upload or change either save.</p>
    {backupNotice&&<p className="account-footnote" role="status">{backupNotice}</p>}
    <section className="cloud-history">
      <div><h3>RECOVER AN EARLIER SAVE</h3><button disabled={busy} onClick={()=>action(cloud.refreshHistory)}><RefreshCw size={14}/> REFRESH</button></div>
      <p>Up to ten earlier cloud recovery points are kept. Restoring one preserves the current cloud save as a newer point and verifies a separate copy of this device's campaign in Legacy &amp; Saves before changing the cloud. The device copy is not uploaded as part of the restore. Downloading a point leaves cloud and device progress unchanged.</p>
      {cloud.history.length===0?<small>No earlier cloud revisions have been recorded.</small>:cloud.history.map(h=>{const version=getSaveFormatVersion({version:h.version}),unsupported=version===null||version>SAVE_FORMAT_VERSION;return <div className="cloud-history-row" key={h.revision}>
        <span><b>Revision {h.revision} · Stage {h.stage}</b><small>{money(h.bones)} Bones · Format {version===null?"unverified":"v"+version} · {new Date(h.savedAt).toLocaleString("en-AU")}</small></span>
        <div className="cloud-history-actions"><button disabled={busy} aria-label={"Download revision "+h.revision} onClick={()=>downloadHistoryBackup(h.revision)}><Download size={13}/> DOWNLOAD</button><button disabled={busy||unsupported} title={unsupported?"Update Primalbound to restore this save format":""} onClick={()=>action(()=>cloud.recoverRevision(h.revision))}>{unsupported?"UPDATE TO RESTORE":"RESTORE"}</button></div>
      </div>;})}
    </section>
    {cloud.sync==="error"&&<p className="account-footnote"><AlertTriangle size={15}/> Cloud saving was interrupted. Your browser copy is retained; download the last saved cloud copy here or export your device save from Legacy.</p>}
   </div>}
  </section>
 </div>;
}
