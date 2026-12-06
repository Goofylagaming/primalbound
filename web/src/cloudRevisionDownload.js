async function downloadSaveAs(data,revision){
 const {createCloudBackup}=await import("./cloudBackup.js");
 const backup=createCloudBackup(data,revision),url=URL.createObjectURL(new Blob([backup.contents],{type:"application/json"}));
 const link=document.createElement("a");link.href=url;link.download=backup.filename;link.hidden=true;
 document.body.appendChild(link);link.click();link.remove();
 window.setTimeout(()=>URL.revokeObjectURL(url),1000);
 return backup;
}

export async function downloadCloudRevision(revision,{user,connected,archiveKind="checkpoint",archiveId="",request,downloadSaveBackup=downloadSaveAs,onUnauthorized,setError}){
 if(!user){setError("Sign in before downloading a cloud backup.");return false;}
 if(!Number.isSafeInteger(revision)||revision<1){setError("That cloud backup revision is invalid.");return false;}
 try{
  const params=new URLSearchParams();
  if(archiveKind==="device")params.set("kind","device");
  if(archiveId)params.set("id",archiveId);
  const query=params.toString();
  const record=await request("/api/cloud-save/history/"+revision+(query?"?"+query:""));
  if(!record?.data||record.revision!==revision)throw new Error("That cloud backup is no longer available.");
  const backup=await downloadSaveBackup(record.data,record.revision);
  setError("");
  return {revision:backup.revision};
 }catch(err){
  if(err.status===401)onUnauthorized();
  setError(err.message||"The cloud backup could not be downloaded.");
  return false;
 }
}

export async function downloadCloudSave({user,request,downloadSaveBackup=downloadSaveAs,onUnauthorized,setError}){
 if(!user){setError("Sign in before downloading a cloud backup.");return false;}
 try{
  const record=await request("/api/cloud-save");
  if(!record?.data)throw new Error("This account does not have a saved cloud copy yet.");
  const backup=await downloadSaveBackup(record.data,record.revision);
  setError("");
  return {revision:backup.revision,updatedAt:record.updatedAt||null};
 }catch(err){
  if(err.status===401)onUnauthorized();
  setError(err.message||"The saved cloud copy could not be downloaded.");
  return false;
 }
}
