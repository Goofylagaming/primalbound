import {formatPlayedAest} from "./saveConflictSummary.js";

function Summary({title,summary}){
 return <div><span>{title}</span><strong>{summary.stageLabel}</strong><small>Last played {summary.playedAt}</small><small>{summary.creatures} creatures · {summary.gear} gear</small><small>{summary.deviceLabel}</small></div>;
}

export function SaveConflictChooser({local,cloud,busy,onChoose,note}){
 return <section aria-label="Choose a save">
  <h2>These saves are different</h2>
  <p>Choose one save to continue. Primalbound will not merge them or combine them with a Primalbound World save.</p>
  <p>{note}</p>
  <div className="account-compare"><Summary title="THIS DEVICE" summary={local}/><Summary title="CLOUD SAVE" summary={cloud}/></div>
  <div className="account-actions save-conflict-actions">
   <button type="button" disabled={busy} onClick={()=>onChoose("device")}>Keep this device</button>
   <button type="button" disabled={busy} onClick={()=>onChoose("cloud")}>Keep cloud</button>
   <button type="button" disabled={busy} onClick={()=>onChoose("both")}>Keep both</button>
  </div>
  <p className="account-footnote">Keep both leaves the cloud save in place and stores this device's save in recovery history. The other save is not deleted.</p>
 </section>;
}

export function DeviceSyncList({devices,label,onLabel}){
 return <section aria-label="Synced devices">
  <label className="aw-revision">Device name<input aria-label="Device name" maxLength={40} value={label} onChange={event=>onLabel(event.target.value)}/></label>
  <p className="account-footnote">Names are stored with the account so you can see where a save last synced. Session tokens are not shown.</p>
  {devices.length===0?<p>No device has synced to this account yet.</p>:<ul className="synced-devices">{devices.map((device,index)=><li key={device.label+"-"+String(device.lastRevision)+"-"+index}>{device.thisDevice?"This device: ":""}{device.label} · last synced {formatPlayedAest(device.lastSyncedAt)}{device.separate?" · kept separately":""}</li>)}</ul>}
 </section>;
}
