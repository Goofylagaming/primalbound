import ReplayMechanicSummary from './ReplayMechanicSummary.jsx';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {FlaskConical,Shield,Users,Play,X,ArrowUpRight,Heart,Layers,RotateCcw,ChevronLeft,ChevronRight} from 'lucide-react';
import {money} from './game.js';
import {DUNGEONS,dungeonOf} from './dungeonCatalog.js';
import {trainingPacks,trainingStateKey,TRAINING_TRIALS,TRAINING_ROUND_CAP,trainingMechanics} from './trainingGrounds.js';
import {prepareDungeonPractice,runDungeonPractice} from './dungeonPractice.js';
import PackPreview from './TrainingPackPreview.jsx';
import PracticeWorkspaceNav from './PracticeWorkspaceNav.jsx';
import './dungeonPractice.css';
const percent=value=>value===null?'—':Math.max(0,Math.min(100,value)).toFixed(1)+'%';
export default function DungeonPracticePage({save,initialDungeonId,onNavigate}){
 const [routeId,setRouteId]=useState(()=>dungeonOf(initialDungeonId)?.id||DUNGEONS[0].id),[packId,setPackId]=useState('current');
 const [workspace,setWorkspace]=useState('setup'),resultsRef=useRef(null),replayRef=useRef(null);
 const [result,setResult]=useState(null),[progress,setProgress]=useState(null),[error,setError]=useState('');
 const [reportId,setReportId]=useState('current'),[floor,setFloor]=useState(0),[round,setRound]=useState(0);
 const request=useRef(null),fingerprint=useMemo(()=>trainingStateKey(save),[save]);
 const key=JSON.stringify([fingerprint,routeId,packId]),latest=useRef(key);latest.current=key;
 const dungeon=dungeonOf(routeId),packs=useMemo(()=>trainingPacks(save),[save]);
 const preview=useMemo(()=>prepareDungeonPractice(save,routeId,packId),[save,routeId,packId]);
 const visible=result?.selectionKey===key?result:null;
 const report=visible?.reports.find(r=>r.id===reportId)||visible?.reports[0],example=report?.example.floors[floor]||report?.example.floors[0];
 const replay=example?.replay||[],frame=replay[Math.min(round,Math.max(0,replay.length-1))];
 const encounter=preview.ok?preview.packs[0].run.encounters[floor]||preview.packs[0].run.encounters[0]:null;
 useEffect(()=>{request.current?.abort();setWorkspace('setup');setResult(null);setProgress(null);setError('');setFloor(0);setRound(0);return()=>request.current?.abort();},[key]);
 useEffect(()=>{const node=workspace==='report'?resultsRef.current:workspace==='replay'?replayRef.current:null;node?.scrollIntoView({block:'start'});node?.focus({preventScroll:true});},[workspace,visible]);
 function cancel(){request.current?.abort();setProgress(null);setError('Practice cancelled. Your save is unchanged.');}
 async function start(compare){
  request.current?.abort();const controller=new AbortController();request.current=controller;const startedKey=key;
  const plan=prepareDungeonPractice(save,routeId,compare?'all':packId);
  if(!plan.ok){setError(plan.reason);return;}
  setError('');setResult(null);setFloor(0);setRound(0);setProgress({done:0,total:plan.packs.length*TRAINING_TRIALS,pack:plan.packs[0].name,floor:1,sample:1});
  const current=()=>!controller.signal.aborted&&request.current===controller&&latest.current===startedKey;
  try{
   const next=await runDungeonPractice(plan,{signal:controller.signal,onProgress:p=>{if(current())setProgress(p);}});
   if(current()){setResult({...next,selectionKey:startedKey});setReportId(next.reports[0].id);setProgress(null);setWorkspace('report');}
  }catch(e){if(current()){setError(e.message||'The rehearsal could not finish. Your save is unchanged.');setProgress(null);}}
 }
 const tiers=[...new Set(DUNGEONS.map(d=>d.tier))];
 return <div className="training-page dungeon-practice practice-workspace-page">
  <header className="tg-heading"><div><span className="op-kicker">TRAINING GROUNDS</span><h1>PREPARE FOR THE WHOLE RUN</h1><p>Rehearse all five dungeon floors with your current equipment. Find where your pack struggles before paying entry stamina.</p></div><FlaskConical size={34}/></header>
  <div className="tg-safety"><Shield size={24}/><p><b>Free practice.</b> No stamina, rewards, save changes or live dungeon progress. Every sample starts at floor 1 with full Health; survivors recover 20% maximum Health between floors and downed companions stay down.</p></div>
  <PracticeWorkspaceNav value={workspace} onChange={setWorkspace} ready={Boolean(visible)}/><div hidden={workspace!=='setup'}>
  <div className="tg-layout"><section className="tg-panel" aria-label="Dungeon practice target">
   <div className="tg-panel-heading"><h2><Layers size={18}/>Choose a dungeon</h2><span>{save.stage<dungeon.minStage?'LOCKED · PRACTICE ONLY':'UNLOCKED ROUTE'}</span></div>
   <label className="tg-pack-select">Dungeon route<select aria-label="Dungeon practice route" value={routeId} onChange={e=>setRouteId(e.target.value)}>{tiers.map(tier=><optgroup key={tier} label={'Tier '+tier}>{DUNGEONS.filter(d=>d.tier===tier).map(d=><option key={d.id} value={d.id}>{d.name}{save.stage<d.minStage?' · locked at stage '+d.minStage:''}</option>)}</optgroup>)}</select></label>
   <div className="tg-opponent"><div><small>TIER {dungeon.tier} · FIVE-FLOOR REHEARSAL</small><h3>{dungeon.name}</h3><p>{dungeon.subtitle}</p><p>Real entry: {dungeon.stamina} stamina · unlocks at stage {money(dungeon.minStage)}</p></div></div>
   {preview.ok&&<ol className="dp-route">{preview.packs[0].run.encounters.map((e,i)=><li key={i}><span>FLOOR {i+1}</span><strong>{e.enemy}</strong><small>{i===4?'Guardian':i===2?'Elite sentinel':'Wild encounter'}</small></li>)}</ol>}
   {preview.ok&&<div className="tg-mechanics"><h3>Know the Guardian</h3>{trainingMechanics(preview.packs[0].run.encounters[4]).map(text=><p key={text}>{text}</p>)}</div>}
   <p className="tg-note">Locked routes are previews. Practice uses your current expedition ascension and does not unlock a dungeon.</p>
   <button className="tg-button wide" onClick={()=>onNavigate('dungeons')}>Return to Dungeons<ArrowUpRight size={15}/></button>
  </section><section className="tg-panel" aria-label="Dungeon practice pack">
   <div className="tg-panel-heading"><h2><Users size={18}/>Choose your formation</h2><button className="tg-link" onClick={()=>onNavigate('roster')}>Saved packs<ArrowUpRight size={14}/></button></div>
   <label className="tg-pack-select">Practice pack<select aria-label="Dungeon practice pack" value={packs.some(p=>p.id===packId)?packId:''} onChange={e=>setPackId(e.target.value)}>{!packs.some(p=>p.id===packId)&&<option value="">Saved pack removed</option>}{packs.map(p=><option key={p.id} value={p.id}>{p.name}{p.available?'':' · unavailable'}</option>)}</select></label>
   <PackPreview pack={preview.ok?preview.packs[0]:null}/>
   {!preview.ok&&<p className="tg-warning">{preview.reason}</p>}
   {preview.ok&&preview.packs[0].away.length>0&&<p className="tg-warning">A companion is on a Sanctuary Mission. Practice does not recall them; they must return before a real dungeon run.</p>}
   <div className="tg-run-controls"><button className="tg-button primary" disabled={!!progress||!preview.ok} onClick={()=>start(false)}><Play size={16}/>Rehearse 20 dungeon runs</button><button className="tg-button" disabled={!!progress||!packs.some(p=>p.available)} onClick={()=>start(true)}><Users size={16}/>Compare current + saved packs</button></div>
   <p className="tg-note">Twenty repeatable samples per pack. Every pack uses the same seed for each sample and floor. Results describe these samples, not guaranteed live win odds. Fights stop at {TRAINING_ROUND_CAP} rounds; unfinished fights stop that rehearsal without counting as a clear.</p>
   <button className="tg-link" onClick={()=>onNavigate('equipment')}>Adjust equipment in the Armoury<ArrowUpRight size={14}/></button>
   {progress&&<div className="tg-progress" role="status"><strong>{progress.pack} · sample {progress.sample}/20 · floor {progress.floor}/5</strong><progress aria-label="Dungeon rehearsal progress" value={progress.done} max={progress.total}/><p>{progress.done}/{progress.total} samples completed</p><button className="tg-button" onClick={cancel}><X size={14}/>Cancel practice</button></div>}
   {error&&<p className="tg-warning" role="alert">{error}</p>}
  </section></div>
  </div>
  {visible&&<section hidden={workspace!=='report'} className="tg-results" aria-label="Dungeon practice results" ref={workspace==='report'?resultsRef:null} tabIndex={-1}>
   <div className="tg-results-heading"><div><span className="op-kicker">FULL-ROUTE PACK COMPARISON</span><h2>{visible.dungeon.name} · Practice report</h2><p>Each pack uses its own currently equipped gear. Selecting a report does not activate that pack or move equipment.</p></div><span className="tg-report-stamp"><Shield size={18}/>NO SAVE CHANGES</span></div>
   {visible.skipped.map(p=><p key={p.id} className="tg-warning">{p.name} skipped: {p.reason}</p>)}
   <div className="tg-comparison" aria-label="Dungeon pack comparison">{visible.reports.map(r=><button className="tg-report-card" key={r.id} aria-pressed={r.id===report?.id} onClick={()=>{setReportId(r.id);setFloor(0);setRound(0);}}><span>{r.name}</span><strong>{r.wins}<small> / {r.trials} full clears</small></strong><span className="tg-sample-counts">{r.losses} defeats · {r.unresolved} round limits</span><small>Average floors cleared: {r.meanCleared.toFixed(2)}/5</small><small>End-of-run Health: {percent(r.meanHealthPercent)}</small></button>)}</div>
   {report&&<>
    {report.away.length>0&&<p className="tg-warning">This rehearsal includes a companion on a Sanctuary Mission. They must return before real entry.</p>}
    <div className="dp-advice"><h3>{report.wins===20?'All 20 samples cleared the Guardian':report.wins===0?'This pack needs more preparation':'This pack cleared '+report.wins+' of 20 samples'}</h3><p>{report.commonStop?`Most common stopping point: floor ${report.commonStop.floor} (${report.commonStop.count} ${report.commonStop.count===1?'sample':'samples'}). Open Sample replay to review that floor's fight and threats. Compare formations or improve Health, growth and equipped gear before spending stamina.`:'Review remaining Health and downed companions before choosing this pack. Samples do not guarantee a live clear.'}</p><p>Survivor recovery cannot revive a downed companion. A short early fight can still leave the pack too weak for the Guardian.</p></div>
    <div className="dp-table-wrap" role="region" aria-label="Dungeon floor results" tabIndex={0}><table className="dp-table"><caption>{report.name} · floor-by-floor results across all 20 samples</caption><thead><tr><th>Floor</th><th>Reached</th><th>Cleared</th><th>Health after fight</th><th>HP recovered</th></tr></thead><tbody>{report.floors.map(f=><tr key={f.floor}><th>{f.floor}{f.floor===5?' · Guardian':f.floor===3?' · Sentinel':''}</th><td>{f.reached}/20</td><td>{f.cleared}/20</td><td>{percent(f.meanHealthPercent)}</td><td>{f.meanRecovered===null?'—':money(Math.round(f.meanRecovered))}</td></tr>)}</tbody></table></div>
    <p className="tg-note">Health and recovered HP are averages among samples that reached that floor. Health is measured before survivor recovery. Floor 5 grants no recovery.</p>
    {report.unresolved>0&&<p className="tg-warning">{report.unresolved} samples reached a round limit. They are neither victories nor confirmed defeats.</p>}

   </>}
  </section>}
  {report&&<div hidden={workspace!=='replay'}><section className="tg-panel tg-replay" ref={workspace==='replay'?replayRef:null} tabIndex={-1} aria-label="Dungeon sample replay"><p className="tg-note">{visible.dungeon.name} · Full-route practice</p><label className="tg-pack-select">Replay pack<select aria-label="Dungeon replay pack" value={report.id} onChange={e=>{setReportId(e.target.value);setFloor(0);setRound(0);}}>{visible.reports.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label><div className="tg-panel-heading"><h2><RotateCcw size={18}/>Sample 1 · {report.name}</h2><span>{report.example.outcome==='victory'?'FULL CLEAR':report.example.outcome==='defeat'?'DEFEAT':'ROUND LIMIT'}</span></div>
     <p className="tg-note">One example run, not the average. Inspect its reached floors to follow targeting, guardian attacks, downed companions and recovery.</p>
     <label className="tg-pack-select">Replay floor<select aria-label="Dungeon replay floor" value={floor} onChange={e=>{setFloor(Number(e.target.value));setRound(0);}}>{report.example.floors.map((f,i)=><option key={i} value={i}>Floor {f.floor} · {f.enemy} · {f.outcome==='victory'?'cleared':f.outcome==='defeat'?'defeat':'round limit'}</option>)}</select></label>
     {frame&&<><div className="tg-arena"><div className="tg-replay-pack">{frame.units.map(u=><div key={u.id} className={u.hp<=0?'fallen':''}><strong>{u.name}<small>{money(u.hp)} / {money(u.max)} HP</small></strong><progress aria-label={u.name+' dungeon replay Health'} value={u.hp} max={u.max}/></div>)}</div><div className="tg-arena-vs"><Heart size={25}/><small>ROUND {frame.round}</small></div><div className="tg-replay-enemy"><span>{frame.phase}</span><h3>{example.enemy}</h3><p>{money(frame.enemyHP)} / {money(frame.enemyMax)} HP</p><progress aria-label="Dungeon enemy replay Health" value={frame.enemyHP} max={frame.enemyMax}/><ReplayMechanicSummary frame={frame}/></div></div>
     <div className="tg-replay-controls"><button aria-label="Restart dungeon replay" onClick={()=>setRound(0)}><RotateCcw size={16}/></button><button aria-label="Previous dungeon replay round" disabled={!round} onClick={()=>setRound(r=>r-1)}><ChevronLeft size={16}/></button><button aria-label="Next dungeon replay round" disabled={round>=replay.length-1} onClick={()=>setRound(r=>r+1)}><ChevronRight size={16}/></button><label>Round {round}/{replay.length-1}<input aria-label="Dungeon replay round" type="range" min="0" max={replay.length-1} value={round} onChange={e=>setRound(Number(e.target.value))}/></label></div>
     <div className="tg-log" aria-label="Dungeon replay events">{frame.events.map((text,i)=><p key={i}>{text}</p>)}</div></>}
     <p className="tg-note">After this fight: {example.recovered>0?money(example.recovered)+' survivor HP recovered.':'No Health recovered.'} Downed companions remain down.</p>
     {encounter&&<div className="tg-mechanics"><h3>Floor {floor+1} threats</h3>{trainingMechanics(encounter).map(text=><p key={text}>{text}</p>)}</div>}
    </section></div>}
  <footer className="tg-footer">Practice always uses current roster stats, equipment and ascension. It rehearses a new run from floor 1, including when a real dungeon is already active. It never changes that expedition's frozen crew, Health or pending cargo. Reports clear when the target, pack or combat data changes and are not stored in your save.</footer>
 </div>;
}
