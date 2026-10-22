import React,{useEffect,useRef,useState} from 'react';
import {Users,Save,Shield,Check,Trash2,Pencil,RefreshCw,ArrowRight,AlertTriangle,X} from 'lucide-react';
import {PACK_PRESET_LIMIT,PACK_NAME_LIMIT,packPresetsView} from './packPresets.js';
import {speciesForDino,money,expeditionAscension} from './game.js';
import {combatPower} from './endgame.js';
import {growthPercent} from './growth.js';
const title=d=>d?.unavailable?'Unavailable companion':d?.name||speciesForDino(d)?.name||d?.id||'Companion';
export default function PackPresetsPanel({save,onAction,onToggle,disabled=false}){
 const [expanded,setExpanded]=useState(()=>typeof window==='undefined'||window.matchMedia('(min-width:761px)').matches);
 const [name,setName]=useState(''),[editing,setEditing]=useState(null),[rename,setRename]=useState(''),[review,setReview]=useState(null);
 const reviewRef=useRef(null),view=packPresetsView(save);
 const active=save.dinos.filter(d=>d.owned&&save.active.includes(d.id));
 useEffect(()=>{if(review)reviewRef.current?.focus();},[review]);
 const reviewNames=review?.members?.map(id=>title(save.dinos.find(d=>d.id===id)||{id,unavailable:true})).join(' · ');
 function create(e){e.preventDefault();if(onAction({type:'store',name,members:[...save.active]}))setName('');}
 function confirm(){if(onAction(review))setReview(null);}
 return <section className="pp-panel" aria-label="Saved pack presets"><div className="pp-heading"><div><span className="op-kicker">THE PACK COMMAND POST</span><h2>A different pack for every hunt.</h2><p>Save up to five teams. Swap companions without moving equipment or changing their progress.</p></div><div className="pp-heading-actions"><span className="pp-count"><Save size={17}/>{view.slots.length}/{PACK_PRESET_LIMIT} SAVED</span><button type="button" className="pp-button" aria-expanded={expanded} aria-controls="pack-preset-controls" onClick={()=>{setExpanded(v=>!v);setReview(null);setEditing(null);}}>{expanded?"Hide pack controls":"Manage saved packs"}</button></div></div>
  {!expanded&&<p className="pp-collapsed"><Users size={16}/>{active.map(title).join(" · ")}<small>Open pack controls to switch teams.</small></p>}
  {expanded&&<div id="pack-preset-controls">
  <div className="pp-active-head"><strong><Users size={16}/> ACTIVE PACK</strong><small>{active.length}/3 companions · remove one to make space</small></div>
  <div className="pp-active">{active.map(d=><div key={d.id}><span><b>{title(d)}</b><small>{speciesForDino(d)?.species} · {growthPercent(d)}% growth</small></span><button type="button" disabled={disabled||active.length===1} aria-label={'Remove '+title(d)+' from active pack'} title={active.length===1?'One companion must remain active':'Remove from active pack'} onClick={()=>onToggle(d.id)}><X size={15}/></button></div>)}{Array.from({length:Math.max(0,3-active.length)},(_,i)=><div className="pp-empty-slot" key={i}><Users size={18}/><span>Choose a companion below</span></div>)}</div>
  <form className="pp-save-form" onSubmit={create}><label htmlFor="pack-preset-name">Name this pack<input id="pack-preset-name" value={name} maxLength={PACK_NAME_LIMIT} onChange={e=>setName(e.target.value)} placeholder="For example, Guardian hunters" autoComplete="off"/></label><button type="submit" className="pp-button pp-primary" disabled={disabled||view.slots.length>=PACK_PRESET_LIMIT||!name.trim()}><Save size={15}/>Save current pack</button></form>
  {disabled&&<p className="pp-notice" role="status">Finish the current battle before changing your pack.</p>}
  {view.slots.length===PACK_PRESET_LIMIT&&<p className="pp-notice">All slots are in use. Replace a saved team or delete its preset to free one.</p>}
  {review&&<section ref={reviewRef} tabIndex={-1} className="pp-review" aria-label="Review pack change" onKeyDown={e=>{if(e.key==='Escape')setReview(null);}}><h3><AlertTriangle size={18}/>{review.type==='delete'?'Delete this preset?':review.type==='replace'?'Replace this saved team?':'Switch your active pack?'}</h3><p><b>{review.label}</b>{review.type==='delete'?' will be removed from saved presets only. No creatures or equipment will be deleted.':review.type==='replace'?' will remember the companions shown below. Your current active pack will not change.':' will become your active team. Current growth, equipment, talents and set bonuses stay with their creatures.'}</p>{review.type!=='delete'&&<strong className="pp-review-members">{reviewNames}</strong>}<div><button type="button" className="pp-button" onClick={()=>setReview(null)}>Cancel</button><button type="button" className="pp-button pp-primary" disabled={disabled} onClick={confirm}>{review.type==='delete'?'Confirm delete':review.type==='replace'?'Confirm replacement':'Confirm switch'}</button></div></section>}
  <div className="pp-presets">{view.slots.map(p=>{
   const power=p.missing.length?null:combatPower(p.membersData,save.idle,save.inventory,save.titans)*expeditionAscension(save.stage);
   return <article className={'pp-preset'+(p.current?' is-current':'')} key={p.id}><header><span><small>{p.id.replace('pack-','PACK SLOT ')}</small><h3>{p.name}</h3></span>{p.current?<span className="pp-current"><Check size={14}/>ACTIVE</span>:<Shield size={19}/>}</header>
    <p>{p.membersData.map(title).join(' · ')}</p><div className="pp-power">{power===null?<span className="pp-warning">Missing companion — replace this preset before use</span>:<><b>{money(power)}</b><span>CURRENT PACK POWER</span></>}</div>
    <button type="button" className="pp-button pp-wide" disabled={disabled||p.current||p.missing.length>0||p.away.length>0} onClick={()=>{setEditing(null);setReview({type:'apply',id:p.id,expected:p.token,label:p.name,members:[...p.members]});}}>{p.away.length?'Companion on mission':p.current?'Already active':'Review & switch'}<ArrowRight size={14}/></button>
    <div className="pp-tools"><button type="button" disabled={disabled} onClick={()=>{setReview(null);setEditing({id:p.id,token:p.token});setRename(p.name);}} aria-label={'Rename '+p.name}><Pencil size={13}/>Rename</button><button type="button" disabled={disabled} onClick={()=>{setEditing(null);setReview({type:'replace',id:p.id,expected:p.token,name:p.name,label:p.name,members:[...save.active]});}} aria-label={'Replace '+p.name+' with current pack'}><RefreshCw size={13}/>Replace</button><button type="button" disabled={disabled} onClick={()=>{setEditing(null);setReview({type:'delete',id:p.id,expected:p.token,label:p.name});}} aria-label={'Delete preset '+p.name}><Trash2 size={13}/>Delete</button></div>
    {editing?.id===p.id&&<form className="pp-rename" onSubmit={e=>{e.preventDefault();if(onAction({type:'rename',id:p.id,name:rename,expected:editing.token}))setEditing(null);}}><label>New pack name<input aria-label={'New name for '+p.name} value={rename} maxLength={PACK_NAME_LIMIT} onChange={e=>setRename(e.target.value)} autoFocus/></label><div><button type="button" className="pp-button" onClick={()=>setEditing(null)}>Cancel</button><button type="submit" className="pp-button pp-primary" disabled={disabled||!rename.trim()}>Save name</button></div></form>}
   </article>;
  })}</div>
  {!view.slots.length&&<p className="pp-first">Your first team is ready to remember. Give the active pack a name above to save it.</p>}
  </div>}
  <p className="pp-footnote">Presets remember companion membership, not gear loadouts or combat order. Power reflects current growth and equipment; no bonuses are created by saving or switching.</p>
 </section>;
}
