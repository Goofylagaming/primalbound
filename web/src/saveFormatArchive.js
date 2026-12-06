import {SAVE_FORMAT_VERSION} from './saveVersion.js';
/** Preserve exact pre-update bytes before the first upgraded device write.
 * Format 34, 35 and 36 saves are archived by this same check when a newer format is written. */
export function archivePreviousFormat(storage,key,raw,save){
 if(raw===null||save?.version!==SAVE_FORMAT_VERSION)return;
 const old=JSON.parse(raw),version=old?.version??0;
 if(!Number.isSafeInteger(version)||version<0||version>SAVE_FORMAT_VERSION)throw Error('The previous save format could not be verified. Its original was kept.');
 if(version===SAVE_FORMAT_VERSION)return;
 const prefix=key+'-format-backup';
 for(let i=1;i<=100;i++){
  const backup=i===1?prefix:prefix+'-'+i,value=storage.getItem(backup);
  if(value===raw)return;
  if(value!==null)continue;
  storage.setItem(backup,raw);if(storage.getItem(backup)!==raw)throw Error('The original save backup could not be confirmed.');return;
 }
 throw Error('Download an original recovery copy before updating this save.');
}
