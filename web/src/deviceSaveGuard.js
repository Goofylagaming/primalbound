import {serializeSave} from "./saveEncoding.js";
import {archivePreviousFormat} from "./saveFormatArchive.js";
export function deviceSaveLockName(saveKey){return "primalbound-device-save:"+saveKey;}
export function loadConflictSummary(){return import("./saveConflictSummary.js");}
export function rememberDevicePlayed(storage){return loadConflictSummary().then(m=>m.noteDevicePlayedAt(storage));}

function browserLocks(){return globalThis.window?.navigator?.locks;}

export function withDeviceSaveLock(saveKey,operation,locks=browserLocks()){
 if(locks?.request)return locks.request(deviceSaveLockName(saveKey),{mode:"exclusive"},operation);
 return operation();
}

/** Guard one browser save key against stale tabs and serialize cooperating writes. */
export function createDeviceSaveGuard(storage,saveKey,onConflict=()=>{},locks=browserLocks()){
 let expectedRaw=null,conflicted=false,generation=0;
 try{expectedRaw=storage?.getItem(saveKey)??null;}catch{}
 const setConflict=value=>{
  if(conflicted===value)return;
  conflicted=value;
  try{onConflict(value);}catch{}
 };
 const readCurrent=()=>storage?.getItem(saveKey)??null;
 function check(){
  if(conflicted||!storage)return false;
  try{
   if(readCurrent()!==expectedRaw){setConflict(true);return false;}
   return true;
  }catch{return false;}
 }
 function handleStorageEvent(event){
  if(!event||(event.key!==saveKey&&event.key!==null)||!storage)return;
  try{if(readCurrent()!==expectedRaw)setConflict(true);}catch{setConflict(true);}
 }
 function acceptRaw(raw){
  if(raw!==null&&typeof raw!=="string")return false;
  if(!storage)return false;
  try{
   if(readCurrent()!==raw){setConflict(true);return false;}
   expectedRaw=raw;
   generation++;
   setConflict(false);
   return true;
  }catch{return false;}
 }
 function acceptSave(save){
  let serialized;
  try{serialized=serializeSave(save);}catch{return false;}
  return typeof serialized==="string"&&acceptRaw(serialized);
 }
 async function write(save){
  if(!storage||conflicted)return {ok:false,conflict:conflicted};
  let serialized;
  try{serialized=serializeSave(save);}catch{return {ok:false,conflict:false};}
  if(typeof serialized!=="string")return {ok:false,conflict:false};
  const request=++generation;
  const persist=()=>{
   if(request!==generation||conflicted)return {ok:false,conflict:conflicted};
   try{
    if(readCurrent()!==expectedRaw){setConflict(true);return {ok:false,conflict:true};}
    archivePreviousFormat(storage,saveKey,expectedRaw,save);
    if(readCurrent()!==expectedRaw){setConflict(true);return {ok:false,conflict:true};}
    storage.setItem(saveKey,serialized);
    const written=readCurrent();
    if(written!==serialized){if(written!==expectedRaw)setConflict(true);return {ok:false,conflict:conflicted};}
    expectedRaw=serialized;
    return {ok:true,conflict:false};
   }catch{return {ok:false,conflict:false};}
  };
  try{const result=await withDeviceSaveLock(saveKey,persist,locks);if(result?.ok)await rememberDevicePlayed(storage);return result;}catch{return {ok:false,conflict:false};}
 }
 return {check,handleStorageEvent,acceptRaw,acceptSave,write,isConflicted:()=>conflicted,expectedRaw:()=>expectedRaw};
}
