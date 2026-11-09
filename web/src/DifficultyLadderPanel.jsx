import React,{useEffect,useMemo,useRef,useState} from 'react';
import {encounters,money} from './game.js';
import {difficultyLadderBoard,reviewDifficultyBattle,LADDER_DIFFICULTIES} from './difficultyLadder.js';
import BossTacticsPanel from './BossTacticsPanel.jsx';
import {difficultyEncounter} from './difficultyLadder.js';
import './difficultyLadder.css';

export default function DifficultyLadderPanel({save,battleActive=false,battlePreparing=false,onStart,onNormal}){
 const [id,setId]=useState('veteran'),[stage,setStage]=useState(null),[planned,setPlanned]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const busyRef=useRef(false),reviewRef=useRef(null);
 const board=difficultyLadderBoard(save),row=board.ok?board.rows.find(r=>r.id===id):null;
 const currentStage=stage??row?.next??1;
 const checked=useMemo(()=>id==='normal'?null:reviewDifficultyBattle(save,{id,stage:currentStage},{battleActive,battlePreparing}),[save,id,currentStage,battleActive,battlePreparing]);
 const canonical=checked?.ok?JSON.stringify(checked.review):null;
 const token=planned?JSON.stringify(planned.review):null;
 useEffect(()=>{if(planned&&token!==canonical){setPlanned(null);setMessage('This review changed. Review the current stage again.');}},[canonical,token,planned]);
 useEffect(()=>{if(planned){reviewRef.current?.focus({preventScroll:true});reviewRef.current?.scrollIntoView({block:'nearest'});}},[planned]);
 function choose(next){if(busyRef.current)return;setId(next);setStage(null);setPlanned(null);setMessage('');}
 async function confirm(){
  if(busyRef.current||!planned)return;
  busyRef.current=true;setBusy(true);
  try{const result=await onStart(planned);setMessage(result?.ok?'Ladder battle started.':result?.reason||'The battle could not start.');setPlanned(null);}
  catch{setMessage('Unable to start this ladder battle. No resources were spent.');}
  finally{busyRef.current=false;setBusy(false);}
 }
 const locked=busy||battleActive||battlePreparing;
 return <section className="dl-panel" aria-label="Difficulty Ladder">
  <header><p className="dl-eyebrow">W65 · OPTIONAL CHALLENGES</p><h2>Difficulty Ladder</h2><p>Normal is your existing campaign. Climb Veteran and Apex separately, without resetting or advancing Normal progress.</p></header>
  {!board.ok?<p role="alert">{board.reason}</p>:<>
   <div className="dl-modes" role="group" aria-label="Choose ladder difficulty">{board.rows.map(mode=><button type="button" key={mode.id} aria-pressed={id===mode.id} disabled={busy} onClick={()=>choose(mode.id)}><strong>{mode.name}</strong><span>{money(mode.cleared)} / {money(encounters.length)} cleared</span><small>{mode.id==='normal'?'Existing campaign':`Enemy Health ×${mode.health} · Attack ×${mode.attack}`}</small></button>)}</div>
   <p>{row.description}</p>
   {id==='normal'?<div className="dl-normal"><p>Campaign stage {money(Math.min(save.stage,encounters.length))}. Your existing rewards, progression, sweeps and Auto Journey are unchanged.</p><button type="button" onClick={onNormal}>Open Normal campaign</button></div>:<>
    <div className="dl-stage"><label>Challenge stage<input aria-label="Ladder stage" type="number" min="1" max={encounters.length} step="1" value={currentStage} disabled={busy} onChange={e=>{setStage(e.target.value===''?'':Number(e.target.value));setPlanned(null);setMessage('');}}/></label><button type="button" disabled={busy} onClick={()=>{setStage(null);setPlanned(null);setMessage('');}}>Next {row.name} stage</button></div>
    <p>{row.complete?'Ladder complete. Cleared stages remain available as no-reward practice.':`Next clear: ${row.name} stage ${row.next}.`} Available through stage {row.availableThrough}.</p>
    <p className="dl-rules">One-time rewards: ×{row.reward} the stage’s base Bones and Prime, rounded as shown. No gear, DNA, Shards, campaign first-clear bonuses or daily/weekly credit. Replays give no rewards. No entry cost; 120-round limit. Auto Journey and sweeps remain Normal-only.</p>
    {checked?.ok?<div className="dl-preview" role="region" aria-label="Ladder stage preview"><h3>{row.name} · Stage {currentStage} · {checked.review.enemy.name}</h3>
     <div className="dl-stats"><div><small>Enemy Health</small><strong>{money(checked.review.enemy.health)}</strong><span>Normal: {money(checked.review.enemy.normalHealth)}</span></div><div><small>Enemy Attack</small><strong>{money(checked.review.enemy.attack)}</strong><span>Normal: {money(checked.review.enemy.normalAttack)}</span></div><div><small>{checked.review.firstClear?'First-clear reward':'Practice replay'}</small><strong>{money(checked.review.reward.bones)} Bones</strong><span>{money(checked.review.reward.essence)} Prime</span></div></div>
     <p>Your pack starts with {money(checked.review.pack.health)} Health and {money(checked.review.pack.attack)} combined Attack. These stats are not a win prediction.</p>
     <BossTacticsPanel encounter={difficultyEncounter(id,currentStage)}/>
     <button type="button" disabled={locked} onClick={()=>{setPlanned(checked);setMessage('');}}>Review {row.name} battle</button>
    </div>:<p role="status">{checked?.reason}</p>}
    {planned&&<section className="dl-review" tabIndex={-1} ref={reviewRef} aria-label="Difficulty battle review" onKeyDown={e=>{if(e.key==='Escape'&&!busyRef.current)setPlanned(null);}}>
     <h3>Confirm {row.name} · Stage {planned.review.choice.stage}</h3><p>{planned.review.firstClear?`A victory records this ladder clear and awards ${money(planned.review.reward.bones)} Bones and ${money(planned.review.reward.essence)} Prime once.`:'This is a practice replay. No rewards or progress will be awarded.'} Normal progress, equipment and saved builds stay unchanged.</p>
     <p>Battle pack: {planned.review.crew.map(member=>save.dinos.find(d=>d.id===member)?.name||member).join(' → ')}. No automatic follow-up fight.</p>
     <div className="dl-actions"><button type="button" disabled={locked||canonical!==token} onClick={confirm}>Confirm {row.name} battle</button><button type="button" disabled={busy} onClick={()=>setPlanned(null)}>Cancel ladder review</button></div>
    </section>}
   </>}
  </>}
  <p role="status" aria-live="polite">{message}</p>
 </section>;
}
