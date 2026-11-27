/** Player-facing comparison for a Web save. Device metadata stays out of the save. */
export const WORLD_SAVE_NOTE="Primalbound World saves stay in that game. This account never reads or merges them.";
export const DEVICE_ID_KEY="primalbound-device-id";
export const DEVICE_LABEL_KEY="primalbound-device-label";
export const PLAYED_AT_KEY="primalbound-device-played-at";
export const cloudBaseKey=id=>"primalbound-cloud-base-"+id;

export function cleanDeviceLabel(value){
 if(typeof value!=="string")return null;
 const label=value.replace(/\s+/g," ").trim();
 if(label.length<1||label.length>40||/[\u0000-\u001f\u007f<>]/.test(label))return null;
 return label;
}
export function validDeviceId(value){
 return typeof value==="string"&&/^[A-Za-z0-9_-]{16,64}$/.test(value);
}
export function countCreatures(save){
 if(!Array.isArray(save?.dinos))return 0;
 return save.dinos.filter(dino=>dino&&dino.owned===true&&dino.retired!==true).length;
}
export function countGear(save){
 const items=save?.inventory?.items;
 if(!Array.isArray(items))return 0;
 if(items.length===2&&items[0]==="g1"&&items[1]&&typeof items[1]==="object"&&Number.isSafeInteger(items[1].n)&&items[1].n>=0)return items[1].n;
 return items.length;
}
export function formatPlayedAest(value){
 if(value==null||value==="")return "Not recorded";
 const date=value instanceof Date?value:new Date(value);
 if(Number.isNaN(date.getTime()))return "Not recorded";
 return new Intl.DateTimeFormat("en-AU",{timeZone:"Australia/Brisbane",dateStyle:"medium",timeStyle:"short",hourCycle:"h23"}).format(date)+" AEST";
}
export function saveConflictSummary(save,{playedAt=null,deviceLabel="This browser"}={}){
 const stage=Number.isSafeInteger(save?.stage)?Math.max(1,save.stage-1):null;
 return {
  stage,
  stageLabel:stage==null?"Unknown stage":"Stage "+stage,
  playedAt:formatPlayedAest(playedAt),
  creatures:countCreatures(save),
  gear:countGear(save),
  deviceLabel:cleanDeviceLabel(deviceLabel)||"This browser",
 };
}

/** How this device may treat the account save without asking.
 * A signed-out browser must choose when its campaign differs, even if a stored revision still matches.
 * A connected browser with that same revision is continuing the cloud save, so pending edits sync instead.
 */
export function cloudSyncDecision({baseRevision=null,cloudRevision=0,sameSave=false,cloudExists=false,connected=false}={}){
 if(!cloudExists||cloudRevision===0)return "link";
 if(sameSave)return "adopt";
 if(connected&&baseRevision===cloudRevision)return "continue";
 return "choose";
}

/** Labels and times only. Device ids are not part of the player view. */
export function ensureDeviceId(storage){
 if(!storage)return null;
 try{
  const existing=storage.getItem(DEVICE_ID_KEY);
  if(validDeviceId(existing))return existing;
  const bytes=globalThis.crypto?.getRandomValues?.(new Uint8Array(16));
  const id=bytes?[...bytes].map(byte=>byte.toString(16).padStart(2,"0")).join(""):null;
  if(!validDeviceId(id))return null;
  storage.setItem(DEVICE_ID_KEY,id);
  return id;
 }catch{return null;}
}
export function readCloudBase(storage,id){
 if(!storage||typeof id!=="string")return null;
 const value=Number(storage.getItem(cloudBaseKey(id)));
 return Number.isSafeInteger(value)&&value>=0?value:null;
}
export function writeCloudBase(storage,id,revision){
 if(!storage||typeof id!=="string"||!Number.isSafeInteger(revision)||revision<0)return false;
 try{storage.setItem(cloudBaseKey(id),String(revision));return true;}catch{return false;}
}
/** Sign-out forgets only this account's remembered revision. Another account on this browser keeps its own. */
export function clearCloudBase(storage,id){
 if(!storage||typeof id!=="string"||!id)return false;
 try{storage.removeItem(cloudBaseKey(id));return storage.getItem(cloudBaseKey(id))==null;}catch{return false;}
}
export function readDevicePlayedAt(storage){
 if(!storage)return null;
 try{const value=storage.getItem(PLAYED_AT_KEY);return typeof value==="string"&&value?value:null;}catch{return null;}
}
/** Replace the stored time on every confirmed local save. A missing key is not a permanent first visit. */
export function noteDevicePlayedAt(storage,when=new Date()){
 if(!storage)return false;
 const value=when instanceof Date?when.toISOString():typeof when==="string"?when:null;
 if(!value||Number.isNaN(Date.parse(value)))return false;
 try{storage.setItem(PLAYED_AT_KEY,value);return storage.getItem(PLAYED_AT_KEY)===value;}catch{return false;}
}
export function cloudReadHeaders(path,method,storage){
 if(path!=="/api/cloud-save"||method!=="GET")return {};
 const id=ensureDeviceId(storage);
 return id?{"x-primalbound-device":id}:{};
}
/** A blocked device restore stays connected and confirmed. Only a stale-revision conflict is unconfirmed. */
export function cloudRestoreFailure(error){
 const blocked=error?.blocked===true;
 const stale=error?.status===409&&error?.conflict===true&&!blocked;
 return {message:error?.message||"",disconnect:stale,sync:blocked?"saved":"error"};
}
export function publicDeviceList(rows,currentId=null){
 if(!Array.isArray(rows))return [];
 return rows.map(row=>{
  const entry={
   label:cleanDeviceLabel(row?.label)||"Unnamed device",
   lastSyncedAt:row?.last_synced_at||row?.lastSyncedAt||null,
   lastRevision:Number.isSafeInteger(row?.last_revision)?row.last_revision:Number.isSafeInteger(row?.lastRevision)?row.lastRevision:0,
   separate:row?.sync_state==="separate"||row?.separate===true,
   thisDevice:Boolean(currentId)&&row?.device_id===currentId,
  };
  return entry;
 });
}
