import React,{useEffect,useRef,useState} from 'react';
import {GEAR_MAX_LEVEL,gearDefinition,EQUIPMENT_SLOTS,inventoryCapacity} from './equipmentCatalog.js';
import {reviewGearForge,forgeAffordability} from './gearForge.js';
import {savedGearIds,gearOwners} from './gearProtection.js';
import './gearForge.css';

const modes=[['upgrade','Upgrade levels'],['duplicate','Use duplicate'],['reforge','Reforge set slot'],['salvage','Salvage spares']];
const number=value=>value.toLocaleString('en-AU');
const price=value=>`${number(value.bones)} Bones · ${number(value.stones)} Stone`;
const stats=value=>`${number(value.attack)} Attack · ${number(value.hp)} Health`;
export default function GearForgePanel({save,onAction,battleActive=false}){
 const [kind,setKind]=useState('upgrade'),[uid,setUid]=useState(''),[donorUid,setDonor]=useState(''),[toLevel,setLevel]=useState(2),[slot,setSlot]=useState('hide');
 const [selected,setSelected]=useState([]),[query,setQuery]=useState(''),[page,setPage]=useState(0),[planned,setPlanned]=useState(null);
 const [message,setMessage]=useState(''),[busy,setBusy]=useState(false),[ack,setAck]=useState(false),busyRef=useRef(false),reviewRef=useRef(null);
 const items=save.inventory?.items||[],presets=savedGearIds(save);
 const selectedItem=items.find(item=>item.uid===uid),definition=gearDefinition(selectedItem?.baseId);
 const protectedItem=item=>item.locked===true||presets.has(item.uid)||gearOwners(save,item.uid).length>0;
 const flags=item=>[item.locked?'Locked':'',gearOwners(save,item.uid).length?'Equipped':'',presets.has(item.uid)?'Saved build':''].filter(Boolean).join(' · ');
 const label=item=>`${gearDefinition(item.baseId)?.name||item.baseId} · Lv ${item.level} · ${item.uid.slice(-8)}${flags(item)?' · '+flags(item):''}`;
 const choices=items.filter(item=>gearDefinition(item.baseId)?.name.toLowerCase().includes(query.trim().toLowerCase()));
 const donorOptions=selectedItem?items.filter(item=>item.uid!==uid&&item.baseId===selectedItem.baseId&&item.level===1&&!protectedItem(item)):[];
 const blocked=battleActive||!!save.offlineJourney;
 const current=planned?reviewGearForge(save,planned.review.choice,{battleActive}):null;
 const reviewIsCurrent=!!(planned&&current?.ok&&JSON.stringify(current.review)===JSON.stringify(planned.review));
 const affordable=planned?forgeAffordability(save,planned.review.cost):null;
 const destructive=planned&&planned.review.choice.kind!=='upgrade';
 const pageCount=Math.max(1,Math.ceil(choices.length/30)),shownPage=Math.min(page,pageCount-1),shown=choices.slice(shownPage*30,shownPage*30+30);
 function clear(){setPlanned(null);setAck(false);setMessage('');}
 function choose(value){clear();setUid(value);setDonor('');const item=items.find(x=>x.uid===value);setLevel(Math.min(GEAR_MAX_LEVEL,(item?.level||1)+1));setSlot(gearDefinition(item?.baseId)?.slot==='hide'?'fang':'hide');}
 useEffect(()=>{if(planned&&!reviewIsCurrent){setPlanned(null);setAck(false);setMessage(current?.reason||'These items or saved builds changed. Review the forge again.');}},[planned,reviewIsCurrent,current?.reason]);
 useEffect(()=>{if(planned){reviewRef.current?.scrollIntoView({block:'nearest'});reviewRef.current?.focus({preventScroll:true});}},[planned]);
 function review(){
  const request=kind==='salvage'?{kind,uids:selected}:kind==='upgrade'?{kind,uid,toLevel}:kind==='duplicate'?{kind,uid,donorUid}:{kind,uid,slot};
  const result=reviewGearForge(save,request,{battleActive});setAck(false);
  if(result.ok){setPlanned(result);setMessage('');}else{setPlanned(null);setMessage(result.reason);}
 }
 async function confirm(){
  if(busyRef.current||!reviewIsCurrent||!affordable?.ok||(destructive&&!ack))return;
  busyRef.current=true;setBusy(true);
  try{const result=await onAction(planned);setMessage(result?.ok?'Forge complete. The reviewed changes were applied.':result?.reason||'The forge did not commit. Review again.');setPlanned(null);setAck(false);if(result?.ok)setSelected([]);}
  catch{setMessage('The forge could not complete. Check your items before trying again.');setPlanned(null);}
  finally{busyRef.current=false;setBusy(false);}
 }
 function spareCommon(){clear();setSelected(items.filter(item=>!protectedItem(item)&&item.level===1&&gearDefinition(item.baseId)?.rarity==='Common').map(item=>item.uid));}
 return <section className="gf-panel" aria-label="Gear Forge">
  <header className="gf-heading"><div><p className="gf-eyebrow">W64 · GEAR FORGE</p><h2>Refine your next build.</h2><p>Plan the exact cost and result before committing. No random rolls, automatic spending or item creation.</p></div><div className="gf-wallet"><strong>{number(save.bones)} Bones</strong><span>{number(save.idle?.stones||0)} Stone</span><small>{items.length}/{inventoryCapacity(save)} gear slots</small></div></header>
  <div className="gf-modes" aria-label="Forge actions">{modes.map(([id,title])=><button type="button" key={id} aria-pressed={kind===id} disabled={busy} onClick={()=>{clear();setKind(id);}}>{title}</button>)}</div>
  <p className="gf-safety">Locked gear can be upgraded. Equipped, locked and saved-build items cannot be consumed or reforged. Replace or remove a saved preset to release its item.</p>
  {blocked&&<p role="status">{battleActive?'Close the current battle before using the forge.':'Resolve or cancel the prepared Offline Journey before using the forge.'}</p>}
  <p role="status" className="gf-message">{message}</p>
  <fieldset disabled={busy||blocked} className="gf-controls"><legend>{modes.find(([id])=>id===kind)[1]}</legend>
   <label>Find equipment<input aria-label="Find forge equipment" value={query} onChange={e=>{setQuery(e.target.value);setPage(0);}} placeholder="Search gear name"/></label>
   {kind!=='salvage'?<><label>Equipment to improve<select aria-label="Forge equipment" value={uid} onChange={e=>choose(e.target.value)}><option value="">Choose an exact owned item</option>{[...(selectedItem&&!choices.some(x=>x.uid===uid)?[selectedItem]:[]),...choices].map(item=><option key={item.uid} value={item.uid}>{label(item)}</option>)}</select></label>
    {kind==='upgrade'&&<><p>Raise an item directly to your chosen level. The cost is the sum of normal upgrades—no surcharge or discount.</p><label>Target level<select aria-label="Forge target level" value={toLevel} onChange={e=>{clear();setLevel(Number(e.target.value));}}>{Array.from({length:GEAR_MAX_LEVEL},(_,i)=>i+1).map(level=><option value={level} key={level} disabled={level<=(selectedItem?.level||1)}>Level {level}</option>)}</select></label></>}
    {kind==='duplicate'&&<><p>Consume one unlocked, unequipped level-one duplicate of the exact set piece and tier. Pay the normal Bones cost for one level; no Stone is spent.</p><label>Spare to consume<select aria-label="Forge duplicate" value={donorUid} onChange={e=>{clear();setDonor(e.target.value);}}><option value="">Choose a spare item</option>{donorOptions.map(item=><option key={item.uid} value={item.uid}>{label(item)}</option>)}</select></label>{!donorOptions.length&&<p>No eligible spare for this item. Saved-build pieces are protected.</p>}</>}
    {kind==='reforge'&&<><p>Convert an unused level-one set piece to another slot in the same set and tier. It keeps its identity and stays level one. Cost: 600 Bones and 15 Stone per tier. Clear that tier’s unlock stage first.</p><label>New equipment slot<select aria-label="Reforge slot" value={slot} onChange={e=>{clear();setSlot(e.target.value);}}>{EQUIPMENT_SLOTS.map(entry=><option key={entry.id} value={entry.id} disabled={entry.id===definition?.slot}>{entry.label}</option>)}</select></label></>}
   </>:<><p>Choose exact items to permanently salvage. Quick selection includes only unused level-one Common gear; upgraded and higher-rarity items require manual selection.</p><div className="gf-actions"><button type="button" onClick={spareCommon}>Select safe Common spares</button><button type="button" onClick={()=>{clear();setSelected([]);}}>Clear salvage selection</button></div>
    <div className="gf-items">{shown.map(item=><label key={item.uid}><input type="checkbox" aria-label={`Salvage ${item.uid}`} disabled={protectedItem(item)} checked={selected.includes(item.uid)} onChange={()=>{clear();setSelected(ids=>ids.includes(item.uid)?ids.filter(id=>id!==item.uid):[...ids,item.uid]);}}/><span>{label(item)}</span></label>)}{!shown.length&&<p>No matching equipment.</p>}</div>
    <div className="gf-actions"><button type="button" disabled={shownPage===0} onClick={()=>setPage(shownPage-1)}>Previous items</button><span>Page {shownPage+1} of {pageCount} · {selected.length} selected across all pages</span><button type="button" disabled={shownPage+1===pageCount} onClick={()=>setPage(shownPage+1)}>Next items</button></div>
   </>}
   <button type="button" className="gf-primary" onClick={review}>Review forge changes</button>
  </fieldset>
  {planned&&<section className="gf-review" aria-label="Forge review" tabIndex={-1} ref={reviewRef} onKeyDown={e=>{if(e.key==='Escape'&&!busyRef.current){setPlanned(null);setAck(false);}}}>
   <h3>Review before committing</h3><p><strong>Cost: {price(planned.review.cost)}</strong></p>{kind==='salvage'&&<p><strong>Receive: {price(planned.review.reward)}</strong> · {planned.review.removed.length} slots freed</p>}
   {planned.review.inputs.map(item=>{const after=planned.review.outputs.find(output=>output.uid===item.uid);return <article key={item.uid}><strong>{item.name} · Lv {item.level}</strong><small>Item {item.uid}</small><p>{after?`${stats(item.numbers)} → ${stats(after.numbers)}`:'Permanently consumed'}{after&&<><br/>{after.name} · Lv {after.level}</>}</p></article>;})}
   {planned.review.wearerStats.map(row=><p key={row.id}>Equipment contribution for {save.dinos.find(d=>d.id===row.id)?.name||row.id}: {stats(row.before)} → {stats(row.after)}. Not a combat win prediction.</p>)}
   {destructive&&<label className="gf-ack"><input type="checkbox" checked={ack} disabled={busy} onChange={e=>setAck(e.target.checked)}/>I understand the listed item changes are permanent.</label>}
   {!affordable?.ok&&<p role="alert">{affordable?.reason}</p>}
   <div className="gf-actions"><button type="button" disabled={busy} onClick={()=>{setPlanned(null);setAck(false);}}>Cancel forge review</button><button type="button" className="gf-primary" disabled={busy||!reviewIsCurrent||!affordable?.ok||(destructive&&!ack)} onClick={confirm}>Confirm forge changes</button></div>
  </section>}
 </section>;
}
