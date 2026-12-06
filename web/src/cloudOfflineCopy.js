import {inspectSaveImport} from "./saveTransfer.js";

const LAST_ACCOUNT_KEY="primalbound-cloud-last-account";
const ACCOUNT_BACKUP=id=>"primalbound-cloud-local-"+id;
const ACCOUNT_BACKUP_SAVED_AT=id=>ACCOUNT_BACKUP(id)+"-saved-at";
const SAFE_ACCOUNT_ID=/^[A-Za-z0-9_-]{1,128}$/;

export function readOfflineAccountCopy(storage){
 if(!storage)return null;
 try{
  const id=storage.getItem(LAST_ACCOUNT_KEY);
  if(typeof id!=="string"||!SAFE_ACCOUNT_ID.test(id))return null;
  const key=ACCOUNT_BACKUP(id),raw=storage.getItem(key);
  if(!raw)return null;
  const {restored,summary,warning}=inspectSaveImport(JSON.parse(raw));
  const savedAtRaw=storage.getItem(ACCOUNT_BACKUP_SAVED_AT(id)),parsedSavedAt=Number(savedAtRaw);
  return {key,raw,restored,summary,warning,savedAt:Number.isFinite(parsedSavedAt)&&parsedSavedAt>0?parsedSavedAt:null,savedAtRaw};
 }catch{return null;}
}
