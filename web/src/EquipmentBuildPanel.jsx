import {speciesForDino} from './game.js';
import React,{useEffect,useRef,useState} from 'react';
import {EQUIPMENT_BUILD_LIMIT,normalizeEquipmentBuilds} from './equipmentBuildState.js';
import {reviewEquipmentBuild} from './equipmentBuilds.js';
import {FORMATION_POSITIONS} from './packPresets.js';
import CombatBuildComparison from './CombatBuildComparison.jsx';
import './equipmentBuilds.css';
const setsLabel=sets=>sets.map(s=>s.name+' '+s.pieces+'-piece').join(', ')||'none';
const piece=item=>item?item.name+' · Lv '+item.level:'Empty';
const successMessage={
 apply:'Equipment loadout applied. Party membership is unchanged.',
 activate:'Battle build activated. Saved equipment, crew and formation were applied together. Talents and automation rules are unchanged.',
 save:'Equipment loadout saved. Worn gear is unchanged.',
 remove:'Saved loadout removed. All items and worn gear are unchanged.'
};
export default function EquipmentBuildPanel({save,crew,onAction,battleActive=false}){
 const [expanded,setExpanded]=useState(false),[slot,setSlot]=useState(0),[name,setName]=useState('Loadout 1'),[planned,setPlanned]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const busyRef=useRef(false),reviewRef=useRef(null),state=normalizeEquipmentBuilds(save.equipmentBuilds),build=state.builds.find(b=>b.slot===slot);
 const current=planned?reviewEquipmentBuild(save,planned.review.choice,{battleActive}):null,token=current?.ok?current.review.token:null;
 const kind=planned?.review.choice.kind,applying=kind==='apply'||kind==='activate';
 const companionName=id=>{const d=save.dinos.find(d=>d.id===id);return d?(d.name||speciesForDino(d)?.name||id):id;};
 const formationLabel=ids=>ids.map((id,i)=>FORMATION_POSITIONS[i]+': '+companionName(id)).join(' · ')||'No companions';
 useEffect(()=>setName(build?.name||'Loadout '+(slot+1)),[build?.name,slot]);
 useEffect(()=>{if(planned&&token!==planned.review.token){setPlanned(null);setMessage('The crew, formation, equipment or saved loadout changed. Review it again.');}},[planned,token]);
 useEffect(()=>{if(planned){reviewRef.current?.scrollIntoView({block:'nearest'});reviewRef.current?.focus({preventScroll:true});}},[planned]);
 function choose(value){const next=state.builds.find(b=>b.slot===value);setSlot(value);setName(next?.name||'Loadout '+(value+1));setPlanned(null);setMessage('');}
 function review(nextKind){if(busyRef.current)return;const result=reviewEquipmentBuild(save,{kind:nextKind,slot,name,crew},{battleActive});if(result.ok){setPlanned(result);setMessage('');}else{setPlanned(null);setMessage(result.reason);}}
 async function confirm(){
  if(busyRef.current||!planned)return;
  busyRef.current=true;setBusy(true);
  try{const result=await onAction(planned);setMessage(result.ok?successMessage[planned.review.choice.kind]:result.reason);setPlanned(null);}
  catch{setMessage('Unable to update this equipment loadout. Please try again.');}
  finally{busyRef.current=false;setBusy(false);}
 }
 return <section className="eb-panel" aria-label="Saved equipment loadouts"><header><div><h2>Saved equipment loadouts</h2><p>Five named loadouts remember exact items and crew order for one to three companions. Apply gear only, or review a combined gear and battle-party switch.</p></div><button type="button" disabled={busy} aria-expanded={expanded} onClick={()=>{setExpanded(v=>!v);setPlanned(null);}}>{expanded?'Hide equipment loadouts':'Manage equipment loadouts'}</button></header><p role="status">{message}</p>
 {expanded&&<><label>Saved equipment slot<select aria-label="Saved equipment slot" disabled={busy} value={slot} onChange={e=>choose(Number(e.target.value))}>{Array.from({length:EQUIPMENT_BUILD_LIMIT},(_,i)=><option key={i} value={i}>{i+1} · {state.builds.find(b=>b.slot===i)?.name||'Empty'}</option>)}</select></label><label>Equipment loadout name<input aria-label="Equipment loadout name" maxLength={24} value={name} disabled={busy} onChange={e=>{setName(e.target.value);setPlanned(null);}}/></label>
 <p>Save the currently displayed pack in its displayed order: Frontline, Centre, then Rear. Applying gear only equips the recorded companions without switching your party. The separate battle-build action also switches your crew and formation, after review. Neither action changes talents, abilities or automation rules.</p>
 <p>Empty saved slots remove worn items. Missing items or outside owners block the whole change. Lock items you want protected from breakdown. Saving or removing a preset never switches your party.</p>
 {build&&<p>Saved formation: {formationLabel(build.crew)}. Saved items stay linked by identity as they are upgraded.</p>}
 {battleActive&&<p role="status">Close the current battle before applying gear or activating a battle build.</p>}
 <div className="eb-actions"><button type="button" disabled={busy} onClick={()=>review('save')}>Review saving displayed gear</button><button type="button" disabled={busy||!build||battleActive} onClick={()=>review('apply')}>Review applying loadout</button><button type="button" disabled={busy||!build||battleActive} onClick={()=>review('activate')}>Review gear + battle party</button><button type="button" disabled={busy||!build} onClick={()=>review('remove')}>Review removing loadout</button></div>
 {planned&&<section className="eb-review" ref={reviewRef} tabIndex={-1} aria-label="Equipment loadout review" onKeyDown={e=>{if(e.key==='Escape'&&!busyRef.current)setPlanned(null);}}><h3>{kind==='save'?(build?'Replace':'Save'):kind==='activate'?'Activate battle build':kind==='apply'?'Apply':'Remove'} {planned.review.build.name}</h3><p>{applying?'All listed equipment changes apply together. Items may move between these listed companions, but cannot be taken from anyone outside this loadout. No Bones or materials are spent.':kind==='save'?'Only this saved slot changes. No gear moves and no items are created.':'Only this saved slot is forgotten. No items or worn gear are removed.'}</p>
 {planned.review.activation&&<div aria-label="Battle formation review"><h4>Battle party and formation will change</h4><p><strong>Before:</strong> {formationLabel(planned.review.activation.beforeFormation)}</p><p><strong>After:</strong> {formationLabel(planned.review.activation.afterFormation)}</p><p>Equipment, party membership and formation are applied as one change. Retired companions, active battles and affected mission or frozen-assignment crews block activation. Talents, ability behaviour and Auto Journey stop rules stay unchanged.</p></div>}
 {planned.review.activation&&<CombatBuildComparison save={save} planned={planned} battleActive={battleActive}/>}
 {kind!=='remove'&&planned.review.rows.map(row=><article key={row.id}><h4>{row.name}</h4>{row.slots.map(s=><p key={s.slot}><strong>{s.slot}</strong>: {piece(s.before)} → {piece(s.after)}</p>)}{applying&&<p>Equipment Attack {row.before.attack} → {row.after.attack} · Health {row.before.hp} → {row.after.hp} · set effects {setsLabel(row.beforeSets)} → {setsLabel(row.afterSets)}</p>}</article>)}
 <div className="eb-actions"><button type="button" disabled={busy} onClick={confirm}>{kind==='activate'?'Confirm gear and battle-party switch':`Confirm ${kind==='save'?'saving':kind==='apply'?'applying':'removing'} equipment loadout`}</button><button type="button" disabled={busy} onClick={()=>setPlanned(null)}>Cancel equipment review</button></div></section>}</>}
 </section>;
}
