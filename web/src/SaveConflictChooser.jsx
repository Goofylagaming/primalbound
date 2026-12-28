import {formatPlayedAest} from "./saveConflictSummary.js";

function Summary({title,summary}){
 return <div><span>{title}</span><strong>{summary.stageLabel}</strong><small>Last played {summary.playedAt}</small><small>{summary.creatures} creatures · {summary.gear} gear</small><small>{summary.deviceLabel}</small></div>;
}

export function SaveConflictChooser({local,cloud,busy,onChoose,note}){
 return <section aria-label="Choose a save">
  <h2>You have two different saves</h2>
  <p>Choose which one to keep playing. They cannot be added together.</p>
  <p>{note}</p>
  <div className="account-compare"><Summary title="THIS DEVICE" summary={local}/><Summary title="CLOUD SAVE" summary={cloud}/></div>
  <div className="account-actions save-conflict-actions">
   <button type="button" disabled={busy} onClick={()=>onChoose("device")}>Keep this device</button>
   <button type="button" disabled={busy} onClick={()=>onChoose("cloud")}>Keep cloud</button>
   <button type="button" disabled={busy} onClick={()=>onChoose("both")}>Keep both</button>
  </div>
  <p className="account-footnote">Not sure? Choose Keep both. You will play the cloud save, and this device's save is kept in Earlier saves so you can go back to it.</p>
 </section>;
}

export function DeviceSyncList({devices,label,onLabel}){
 return <section aria-label="Synced devices">
  <label className="aw-revision">Device name<input aria-label="Device name" maxLength={40} value={label} onChange={event=>onLabel(event.target.value)}/></label>
  <p className="account-footnote">Give each device a name so you can tell where you last played.</p>
  {devices.length===0?<p>No devices have saved to this account yet.</p>:<ul className="synced-devices">{devices.map((device,index)=><li key={device.label+"-"+String(device.lastRevision)+"-"+index}>{device.thisDevice?"This device: ":""}{device.label} · last saved {formatPlayedAest(device.lastSyncedAt)}{device.separate?" · save kept separately":""}</li>)}</ul>}
 </section>;
}
