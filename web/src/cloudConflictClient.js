import {ensureDeviceId} from "./saveConflictSummary.js";
import {carryStory} from "./storyMarker.js";
const deviceId=ctx=>ensureDeviceId(ctx.storage());
/** Loaded only when a player links, adopts, loads or chooses a save. */
export async function loadCloudOnDevice(ctx){
 if(ctx.restorePhase.current!=="idle")return false;
 if(ctx.recovery){ctx.setError("Download the unreadable device save and continue before switching to cloud progress.");return false;}
 if(ctx.syncChoice()==="choose"){ctx.setError("Choose which save to keep. Nothing was changed.");ctx.setOpen(true);return false;}
 if(ctx.syncChoice()==="adopt"){try{return await adoptMatchingCloud(ctx);}catch(err){ctx.setError(err.message);if(err.conflict)await ctx.refreshRecord().catch(()=>{});return false;}}
 if(!ctx.cloudRecord?.data){ctx.setError("No cloud save exists yet. Link this device's save instead.");return false;}
 let loaded;
 try{
  const {inspectSaveImport}=await import("./saveTransfer.js");
  loaded=inspectSaveImport(ctx.cloudRecord.data).restored;
 }catch(err){ctx.setError(err.message);return false;}
 if(ctx.needsConfirmation(ctx.save,ctx.cloudRecord.data)&&!window.confirm("Load the cloud save on this device? Your current device save will stay saved separately in this browser. The saves will not be merged, and this choice will not upload or change the cloud save. You can return to the device save by signing out. Continue?"))return false;
 try{const {keepCampaignBeforeCloudSwitch}=await import("./accountCampaignRecovery.js");await keepCampaignBeforeCloudSwitch(ctx.storage(),ctx.campaignOwner.current,ctx.latestSave(),ctx.saveGuard,ctx.user.id);}
 catch(err){ctx.setError(err.message||"The current device save could not be kept before switching.");return false;}
 ctx.rememberBase(ctx.user.id,ctx.cloudRecord.revision);
 ctx.lastPayload.current=JSON.stringify(loaded);
 ctx.queue.current=null;ctx.connectedRef.current=true;ctx.campaignOwner.current=ctx.user.id;
 ctx.setSave(loaded);ctx.setConnected(true);ctx.setSync("saved");
 ctx.setLastSynced(ctx.cloudRecord.updatedAt||null);ctx.setChoiceNotice("");ctx.setOpen(false);ctx.setError("");
 await ctx.request("/api/cloud-save/devices",{method:"POST",body:{deviceId:deviceId(ctx),deviceLabel:ctx.label(),revision:ctx.cloudRecord.revision}}).then(result=>ctx.holdCloudRecord({devices:result.devices,deviceLabel:result.deviceLabel})).catch(()=>{});
 return true;
}
export async function adoptMatchingCloud(ctx){
 if(!ctx.user||!ctx.cloudRecord?.data)return false;
 const result=await ctx.request("/api/cloud-save/devices",{method:"POST",body:{deviceId:deviceId(ctx),deviceLabel:ctx.label(),revision:ctx.cloudRecord.revision}});
 ctx.rememberBase(ctx.user.id,ctx.cloudRecord.revision);
 ctx.lastPayload.current=JSON.stringify(ctx.latestSave());
 carryStory(ctx.storage(),ctx.campaignOwner.current,ctx.user.id);
 ctx.queue.current=null;ctx.connectedRef.current=true;ctx.campaignOwner.current=ctx.user.id;
 ctx.setConnected(true);ctx.setSync("saved");ctx.setChoiceNotice("");ctx.setError("");
 ctx.holdCloudRecord({data:ctx.cloudRecord.data,revision:ctx.cloudRecord.revision,updatedAt:ctx.cloudRecord.updatedAt,deviceLabel:result.deviceLabel,devices:result.devices});
 ctx.setOpen(false);
 return true;
}
export async function uploadCurrentDevice(ctx){
 if(ctx.recovery){ctx.setError("Download the unreadable device save before continuing.");return false;}
 if(ctx.restorePhase.current!=="idle")return false;
 if(!ctx.user)return false;
 const choice=ctx.syncChoice();
 if(choice!=="link"&&choice!=="adopt"){ctx.setError("Choose which save to keep. Nothing was uploaded.");ctx.setOpen(true);return false;}
 if(choice==="adopt"){try{return await adoptMatchingCloud(ctx);}catch(err){ctx.setError(err.message);if(err.conflict)await ctx.refreshRecord().catch(()=>{});return false;}}
 ctx.setError("");ctx.setSync("saving");
 try{
  if(ctx.campaignOwner.current&&!ctx.storeLocalAccountCopy())throw new Error(ctx.localBackupWarning);
  const payload=JSON.stringify(ctx.save);
  const result=await ctx.request("/api/cloud-save",{method:"PUT",body:{revision:choice==="link"?0:ctx.revision.current,data:ctx.save,deviceId:deviceId(ctx),deviceLabel:ctx.label()}});
  ctx.rememberBase(ctx.user.id,result.revision);
  ctx.lastPayload.current=payload;
  carryStory(ctx.storage(),ctx.campaignOwner.current,ctx.user.id);
  ctx.queue.current=null;ctx.connectedRef.current=true;ctx.campaignOwner.current=ctx.user.id;
  ctx.setConnected(true);ctx.holdCloudRecord({data:ctx.save,revision:result.revision,updatedAt:result.updatedAt,deviceLabel:ctx.label()});
  ctx.setSync("saved");ctx.setLastSynced(result.updatedAt||null);ctx.setChoiceNotice("");ctx.setOpen(false);
  await ctx.refreshRecord().catch(()=>{});
  await ctx.refreshHistory().catch(()=>{});
  return true;
 }catch(err){ctx.setSync("error");ctx.setError(err.message);if(err.conflict||err.status===409){ctx.connectedRef.current=false;ctx.setConnected(false);ctx.setOpen(true);await ctx.refreshRecord().catch(()=>{});}return false;}
}
export async function applyConflictChoice(choice,ctx){
 if(ctx.recovery){ctx.setError("Download the unreadable device save before continuing.");return false;}
 if(!ctx.user||!ctx.cloudRecord?.revision||ctx.restorePhase.current!=="idle")return false;
 ctx.setError("");ctx.setSync("saving");
 try{
  if(choice==="cloud"){const {keepCampaignBeforeCloudSwitch}=await import("./accountCampaignRecovery.js");await keepCampaignBeforeCloudSwitch(ctx.storage(),ctx.campaignOwner.current,ctx.latestSave(),ctx.saveGuard,ctx.user.id);}
  const result=await ctx.request("/api/cloud-save/resolve",{method:"POST",body:{choice,expectedRevision:ctx.cloudRecord.revision,data:ctx.latestSave(),deviceId:deviceId(ctx),deviceLabel:ctx.label()}});
  if(choice==="both"){
   ctx.connectedRef.current=false;ctx.setConnected(false);ctx.queue.current=null;ctx.setSync("idle");
   ctx.setChoiceNotice("Both saves are kept. The cloud save is unchanged, and this device's save is in recovery history.");
   await ctx.refreshRecord();await ctx.refreshHistory().catch(()=>{});
   return true;
  }
  if(choice==="cloud"){
   const {inspectSaveImport}=await import("./saveTransfer.js");
   const loaded=inspectSaveImport(result.data).restored;
   ctx.rememberBase(ctx.user.id,result.revision);
   ctx.lastPayload.current=JSON.stringify(loaded);
   ctx.queue.current=null;ctx.connectedRef.current=true;ctx.campaignOwner.current=ctx.user.id;
   ctx.setSave(loaded);ctx.setConnected(true);ctx.holdCloudRecord({data:result.data,revision:result.revision,updatedAt:result.updatedAt,deviceLabel:ctx.label()});
   ctx.setSync("saved");ctx.setLastSynced(result.updatedAt||null);ctx.setChoiceNotice("");ctx.setOpen(false);
   await ctx.refreshHistory().catch(()=>{});
   return true;
  }
  ctx.rememberBase(ctx.user.id,result.revision);
  ctx.lastPayload.current=JSON.stringify(ctx.latestSave());
  carryStory(ctx.storage(),ctx.campaignOwner.current,ctx.user.id);
  ctx.queue.current=null;ctx.connectedRef.current=true;ctx.campaignOwner.current=ctx.user.id;
  ctx.setConnected(true);ctx.holdCloudRecord({data:ctx.latestSave(),revision:result.revision,updatedAt:result.updatedAt,deviceLabel:ctx.label()});
  ctx.setSync("saved");ctx.setLastSynced(result.updatedAt||null);ctx.setChoiceNotice("");ctx.setOpen(false);
  await ctx.refreshHistory().catch(()=>{});
  return true;
 }catch(err){ctx.setSync("error");ctx.setError(err.message);if(err.conflict)await ctx.refreshRecord().catch(()=>{});return false;}
}
