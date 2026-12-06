import {trainingProjectProgress,saveTrainingProject} from './trainingProject.js';
import CompanionRetirementPanel from './CompanionRetirementPanel.jsx';
import CompanionBehaviourPanel from './CompanionBehaviourPanel.jsx';
import PackBondsPanel from './PackBondsPanel.jsx';
import React,{useEffect,useRef,useState} from 'react';
import {speciesForDino} from './game.js';
import {growthPercent,totalGrowthPercent,isPrimeActive} from './growth.js';
import {hatchlingAttackBonus} from './geneBonuses.js';
import {companionCardStats} from './sanctuaryView.js';
import {ACCOLADES,DEED_KINDS,normalizeChronicle,earnedAccolades} from './companionChronicle.js';
import Portrait from './CreaturePortrait.jsx';
import './companionProfile.css';
import './familyWorkspaces.css';
const labels={campaign:'Campaign victories',guardians:'Campaign Guardians fought',sweeps:'Sweep victories',missions:'Missions collected',routes:'Full routes extracted',dungeons:'Dungeons collected',ancients:'Ancients collected',trials:'Prime Trial victories',frontier:'Frontier victories',titans:'Titan victories'};
export default function CompanionProfile({save,id,onAction,onClose,onFamily,onFavorite,onTalents,onTrainingProject,onProjectPractice,battleActive=false}){
 const member=save.dinos.find(d=>d.id===id&&d.owned),sp=speciesForDino(member),panel=useRef(null);
 const project=save.trainingProject;
 const [goalGrowth,setGoalGrowth]=useState(project?.id===id?project.growth:100);
 const [goalGear,setGoalGear]=useState(project?.id===id?project.gear:3);
 const [section,setSection]=useState('identity');
 const [name,setName]=useState(member?.name||sp?.name||''),[message,setMessage]=useState(''),[busy,setBusy]=useState(false);
 useEffect(()=>{const previous=document.activeElement,collection=panel.current?.parentElement?.querySelector('[aria-label="Dinosaur collection"]');panel.current?.scrollIntoView({block:'start'});panel.current?.focus({preventScroll:true});return()=>{const target=previous?.isConnected?previous:collection;if(target?.isConnected)target.focus({preventScroll:true});};},[id]);
 const state=normalizeChronicle(save.companionChronicle,save.dinos),record=state.records[id]||{},earned=earnedAccolades(record),history=state.recent.filter(e=>e.crew.includes(id)).slice().reverse(),selected=ACCOLADES.find(a=>a.id===record.title),favorite=save.hatchery?.favorites?.includes(id),stats=member?companionCardStats(member,save.inventory):null;
 async function act(action){if(busy)return;setBusy(true);try{const result=await onAction({...action,id});setMessage(result.ok?'Companion record saved.':result.reason);}catch{setMessage('Unable to save this change. Please try again.');}finally{setBusy(false);}}
 if(!member)return <section className="cp-panel sw-companion-dossier" ref={panel} tabIndex={-1} onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}}}><p>This companion is no longer available.</p><button onClick={onClose}>Close companion record</button></section>;
 return <section className="cp-panel sw-companion-dossier" data-record-id={id} ref={panel} tabIndex={-1} aria-label="Individual companion record" onKeyDown={e=>{if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}}}><header><div><span>YOUR COMPANION · FIELD RECORD</span><h2>{member.name||sp.name}</h2><p>{selected?.name||'No title selected'} · {sp.species||sp.name} · {sp.role}</p></div><button type="button" onClick={onClose}>Close companion record</button></header>
  <nav className="fw-sections" aria-label="Companion record sections">{[['identity','Identity & care'],['behaviour','Behaviour'],['bonds','Pack Bonds'],['history','Field record'],['retirement','Retirement']].map(([value,label])=><button type="button" key={value} aria-pressed={section===value} onClick={()=>setSection(value)}>{label}</button>)}</nav>
  <div hidden={section!=='identity'}><div className="cp-identity">
   <div className="cp-dossier-stage"><span className="cp-portrait-stamp">Sanctuary field record</span><Portrait id={member.speciesId||id} name={sp.species||sp.name} prime={isPrimeActive(member)}/><div className="cp-portrait-caption"><strong>{sp.species||sp.name}</strong><span>{sp.role} · {sp.rarity}{member.generation?' · Generation '+member.generation:''}</span></div></div>
   <div className="cp-dossier-care"><div className="cp-dossier-label">Growth & care</div><div className="cp-dossier-traits"><span>{member.retired?'Retired companion':save.active.includes(id)?'Active pack':'Your companion'}</span><span>{sp.diet}</span>{favorite&&<span>★ Favourite</span>}</div>
    <div className="cp-growth-reading"><p><strong>{growthPercent(member)}%</strong> natural Growth · {totalGrowthPercent(member)}% total Growth</p><progress value={growthPercent(member)} max={100} aria-label="Companion natural Growth"/></div>
    <div className="cp-dossier-stats"><p><strong>{stats.attack.toLocaleString()}</strong><span>Attack</span></p><p><strong>{stats.hp.toLocaleString()}</strong><span>Health</span></p></div>
    {id.startsWith('bred-')&&<p>Hatchling development · +{Math.round(hatchlingAttackBonus(member)*100)}% innate Attack · up to +30% at full natural Growth</p>}
    <small className="cp-individual-id">Individual ID: {id}</small>
    <form onSubmit={e=>{e.preventDefault();act({type:'rename',name});}}><label>Companion name<input aria-label="Companion name" value={name} maxLength={24} minLength={2} onChange={e=>setName(e.target.value)} required/></label><button disabled={busy} type="submit">Save companion name</button></form>
    <div className="cp-actions"><button type="button" onClick={()=>onTalents(id)}>Manage this companion’s talents</button><button type="button" onClick={()=>onFamily(id)}>View family record</button><button type="button" disabled={busy} onClick={async()=>{setBusy(true);try{const ok=await onFavorite(id);setMessage(ok?'Companion favourites updated.':'Unable to change this favourite.');}catch{setMessage('Unable to change this favourite. Please try again.');}finally{setBusy(false);}}}>{favorite?'Remove companion favourite':'Mark as companion favourite'}</button></div>
   </div></div>
  <section aria-label="Sanctuary training project"><h3>Training project</h3>
  {project?.id===id&&<p>{trainingProjectProgress(save,member).growth}% / {project.growth}% natural Growth · {trainingProjectProgress(save,member).gear} / {project.gear} equipped gear slots</p>}
  <form onSubmit={e=>{e.preventDefault();const result=onTrainingProject(current=>saveTrainingProject(current,{id,growth:Number(goalGrowth),gear:Number(goalGear)}));setMessage(result.ok?'Training project saved.':result.reason);}}>
   <label>Natural Growth target (%)<input type="number" min="1" max="100" required value={goalGrowth} onChange={e=>setGoalGrowth(e.target.value)}/></label>
   <label>Equipped gear slots target<input type="number" min="0" max="3" required value={goalGear} onChange={e=>setGoalGear(e.target.value)}/></label>
   <button type="submit">{project&&project.id!==id?'Replace training project':'Save training project'}</button>
  </form>
  {project?.id===id&&<><button type="button" onClick={onProjectPractice}>Practise with this companion</button><button type="button" onClick={()=>onTrainingProject(current=>saveTrainingProject(current,null))}>Clear training project</button></>}
 </section><p className="cp-note">Names and titles are cosmetic. Records begin with actions completed after this update; past individual participation is not guessed. Your 12 companion favourites are shared with Hatchery favourite breeders and Sanctuary mission planning; they add no stats or breeding bonuses.</p></div><p role="status">{message}</p>
  <div hidden={section!=='retirement'}><CompanionRetirementPanel save={save} id={id} onAction={onAction} battleActive={battleActive}/></div>
  <div hidden={section!=='behaviour'}><CompanionBehaviourPanel save={save} id={id} onAction={onAction} battleActive={battleActive}/></div>
  <div hidden={section!=='bonds'}><PackBondsPanel save={save} id={id}/></div>
  <div hidden={section!=='history'}>  <div className="cp-summary">{DEED_KINDS.map(kind=><div key={kind}><b>{(record[kind]||0).toLocaleString()}</b><span>{labels[kind]}</span></div>)}</div>
  <section aria-label="Companion accolades"><h3>Earned in the field</h3><label>Display title<select aria-label="Companion display title" value={record.title||''} disabled={busy} onChange={e=>act({type:'title',title:e.target.value||null})}><option value="">No title</option>{earned.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label><div className="cp-accolades">{ACCOLADES.map(a=><article key={a.id} className={earned.some(e=>e.id===a.id)?'earned':''}><strong>{a.name}</strong><p>{Math.min(a.at,record[a.kind]||0)}/{a.at} · {labels[a.kind]}</p><small>{earned.some(e=>e.id===a.id)?'Earned · cosmetic title':'Not yet earned'}</small></article>)}</div></section>
  <section aria-label="Companion recent field history"><h3>Recent field history</h3><p>Latest deeds from the shared 40-entry field journal. Lifetime counters remain when older entries leave this list. Practice and unfinished cargo do not count.</p>{history.length?<ol className="cp-history">{history.map(event=><li key={event.id}><div><strong>{labels[event.kind]}{event.amount>1?' ×'+event.amount:''}</strong><span>{event.target}</span></div><time dateTime={new Date(event.at).toISOString()}>{new Date(event.at).toLocaleString('en-AU',{timeZone:'Australia/Brisbane'})} AEST</time></li>)}</ol>:<p>No recorded deeds yet. Adventure with this companion or collect a completed assignment.</p>}</section>
  </div>
 </section>;
}
