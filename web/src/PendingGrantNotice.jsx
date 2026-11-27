import React,{useEffect,useState} from 'react';
import {grantAdminClient,claimPendingGrants} from './grantAdminClient.js';
import './grantAdmin.css';

export function PendingGrantNoticeView({pending=[],busy=false,message='',onClaim}){
 if(!pending.length&&!message)return null;
 const count=pending.length;
 const waiting=count===1?'A gift is waiting on your account.':count+' gifts are waiting on your account.';
 return <div className="grant-notice" role="status">
  <p>{message||waiting}{pending[0]?.reason&&!message?' '+pending[0].reason:''}</p>
  {count>0&&<button type="button" disabled={busy} onClick={onClaim}>{busy?'Claiming…':'Claim'}</button>}
 </div>;
}

export default function PendingGrantNotice({cloud,client=grantAdminClient}){
 const [pending,setPending]=useState([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const accountId=cloud?.user?.id;
 useEffect(()=>{
  const controller=new AbortController();let current=true;
  setPending([]);setMessage('');
  if(accountId)client.pending(accountId,controller.signal).then(result=>{if(current)setPending(result.pending||[]);}).catch(()=>{});
  return ()=>{current=false;controller.abort();};
 },[accountId,client]);
 async function onClaim(){
  if(!accountId||!pending.length||busy)return;
  setBusy(true);setMessage('');
  const requestId=globalThis.crypto?.randomUUID?.()||'claim-'+Date.now();
  try{
   await claimPendingGrants({
    client,accountId,grantIds:pending.map(item=>item.id),requestId,
    revision:cloud.cloudRecord?.revision??0,
    refreshRevision:()=>cloud.refreshRecord?.(),
    acceptSave:result=>cloud.acceptServerSave?.({data:result.save,revision:result.revision,updatedAt:result.updatedAt})
   });
   const next=await client.pending(accountId);
   setPending(next.pending||[]);
   setMessage(next.pending?.length?'Claimed. More gifts are still waiting.':'Gift claimed.');
  }catch(error){
   setMessage(error.slotsNeeded?'The bag needs '+error.slotsNeeded+' more slots. The gift is still waiting.':error.needsSave?'Upload a cloud save first. The gift is still waiting.':error.message||'The gift is still waiting.');
  }finally{setBusy(false);}
 }
 return <PendingGrantNoticeView pending={pending} busy={busy} message={message} onClaim={onClaim}/>;
}
