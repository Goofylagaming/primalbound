export async function flushCloudQueue({queue,sending,connected,revision,lastPayload,request,setSync,setError,setLastSynced,setCloudRecord,setOpen,setConnected,setUser,currentUser,refreshRecord,onSynced,onConflict}){
 sending.current=true;
 try{
  while(queue.current&&connected.current){
   const entry=queue.current;queue.current=null;
   if(entry.payload===lastPayload.current)continue;
   if(!Number.isSafeInteger(revision.current)){
    setSync("error");setError("This device is not continuing the cloud save. Choose which save to keep. Nothing was overwritten.");
    connected.current=false;setConnected(false);setOpen(true);onConflict?.();break;
   }
   setSync("saving");
   try{
    const response=await request(entry,revision.current);
    revision.current=response.revision;
    onSynced?.(response.revision);
    lastPayload.current=entry.payload;
    setCloudRecord({data:entry.data,revision:response.revision,updatedAt:response.updatedAt});
    setLastSynced(response.updatedAt||new Date().toISOString());
    setSync("saved");setError("");
   }catch(err){
    setSync("error");setError(err.message);
    if(err.status===409||err.status===401){
     connected.current=false;setConnected(false);setOpen(true);
     if(err.conflict)onConflict?.();
     if(err.status===409)await refreshRecord().catch(()=>{});
     if(err.status===401){setUser(null);currentUser.current=null;}
    }else if(!queue.current)queue.current=entry;
    break;
   }
  }
  return !queue.current&&connected.current;
 }finally{sending.current=false;}
}
