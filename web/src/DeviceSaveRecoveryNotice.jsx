import {Download,Shield} from "lucide-react";

export default function DeviceSaveRecoveryNotice({recovery,onDownload,onContinue}){
 const newer=recovery.reason==="newer-version",hasOriginal=typeof recovery.raw==="string";
 const title=newer?"NEWER DEVICE SAVE PROTECTED":hasOriginal?"PREVIOUS DEVICE SAVE NEEDS RECOVERY":"DEVICE SAVE STORAGE IS UNAVAILABLE";
 const message=newer?"This save needs a newer game version. Autosaving is paused and the original is preserved. Download it before updating or starting fresh.":!hasOriginal?"The browser could not read the current save. Autosaving is paused; restore browser storage access and reload before continuing.":recovery.archived?"A separate browser copy of the unreadable save was confirmed.":"A separate browser copy could not be confirmed; the original save is still untouched. Autosaving is paused so it cannot be overwritten.";
 return <section className="device-save-recovery" role="alert" aria-labelledby="device-save-recovery-title">
  <div><Shield size={21}/><div><strong id="device-save-recovery-title">{title}</strong><p>{message}</p></div></div>
  {hasOriginal&&<><button type="button" onClick={onDownload}><Download size={15}/> DOWNLOAD ORIGINAL SAVE</button><button type="button" disabled={!recovery.downloaded} onClick={onContinue}>{newer?"START A NEW CAMPAIGN":"CONTINUE WITH CURRENT CAMPAIGN"}</button></>}
 </section>;
}
