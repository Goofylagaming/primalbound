import {newSave} from "./game.js";
import {inspectSaveImport} from "./saveTransfer.js";

export function safeLocalStorage(){try{return globalThis.localStorage}catch{return null}}

function archiveUnreadableSave(storage,saveKey,raw){
 if(!storage)return null;
 const prefix=saveKey+"-unreadable-backup";
 for(let index=0;index<100;index++){
  const key=index===0?prefix:prefix+"-"+(index+1);
  try{
   const existing=storage.getItem(key);
   if(existing===raw)return key;
   if(existing!==null)continue;
   storage.setItem(key,raw);
   if(storage.getItem(key)===raw)return key;
  }catch{return null;}
 }
 return null;
}

export function loadDeviceSave(storage,saveKey,now=Date.now()){
 if(!storage)return {save:newSave(now),recovery:{raw:null,backupKey:null,archived:false,downloaded:false,reason:"storage"}};
 let raw;
 try{raw=storage.getItem(saveKey)??null}catch{return {save:newSave(now),recovery:{raw:null,backupKey:null,archived:false,downloaded:false,reason:"storage"}};}
 if(raw===null)return {save:newSave(now),recovery:null};
 try{
  const parsed=JSON.parse(raw);
  if(parsed===null)return {save:newSave(now),recovery:null};
  return {save:inspectSaveImport(parsed).restored,recovery:null};
 }catch{
  const backupKey=archiveUnreadableSave(storage,saveKey,raw);
  return {save:newSave(now),recovery:{raw,backupKey,archived:Boolean(backupKey),downloaded:false}};
 }
}
