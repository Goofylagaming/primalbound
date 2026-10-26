import React,{useMemo} from "react";
import {Download} from "lucide-react";
import {listDeviceSaveRecoveryCopies} from "./deviceSaveArchives.js";

export default function DeviceRecoveryCopies({saveKey}){
 const copies=useMemo(()=>{
  let storage=null;
  try{storage=globalThis.localStorage}catch{}
  return listDeviceSaveRecoveryCopies(storage,saveKey);
 },[saveKey]);
 if(!copies.length)return null;
 function downloadCopy(raw,index){
  const blob=new Blob([raw],{type:"text/plain;charset=utf-8"});
  const url=URL.createObjectURL(blob),anchor=document.createElement("a");
  anchor.href=url;anchor.download="primalbound-device-recovery-"+(index+1)+".txt";anchor.click();URL.revokeObjectURL(url);
 }
 return <section className="save-tools panel" aria-labelledby="device-recovery-copies-title">
  <h3 id="device-recovery-copies-title">SAVED DEVICE RECOVERY COPIES</h3>
  <p>These original copies remain on this browser after you continue. Download any copy you want to keep outside this device.</p>
  {copies.map((copy,index)=><button type="button" key={copy.key} onClick={()=>downloadCopy(copy.raw,index)}><Download size={16}/> DOWNLOAD RECOVERY COPY {index+1}</button>)}
 </section>;
}
