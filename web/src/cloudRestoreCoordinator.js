import {forgetStory} from "./storyMarker.js";
export async function performCloudRevisionRestore({phase,clearAutosave,getLatestSave,lastPayload,queue,flush,storage,userId,restoreCloud,backupCloudBeforeRestore,preserveAdditionalProgress}){
 if(phase.current!=="preparing")return {ok:false,reason:"busy"};
 phase.current="flushing";
 try{
  clearAutosave();
  let synced=false;
  for(let attempt=0;attempt<3;attempt++){
   const latest=getLatestSave(),payload=JSON.stringify(latest);
   if(payload!==lastPayload.current)queue.current={payload,data:latest};
   if(!await flush())break;
   if(JSON.stringify(getLatestSave())===lastPayload.current){synced=true;break;}
  }
  if(!synced)return {ok:false,reason:"unsynced",message:"The latest device save could not be confirmed. The earlier revision was not restored."};
  phase.current="restoring";
  const snapshot=JSON.parse(JSON.stringify(getLatestSave()));
  const copies=backupCloudBeforeRestore?null:await import("./cloudRestoreCopies.js");
  const backup=backupCloudBeforeRestore||copies.backupCloudCampaignBeforeRevisionRestore;
  const {result}=await backup(storage,userId,snapshot,restoreCloud);
  const current=getLatestSave();
  if(JSON.stringify(current)!==JSON.stringify(snapshot)){
   const preserve=preserveAdditionalProgress||copies?.createCloudRestoreCopy;
   if(!preserve?.(storage,userId,current))return {ok:false,reason:"late-copy-failed",value:result,message:"The selected revision is now in cloud history, but this device kept its current campaign because new progress could not be copied."};
   try{if(typeof window!=="undefined")window.dispatchEvent(new Event("primalbound:cloud-recovery-copy-saved"));}catch{}
  }
  forgetStory(storage,userId); // The older revision may be a different campaign.
  return {ok:true,value:result};
 }finally{phase.current="idle";}
}
