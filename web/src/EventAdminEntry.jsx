import React,{useEffect,useState} from 'react';
import {CalendarClock} from 'lucide-react';
import {eventAdminClient} from './eventAdminClient.js';
import GrantAdminEntry from './GrantAdminEntry.jsx';

/** Capability discovery is lazy with the account panel, and pinned to that account. */
export default function EventAdminEntry({accountId,onOpen,disabled=false}){
 const [authorized,setAuthorized]=useState(null);
 useEffect(()=>{
  const controller=new AbortController();let current=true;setAuthorized(null);
  if(accountId)eventAdminClient.status(controller.signal).then(result=>{
   if(current&&result.enabled&&result.authorized&&result.accountId===accountId)setAuthorized(accountId);
  }).catch(()=>{});
  return()=>{current=false;controller.abort();};
 },[accountId]);
 const eventButton=onOpen&&accountId&&authorized===accountId
  ?<button type="button" disabled={disabled} onClick={onOpen}><CalendarClock size={16}/> Event controls</button>
  :null;
 return <>{eventButton}<GrantAdminEntry accountId={accountId} disabled={disabled}/></>;
}
