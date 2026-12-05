import React,{useEffect,useState} from 'react';
import {Gift} from 'lucide-react';
import {grantAdminClient} from './grantAdminClient.js';
import GrantAdminPage from './GrantAdminPage.jsx';

/** Shown only after the server says this signed-in account may give gifts. */
export default function GrantAdminEntry({accountId,disabled=false,client=grantAdminClient}){
 const [authorized,setAuthorized]=useState(null);
 const [open,setOpen]=useState(false);
 useEffect(()=>{
  const controller=new AbortController();let current=true;
  setAuthorized(null);setOpen(false);
  if(accountId)client.status(controller.signal).then(result=>{
   if(current&&result.enabled&&result.authorized&&result.accountId===accountId)setAuthorized(accountId);
  }).catch(()=>{});
  return ()=>{current=false;controller.abort();};
 },[accountId,client]);
 if(!accountId||authorized!==accountId)return null;
 return <>
  <button type="button" disabled={disabled} onClick={()=>setOpen(true)}><Gift size={16}/> Gifts</button>
  {open&&<GrantAdminPage accountId={accountId} onClose={()=>setOpen(false)} client={client}/>}
 </>;
}
