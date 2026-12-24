import {newSave,restore,species} from "./game.js";
import {assertSupportedSaveVersion} from "./saveVersion.js";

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
 if(raw===null){
  // A brand-new game starts The Lost Outpost. storyMarker.js reads this mark; without it, everything is open.
  try{storage.setItem("primalbound-outpost-story",'{"guest":0}')}catch{}
  return {save:newSave(now),recovery:null};
 }
 try{
  const parsed=JSON.parse(raw);
  if(!parsed||typeof parsed!=="object"||Array.isArray(parsed))throw new Error("Unrecognized save.");
  assertSupportedSaveVersion(parsed);
  if(!Array.isArray(parsed.dinos)||!parsed.dinos.length||!parsed.dinos.some(d=>d&&species.some(s=>s.id===d.id))||!Number.isFinite(Number(parsed.stage))||Number(parsed.stage)<1)throw new Error("Unrecognized save.");
  return {save:restore(parsed),recovery:null};
 }catch(error){
  const backupKey=archiveUnreadableSave(storage,saveKey,raw);
  return {save:newSave(now),recovery:{raw,backupKey,archived:Boolean(backupKey),downloaded:false,
   reason:error?.code==="UNSUPPORTED_SAVE_VERSION"?"newer-version":error?.code==="INVALID_SAVE_VERSION"?"invalid-version":"unreadable"}};
 }
}
