import React,{useEffect,useState} from 'react';
import {playerCountClient} from './playerCountClient.js';
import './playerCounts.css';

const number=new Intl.NumberFormat('en-AU');
const show=value=>Number.isSafeInteger(value)&&value>=0?number.format(value):'—';

function rows(accounts,active,sessions){
 return [
  ['Accounts',accounts?.total],
  ['Created in the last 24 hours',accounts?.last24h],
  ['Created in the last 7 days',accounts?.last7d],
  ['Created in the last 30 days',accounts?.last30d],
  ['Cloud saves updated in the last 24 hours',active?.last24h],
  ['Cloud saves updated in the last 7 days',active?.last7d],
  ['Cloud saves updated in the last 30 days',active?.last30d],
  ['Open sessions',sessions],
 ];
}

function CountBlock({title,accounts,active,sessions}){
 return <section><h3>{title}</h3><dl>{rows(accounts,active,sessions).map(([label,value])=><React.Fragment key={label}><dt>{label}</dt><dd>{show(value)}</dd></React.Fragment>)}</dl></section>;
}

export function PlayerCountsPanel({report,onClose,onRefresh,busy=false,message=''}){
 return <section className="player-counts" aria-label="Player counts">
  <div className="player-counts-bar"><h2>Player counts</h2><button type="button" onClick={onClose}>Close</button></div>
  <p>Names, emails and account ids are not included. Figures can be up to a minute old.</p>
  {message?<p role="alert">{message}</p>:null}
  <CountBlock title="All accounts" accounts={report.accounts} active={report.activeAccounts} sessions={report.unexpiredSessions}/>
  <CountBlock title="Excluding your account" accounts={report.excludingYou?.accounts} active={report.excludingYou?.activeAccounts} sessions={report.excludingYou?.unexpiredSessions}/>
  {onRefresh?<button type="button" disabled={busy} onClick={onRefresh}>Refresh</button>:null}
 </section>;
}

export default function PlayerCountsEntry({accountId,disabled=false,client=playerCountClient}){
 const [report,setReport]=useState(null);
 const [open,setOpen]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 useEffect(()=>{
  const controller=new AbortController();let current=true;
  setReport(null);setOpen(false);setMessage('');
  if(accountId)client.counts(accountId,controller.signal).then(result=>{if(current&&result)setReport(result);}).catch(()=>{});
  return()=>{current=false;controller.abort();};
 },[accountId,client]);
 async function refresh(){
  setBusy(true);setMessage('');
  try{
   const next=await client.counts(accountId);
   if(next)setReport(next);
   else{setReport(null);setOpen(false);}
  }catch(error){setMessage(error.message||'Player counts could not be loaded.');}
  finally{setBusy(false);}
 }
 if(!accountId||!report)return null;
 return <>
  <button type="button" disabled={disabled} aria-expanded={open} onClick={()=>setOpen(value=>!value)}>Player counts</button>
  {open&&<PlayerCountsPanel report={report} busy={busy||disabled} message={message} onClose={()=>setOpen(false)} onRefresh={refresh}/>}
 </>;
}
