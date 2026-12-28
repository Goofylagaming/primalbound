import React,{useEffect,useState} from 'react';
import {grantAdminClient,claimAllPending,giftClaimReady,giftClaimHold,rememberClaimRequestId,clearClaimRequestId} from './grantAdminClient.js';
import './grantAdmin.css';

export function PendingGrantNoticeView({pending=[],busy=false,message='',onClaim,canClaim=true,hold='choose'}){
 if(!pending.length&&!message)return null;
 const count=pending.length;
 const waiting=count===1?'A gift is waiting on your account.':count+' gifts are waiting on your account.';
 const holdText=canClaim?'':hold==='sync'?' Save this device to the cloud before claiming it.':' Choose which save to keep before claiming it.';
 const text=message||waiting+holdText;
 return <div className="grant-notice" role="status">
  <p>{text}{pending[0]?.reason&&!message?' '+pending[0].reason:''}</p>
  {count>0&&canClaim&&<button type="button" disabled={busy} onClick={onClaim}>{busy?'Claiming…':'Claim'}</button>}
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
 const canClaim=giftClaimReady(cloud);
 const hold=giftClaimHold(cloud);
 const storage=typeof sessionStorage==='undefined'?null:sessionStorage;
 async function onClaim(){
  if(!accountId||!pending.length||busy||!canClaim)return;
  setBusy(true);setMessage('');
  const grantIds=pending.map(item=>item.id);
  const requestId=rememberClaimRequestId(accountId,storage,grantIds);
  try{
   await claimAllPending({
    client,accountId,grantIds,requestId,
    revision:cloud.cloudRecord?.revision??0,
    refreshRevision:()=>cloud.refreshRecord?.(),
    acceptSave:result=>cloud.acceptServerSave?.({data:result.save,revision:result.revision,updatedAt:result.updatedAt})
   });
   const next=await client.pending(accountId);
   setPending(next.pending||[]);
   if(next.pending?.length)setMessage('Claimed. More gifts are still waiting.');
   else{clearClaimRequestId(accountId,storage,grantIds);setMessage('Gift claimed.');}
  }catch(error){
   setMessage(error.slotsNeeded?'Your bag needs '+error.slotsNeeded+' more free spaces. The gift is still waiting.':error.needsSave?'Save your game to the cloud first. The gift is still waiting.':error.message||'The gift is still waiting.');
  }finally{setBusy(false);}
 }
 return <PendingGrantNoticeView pending={pending} busy={busy} message={message} onClaim={onClaim} canClaim={canClaim} hold={hold}/>;
}
