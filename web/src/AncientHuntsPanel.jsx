import React,{useEffect,useState,useRef} from 'react';
import {createPortal} from 'react-dom';
import {BookOpen,Check,Crown,FlaskConical,Footprints,Heart,Lock,Shield,Swords,Trophy,X} from 'lucide-react';
import {ANCIENT_HUNTS,ancientRequirements,reviewAncientHunt} from './ancientHunts.js';
import {ANCIENT_RELICS} from './ancientRelics.js';
import {freshAncientHunts} from './ancientHuntState.js';
import {biomes,money,speciesForDino} from './game.js';
import {createBattle} from './combatV2.js';
import {formationOrder} from './packPresets.js';
import Portrait from './CreaturePortrait.jsx';
import './ancientHunts.css';
export default function AncientHuntsPanel({save,onAction,battleActive,initialHuntId=null}){
 const state=save.ancientHunts||freshAncientHunts(),active=state.active,report=state.lastResult;
 const dialogRef=useRef(null);
 useEffect(()=>{if(initialHuntId){const node=document.getElementById(active?.targetId===initialHuntId?"journal-active-ancient":"hunt-"+initialHuntId);node?.scrollIntoView({block:"start"});node?.focus({preventScroll:true});}},[initialHuntId,active?.targetId]);
 const [review,setReview]=useState(null),[abandon,setAbandon]=useState(false),[codexId,setCodexId]=useState(ANCIENT_HUNTS[0].id);
 const owned=ANCIENT_HUNTS.filter(h=>state.records[h.id].clears>0),selected=ANCIENT_HUNTS.find(h=>h.id===codexId)||ANCIENT_HUNTS[0];
 const latest=review?reviewAncientHunt(save,review.review.targetId):null,reviewKey=latest?.ok?latest.review.token:null;
 useEffect(()=>{if(review&&reviewKey!==review.review.token)setReview(null);},[review,reviewKey]);
 useEffect(()=>{
  if(!review)return;
  const previous=document.activeElement,overflow=document.body.style.overflow;document.body.style.overflow='hidden';dialogRef.current?.focus();
  const onKey=event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setReview(null);}else if(event.key==='Tab'){
   const buttons=[...dialogRef.current.querySelectorAll('button:not(:disabled),a[href],input,select,[tabindex="0"]')],first=buttons[0],last=buttons.at(-1);
   if(event.shiftKey&&(document.activeElement===first||document.activeElement===dialogRef.current)){event.preventDefault();last?.focus();}else if(!event.shiftKey&&(document.activeElement===last||document.activeElement===dialogRef.current)){event.preventDefault();first?.focus();}
  }};
  document.addEventListener('keydown',onKey,true);return()=>{document.removeEventListener('keydown',onKey,true);document.body.style.overflow=overflow;previous?.focus?.();};
 },[!!review]);
 const initial=review?.ok?createBattle(review.review.encounter,review.review.snapshot.party,review.review.snapshot.save):null;
 return <div className="ah-board">
  <header className="ah-heading"><div><span className="op-kicker">ANCIENT HUNTS · W35.0</span><h2>Research the signs. Hunt the legend.</h2><p>These are extraordinary natural specimens, separate from Mutants. Prepare their regional evidence, learn a weakness and bring the right formation.</p></div><Trophy size={32}/></header>
  <div className="ah-summary"><span><FlaskConical size={17}/>{money(save.researchArchive?.insight||0)} Research Insight</span><span><Crown size={17}/>{owned.length}/5 trophies</span><span><Shield size={17}/>Current formation: {formationOrder(save).map(id=>{const d=save.dinos.find(d=>d.id===id);return d?.name||speciesForDino(d)?.name||id;}).join(' → ')}</span></div>
  {active&&<section id="journal-active-ancient" tabIndex={-1} className="panel ah-active journal-focus-target" aria-label="Active Ancient Hunt"><div><span className="op-kicker">{active.status.toUpperCase()} · ENTRY ALREADY PAID</span><h3>{ANCIENT_HUNTS.find(h=>h.id===active.targetId)?.name}</h3><p>{active.status==='ready'?'The Ancient has fallen. Collect the complete reward to record this clear.':active.status==='interrupted'?'Reloading interrupted this fight. Close the attempt, then prepare a new hunt.':active.status==='failed'?'The crew withdrew safely. Close this attempt before hunting again.':'Your crew and equipment are frozen. Changing the current formation does not change this hunt.'}</p></div>
   <div className="ah-active-crew">{active.snapshot.party.map(d=><span key={d.id}>{d.name||speciesForDino(d)?.name||d.id}</span>)}</div>
   {active.status==='ready'&&<p className="ah-cargo">{money(active.reward.bones)} Bones · {active.reward.essence} Prime Essence · {active.reward.insight} Research Insight{active.firstClear?' · Trophy + Codex + relic blueprint':''}</p>}
   <div className="ah-actions">{active.status==='prepared'&&<button className="primary" disabled={battleActive} onClick={()=>onAction({type:'fight',id:active.id})}><Swords size={16}/>Start Ancient battle</button>}{active.status==='ready'?<button className="primary" disabled={battleActive} onClick={()=>onAction({type:'collect',id:active.id})}>Collect Ancient rewards<Trophy size={16}/></button>:active.status!=='fighting'&&<button disabled={battleActive} onClick={()=>active.status==='prepared'?setAbandon(true):onAction({type:'collect',id:active.id})}>{active.status==='prepared'?'Abandon hunt':'Close attempt · no rewards'}</button>}</div>
   {abandon&&<div className="ah-confirm" role="group" aria-label="Confirm abandoning hunt"><p>Abandon this prepared hunt? Entry stamina will not be refunded.</p><button onClick={()=>setAbandon(false)}>Keep hunt</button><button onClick={()=>{setAbandon(false);onAction({type:'collect',id:active.id});}}>Confirm abandon</button></div>}
  </section>}
  {!active&&report&&<div className="ah-report" role="status"><Trophy size={22}/><p>{report.victory?report.firstClear?'First Ancient clear recorded':'Repeat Ancient clear recorded':'Hunt closed'} · {ANCIENT_HUNTS.find(h=>h.id===report.targetId)?.name}<br/>{money(report.reward.bones)} Bones · {report.reward.essence} Prime Essence · {report.reward.insight} Research Insight</p></div>}
  <div className="ah-hunts">{ANCIENT_HUNTS.map(h=>{
   const gate=ancientRequirements(save,h.id),record=state.records[h.id],quote=reviewAncientHunt(save,h.id),region=biomes.find(b=>b.id===h.biomeId),relic=ANCIENT_RELICS.find(g=>g.ancientId===h.id);
   return <article id={"hunt-"+h.id} tabIndex={-1} className="panel ah-hunt journal-focus-target" key={h.id}><div className="ah-hunt-art"><Portrait id={h.creature} name={h.name}/><span>NATURAL ANCIENT</span></div><header><small>{region?.name} · clear stage {money(h.minStage-1)}</small><h3>{h.name}</h3><span>{record.clears?`${record.clears} clears · trophy owned`:record.analyzed?'Weakness identified':record.surveyed?'Regional evidence found':'Undiscovered evidence'}</span></header>
    <ol className="ah-requirements">{gate.checks.map(c=><li key={c.id} className={c.ok?'done':''}>{c.ok?<Check size={14}/>:<Lock size={14}/>}<span>{c.id==='survey'?`Extract a full Survey or Recover in ${region?.name}.`:c.id==='trail'?`Extract a full Ancient Trail in ${region?.name}.`:c.label}</span></li>)}</ol>
    <div className="ah-weakness"><strong><BookOpen size={15}/>{record.analyzed?'Known weakness':'Weakness analysis'}</strong><p>{record.analyzed?h.weakness:`Complete the preparation chain, then spend ${h.analysisCost} Research Insight to identify the counterplay.`}</p>{!record.analyzed&&<button disabled={!gate.ok||battleActive||(save.researchArchive?.insight||0)<h.analysisCost} onClick={()=>onAction({type:'analyze',id:h.id})}><FlaskConical size={14}/>Analyze · {h.analysisCost} Insight</button>}</div>
    <div className="ah-prizes"><strong>{record.clears?'REPEAT HUNT':'FIRST CLEAR'}</strong><p>{record.clears?'Reduced Bones; 1 Insight for the first five repeat clears, then Bones only. No duplicate trophy.':`${h.insight} Insight, Bones, Prime Essence, ${h.trophy}, a Codex record and the ${relic.name} blueprint.`}</p><small>{h.stamina} stamina · no DNA or Mutant set drops</small></div>
    <button className="primary" disabled={!quote.ok||battleActive||Boolean(active)} onClick={()=>setReview(quote)}><Footprints size={16}/>Review hunt · {h.stamina} stamina</button>{!quote.ok&&!active&&<p className="ah-note">{quote.reason}</p>}
   </article>;
  })}</div>
  {review&&initial&&createPortal(<div className="ah-overlay" onClick={()=>setReview(null)}><section ref={dialogRef} tabIndex={-1} onClick={e=>e.stopPropagation()} className="panel ah-review" role="dialog" aria-modal="true" aria-labelledby="ancient-review-heading"><div className="ah-review-title"><h3 id="ancient-review-heading">Prepare {ANCIENT_HUNTS.find(h=>h.id===review.review.targetId)?.name}</h3><button aria-label="Close hunt review" onClick={()=>setReview(null)}><X size={18}/></button></div><p>Pay entry once. The fight, crew, equipment and rewards will be fixed. Reloading during the fight ends the attempt without rewards.</p><div className="ah-review-crew">{initial.units.map(u=><div key={u.id}><small>{u.position}</small><strong>{u.name}</strong><span><Swords size={13}/>{money(u.attack)} ATK <Heart size={13}/>{money(u.max)} HP</span></div>)}</div><p>{money(review.review.reward.bones)} Bones · {review.review.reward.essence} Prime Essence · {review.review.reward.insight} Insight{review.review.firstClear?' · one-time trophy, Codex record and blueprint':''}</p><div className="ah-actions"><button onClick={()=>setReview(null)}>Keep preparing</button><button className="primary" disabled={!latest?.ok||battleActive} onClick={()=>{onAction({type:'begin',review});setReview(null);}}>Confirm hunt · {ANCIENT_HUNTS.find(h=>h.id===review.review.targetId)?.stamina} stamina</button></div></section></div>,document.body)}
  <section className="panel ah-trophies" aria-label="Ancient trophies and Codex"><div className="section-heading"><Trophy size={21}/><div><h3>Trophies & Ancient Codex</h3><p>Each first clear records one permanent crest and one relic blueprint. Trophies are cosmetic; crafted relics must be equipped normally.</p></div></div><div className="ah-trophy-grid">{ANCIENT_HUNTS.map(h=><button key={h.id} className={state.records[h.id].clears?'owned':''} aria-pressed={codexId===h.id} onClick={()=>setCodexId(h.id)}><Trophy size={27}/><strong>{h.trophy}</strong><small>{state.records[h.id].clears?'OWNED':'NOT YET EARNED'}</small></button>)}</div>
   <div className="ah-codex"><h3>{selected.name}</h3>{state.records[selected.id].clears>0?<><p>{selected.weakness}</p><strong>Relic blueprint: {ANCIENT_RELICS.find(g=>g.ancientId===selected.id)?.name}</strong><p>{ANCIENT_RELICS.find(g=>g.ancientId===selected.id)?.description}</p><button onClick={()=>onAction({type:'craft',recipeId:ANCIENT_RELICS.find(g=>g.ancientId===selected.id).id+'-kit'})}>Open relic in Workshop</button></>:<p>Defeat this natural Ancient and collect its reward to complete the Codex record, earn its crest and unlock its blueprint.</p>}</div>
  </section>
 </div>;
}
