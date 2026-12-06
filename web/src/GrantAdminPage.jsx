import React,{useEffect,useMemo,useState} from 'react';
import {ArrowLeft,Gift,RefreshCw} from 'lucide-react';
import {grantAdminClient} from './grantAdminClient.js';
import './eventAdmin.css';
import './grantAdmin.css';

const EMPTY={bones:'',essence:'',shards:'',herbs:'',stones:'',insight:'',tonics:''};
const number=(value)=>value===''?undefined:Number(value);

export function GrantAdminWorkspace({accountId,catalogue,grants,audit,busy,message,preview,target,setTarget,player,setPlayer,cutoff,setCutoff,amounts,setAmounts,gearId,setGearId,gearCount,setGearCount,selected,setSelected,level,setLevel,reason,setReason,onPreview,onConfirm,onClose,onRefresh}){
 const currencies=catalogue?.currencies||[['bones','Bones'],['essence','Essence'],['shards','Shards'],['herbs','Herbs'],['stones','Stone'],['insight','Insight'],['tonics','Tonics']].map(([id,label])=>({id,label,cap:0}));
 return <section className="event-admin grant-admin" aria-labelledby="grant-admin-title">
  <header className="event-admin-hero"><div><span className="event-admin-eyebrow">Account gifts</span><h2 id="grant-admin-title" tabIndex={-1}>Gifts and compensation</h2><p>Preview a gift, then confirm it. Players claim it themselves. Nothing is written into a save until they do.</p></div><Gift className="event-admin-hero-icon" size={48} aria-hidden="true"/></header>
  <div className="event-admin-toolbar"><button type="button" disabled={busy} onClick={onClose}><ArrowLeft size={16}/> Back</button><button type="button" disabled={busy} onClick={onRefresh}><RefreshCw size={16}/> Refresh</button></div>
  <p className="event-admin-identity">Signed in as <strong>{accountId}</strong></p>
  {message&&<p role="alert" className="event-admin-alert">{message}</p>}
  <form className="event-admin-draft" onSubmit={event=>{event.preventDefault();onPreview();}}>
   <h3>Gift</h3>
   <label htmlFor="grant-target">Who receives it</label>
   <select id="grant-target" value={target} disabled={busy} onChange={event=>setTarget(event.target.value)}>
    <option value="player">Player</option>
    <option value="all">All current accounts</option>
    <option value="campaign">Compensation campaign</option>
   </select>
   {target==='player'&&<label>Player username or account id<input value={player} disabled={busy} onChange={event=>setPlayer(event.target.value)} aria-label="Player username or account id"/></label>}
   {target==='campaign'&&<label>Cutoff<input type="datetime-local" value={cutoff} disabled={busy} onChange={event=>setCutoff(event.target.value)} aria-label="Campaign cutoff"/></label>}
   <div className="grant-admin-grid">{currencies.map(item=><label key={item.id}>{item.label}{item.cap?` · up to ${item.cap}`:''}<input inputMode="numeric" aria-label={item.label} value={amounts[item.id]??''} disabled={busy} onChange={event=>setAmounts({...amounts,[item.id]:event.target.value.replace(/[^\d]/g,'')})}/></label>)}</div>
   <label htmlFor="grant-level">Gear level<input id="grant-level" inputMode="numeric" value={level} disabled={busy} onChange={event=>setLevel(event.target.value.replace(/[^\d]/g,''))}/></label>
   <div className="grant-admin-gear">
    <label>Catalogue gear<select aria-label="Catalogue gear" value={gearId} disabled={busy||!catalogue} onChange={event=>setGearId(event.target.value)}><option value="">{catalogue?'Choose a piece':'Loading catalogue…'}</option>{(catalogue?.gear||[]).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
    <label>Count<input aria-label="Gear count" inputMode="numeric" value={gearCount} disabled={busy} onChange={event=>setGearCount(event.target.value.replace(/[^\d]/g,''))}/></label>
    <button type="button" disabled={busy||!gearId} onClick={()=>{if(!gearId)return;setSelected([...selected,{baseId:gearId,count:Number(gearCount)||1}]);setGearId('');}}>Add gear</button>
   </div>
   {selected.length>0&&<ul className="grant-admin-selected">{selected.map((item,index)=><li key={item.baseId+index}><span>{item.baseId} · {item.count}</span><button type="button" disabled={busy} onClick={()=>setSelected(selected.filter((_,itemIndex)=>itemIndex!==index))}>Remove</button></li>)}</ul>}
   <label htmlFor="grant-reason">Reason<textarea id="grant-reason" value={reason} disabled={busy} rows={3} onChange={event=>setReason(event.target.value)}/></label>
   <div className="event-admin-actions"><button type="submit" className="event-admin-primary" disabled={busy}>Preview</button><button type="button" disabled={busy||!preview} onClick={onConfirm}>Confirm</button></div>
   {preview&&<p className="event-admin-muted">Preview only · Nothing saved yet · {preview.summary?.players??0} current account{preview.summary?.players===1?'':'s'}{preview.summary?.laterSignups?' · later signups before the cutoff are included':''}</p>}
  </form>
  <section className="event-admin-history" aria-labelledby="grant-list-title"><h3 id="grant-list-title">Gifts</h3>{grants.length===0?<p>No gifts recorded yet.</p>:<ol className="event-admin-audit-list">{grants.map(item=><li key={item.id}><article><header><h4>{item.kind}</h4><span>{item.pending} waiting · {item.claimed} claimed</span></header><p>{item.reason}</p></article></li>)}</ol>}</section>
  <section className="event-admin-history" aria-labelledby="grant-audit-title"><h3 id="grant-audit-title">Audit</h3>{audit.length===0?<p>No gift audit entries yet.</p>:<ol className="event-admin-audit-list">{audit.map(item=><li key={item.id}><article><header><h4>{item.action}</h4><span>{item.at}</span></header><p>{item.data?.reason||item.requestId}</p></article></li>)}</ol>}</section>
 </section>;
}

export function grantRequest({target,player,cutoff,amounts,selected,level,reason}){
 const currencies=Object.fromEntries(Object.entries(amounts).map(([key,value])=>[key,number(value)]).filter(([,value])=>Number.isSafeInteger(value)&&value>0));
 const body={reason,level:number(level)||1,currencies,gear:selected};
 if(target==='player'){
  const value=player.trim();
  body.target=/^[0-9a-f-]{36}$/i.test(value)?{type:'player',userId:value}:{type:'player',username:value};
 }else if(target==='campaign')body.target={type:'campaign',cutoff:cutoff?new Date(cutoff).toISOString():''};
 else body.target={type:'all'};
 return body;
}

export default function GrantAdminPage({accountId,onClose,client=grantAdminClient}){
 const [catalogue,setCatalogue]=useState(null);
 const [grants,setGrants]=useState([]);
 const [audit,setAudit]=useState([]);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState('');
 const [preview,setPreview]=useState(null);
 const [target,setTarget]=useState('player');
 const [player,setPlayer]=useState('');
 const [cutoff,setCutoff]=useState('');
 const [amounts,setAmounts]=useState(EMPTY);
 const [gearId,setGearId]=useState('');
 const [gearCount,setGearCount]=useState('1');
 const [selected,setSelected]=useState([]);
 const [level,setLevel]=useState('1');
 const [reason,setReason]=useState('');
 const form=useMemo(()=>({target,player,cutoff,amounts,selected,level,reason}),[target,player,cutoff,amounts,selected,level,reason]);
 function edit(update){setPreview(null);update();}
 async function refresh(){
  const [listed,history]=await Promise.all([client.grants(accountId),client.audit(accountId)]);
  setGrants(listed.grants||[]);setAudit(history.entries||[]);
 }
 useEffect(()=>{
  const controller=new AbortController();let current=true;
  client.catalogue(accountId,controller.signal).then(result=>{if(current)setCatalogue(result);}).catch(error=>{if(current)setMessage(error.message);});
  refresh().catch(error=>{if(current)setMessage(error.message);});
  return ()=>{current=false;controller.abort();};
 },[accountId]);
 async function onPreview(){
  setBusy(true);setMessage('');
  try{setPreview(await client.preview(accountId,grantRequest(form)));}
  catch(error){setPreview(null);setMessage(error.message);}
  finally{setBusy(false);}
 }
 async function onConfirm(){
  if(!preview)return;
  setBusy(true);setMessage('');
  const requestId=globalThis.crypto?.randomUUID?.()||'grant-'+Date.now();
  const payload={requestId,previewId:preview.previewId,grant:preview.grant};
  try{
   const result=preview.grant.target.type==='player'?await client.grant(accountId,payload):await client.grantAll(accountId,payload);
   setPreview(null);setMessage(result.replayed?'This gift was already confirmed.':'Gift recorded. Players claim it from the outpost.');
   await refresh();
  }catch(error){setMessage(error.message);}
  finally{setBusy(false);}
 }
 const workspace=<GrantAdminWorkspace accountId={accountId} catalogue={catalogue} grants={grants} audit={audit} busy={busy} message={message} preview={preview} target={target} setTarget={value=>edit(()=>setTarget(value))} player={player} setPlayer={value=>edit(()=>setPlayer(value))} cutoff={cutoff} setCutoff={value=>edit(()=>setCutoff(value))} amounts={amounts} setAmounts={value=>edit(()=>setAmounts(value))} gearId={gearId} setGearId={setGearId} gearCount={gearCount} setGearCount={setGearCount} selected={selected} setSelected={value=>edit(()=>setSelected(value))} level={level} setLevel={value=>edit(()=>setLevel(value))} reason={reason} setReason={value=>edit(()=>setReason(value))} onPreview={onPreview} onConfirm={onConfirm} onClose={onClose} onRefresh={()=>refresh().catch(error=>setMessage(error.message))}/>;
 return <div className="grant-admin-overlay"><div className="grant-admin-sheet">{workspace}</div></div>;
}
