import {foeLine,storyFoe} from "./storyFoes.js";
import ReplayMechanicSummary from './ReplayMechanicSummary.jsx';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {Target,Shield,Swords,Compass,ChevronRight,ChevronLeft,Play,Pause,RotateCcw,Users,Heart,FlaskConical,Info,Lock,Check,ArrowUpRight,Layers,X} from 'lucide-react';
import {biomes,encounters,money} from './game.js';
import PackPreview from './TrainingPackPreview.jsx';
import PracticeWorkspaceNav from './PracticeWorkspaceNav.jsx';
import {setsForBoss} from './equipmentSets.js';
import {TRAINING_TRIALS,TRAINING_ROUND_CAP,trainingEncounter,trainingPacks,trainingStateKey,trainingShortcuts,prepareTraining,prepareSharedTraining,runTraining,trainingMechanics} from './trainingGrounds.js';
import {PRIME_TRIALS,primeTrialBoard,primeTrialEncounter} from './primeTrials.js';
import './trainingGrounds.css';
const percent=n=>`${Math.max(0,Math.min(100,n)).toFixed(1)}%`;
function Meter({value,label,enemy=false}){
 return <div className={'tg-meter'+(enemy?' enemy':'')} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}><span style={{width:Math.max(0,Math.min(100,value))+'%'}}/></div>;
}
export default function CampaignTrainingPage({save,initialStage,initialTrialId,initialPackId,onInspect,onNavigate}){
 const initialTrial=PRIME_TRIALS.find(trial=>trial.id===initialTrialId)||null;
 const [trialId,setTrialId]=useState(initialTrial?.id||null);
 const [stage,setStage]=useState(()=>initialTrial?.sourceStage||(trainingEncounter(initialStage)?initialStage:trainingShortcuts(save).frontier));
 const [draft,setDraft]=useState(String(stage)),[packId,setPackId]=useState(initialPackId||'current');
 const [workspace,setWorkspace]=useState('setup'),resultsRef=useRef(null),replayRef=useRef(null);
 const [result,setResult]=useState(null),[progress,setProgress]=useState(null),[error,setError]=useState('');
 const [reportId,setReportId]=useState('current'),[round,setRound]=useState(0),[playing,setPlaying]=useState(false);
 const request=useRef(null);
 const fingerprint=useMemo(()=>trainingStateKey(save),[save]);
 const packs=useMemo(()=>trainingPacks(save),[save]),shortcuts=trainingShortcuts(save);
 const preview=useMemo(()=>prepareTraining(save,stage,packId,trialId),[save,stage,packId,trialId]);
 const encounter=trialId?primeTrialEncounter(trialId,encounters):trainingEncounter(stage),tier=Math.floor((stage-1)/1000),biome=Math.floor((stage-1)%1000/50);
 const chapter=useMemo(()=>encounters.slice(tier*1000+biome*50,tier*1000+biome*50+50),[tier,biome]);
 const report=result?.reports.find(r=>r.id===reportId)||result?.reports[0],replay=report?.example.replay||[];
 const currentFrame=replay[Math.min(round,Math.max(0,replay.length-1))];
 const locked=trialId?!primeTrialBoard(save).find(item=>item.id===trialId)?.unlocked:stage>save.stage,loot=setsForBoss(encounter.mutation?.id);
 useEffect(()=>{
  request.current?.abort();setWorkspace('setup');setResult(null);setProgress(null);setPlaying(false);setRound(0);setError('');
  return()=>request.current?.abort();
 },[fingerprint,stage,packId,trialId]);
 useEffect(()=>{
  if(!playing)return;
  const timer=setInterval(()=>setRound(r=>Math.min(r+1,replay.length-1)),600);
  return()=>clearInterval(timer);
 },[playing,replay]);
 useEffect(()=>{if(round>=replay.length-1)setPlaying(false);},[round,replay.length]);
 useEffect(()=>{if(workspace!=='replay')setPlaying(false);const node=workspace==='report'?resultsRef.current:workspace==='replay'?replayRef.current:null;node?.scrollIntoView({block:'start'});node?.focus({preventScroll:true});},[workspace,result]);
 function selectStage(value){
  if(!trainingEncounter(value)){setError('Enter a whole stage number from 1 to 10,000.');return;}
  setTrialId(null);setStage(value);setDraft(String(value));setError('');
 }
 function selectTrial(value){
  const trial=PRIME_TRIALS.find(item=>item.id===value);
  setTrialId(trial?.id||null);
  if(trial){setStage(trial.sourceStage);setDraft(String(trial.sourceStage));}
  setError('');
 }
 const [sharedCode,setSharedCode]=useState('');
 async function start(compare=false){
  request.current?.abort();const controller=new AbortController();request.current=controller;
  const plan=compare==='shared'?prepareSharedTraining(save,stage,sharedCode,trialId):prepareTraining(save,stage,compare?'all':packId,trialId);
  if(!plan.ok){setError(plan.reason);return;}
  setResult(null);setError('');setPlaying(false);setRound(0);setProgress({done:0,total:plan.packs.length*TRAINING_TRIALS,pack:plan.packs[0].name});
  try{
   const next=await runTraining(plan,{signal:controller.signal,onProgress:p=>{if(!controller.signal.aborted)setProgress(p);}});
   if(!controller.signal.aborted){setResult(next);setReportId(next.reports[0].id);setProgress(null);setWorkspace('report');}
  }catch(e){if(!controller.signal.aborted){setProgress(null);setError(e.message||'Practice could not finish. Your saved game is unchanged.');}}
 }
 function cancel(){request.current?.abort();setProgress(null);setError('Practice cancelled. Your saved game is unchanged.');}
 function showReport(id){setReportId(id);setRound(0);setPlaying(false);}
 return <div className="training-page practice-workspace-page">
  <header className="tg-heading"><div><span className="op-kicker">OUTPOST TACTICAL GROUNDS</span><h1>Scout the fight. Shape your pack.</h1><p>Try a formation, inspect the battle and prepare for your next expedition.</p></div><span className="tg-seal"><Target size={28}/><b>PRACTICE ONLY</b></span></header>
  <div className="tg-safety"><Shield size={20}/><p><strong>No stamina spent. No rewards awarded.</strong> Practice never advances stages, credits contracts or changes your active pack. Locked encounters can be rehearsed, not unlocked.</p></div>
  <PracticeWorkspaceNav value={workspace} onChange={setWorkspace} ready={Boolean(result)}/><div hidden={workspace!=='setup'}>
  <div className="tg-layout"><section className="tg-panel tg-setup" aria-label="Practice setup">
   <div className="tg-panel-heading"><h2><Compass size={18}/>Choose an encounter</h2><span>{locked?'LOCKED · PRACTICE ONLY':stage<save.stage?'CLEARED ENCOUNTER':'CURRENT FRONTIER'}</span></div>
   <div className="tg-shortcuts"><button onClick={()=>selectStage(shortcuts.frontier)}>Current frontier</button><button disabled={!shortcuts.guardian} onClick={()=>selectStage(shortcuts.guardian)}>Next guardian</button><button disabled={!shortcuts.mutant} onClick={()=>selectStage(shortcuts.mutant)}>Next mutant</button></div>
   <label className="tg-pack-select">Practice target<select aria-label="Practice target" value={trialId||'campaign'} onChange={e=>e.target.value==='campaign'?selectTrial(''):selectTrial(e.target.value)}><option value="campaign">Campaign encounter</option>{PRIME_TRIALS.map(trial=><option key={trial.id} value={trial.id}>Prime Trial {trial.rank} · {trial.name}</option>)}</select></label>
   {!trialId&&<form className="tg-stage-form" onSubmit={e=>{e.preventDefault();selectStage(Number(draft));}}><label>Global stage<input aria-label="Practice stage" type="number" min="1" max="10000" step="1" value={draft} onChange={e=>setDraft(e.target.value)}/></label><button className="tg-button" type="submit">View stage<ChevronRight size={14}/></button></form>}
   {!trialId&&<div className="tg-selectors"><label>Expedition<select aria-label="Practice expedition" value={tier} onChange={e=>selectStage(Number(e.target.value)*1000+biome*50+encounter.level)}>{Array.from({length:10},(_,i)=><option key={i} value={i}>Tier {i+1}</option>)}</select></label><label>Biome<select aria-label="Practice biome" value={biome} onChange={e=>selectStage(tier*1000+Number(e.target.value)*50+encounter.level)}>{biomes.map((b,i)=><option key={b.id} value={i}>{b.name}</option>)}</select></label><label className="tg-encounter-select">Encounter<select aria-label="Practice encounter" value={stage} onChange={e=>selectStage(Number(e.target.value))}>{chapter.map(e=><option key={e.global} value={e.global}>{e.global} · {storyFoe(e).enemy}{e.mutation?' · MUTANT':e.boss?' · GUARDIAN':''}</option>)}</select></label></div>}
   <section className="tg-opponent"><div><small>{trialId?'PRIME TRIAL RANK '+encounter.primeTrial.rank:'STAGE '+money(stage)+' · '+(encounter.mutation?'GENETIC ANOMALY':encounter.boss?'GUARDIAN':'WILD ENCOUNTER')}</small><h3>{storyFoe(encounter).enemy.replace(/^THE /,'')}</h3><p>{biomes[biome].name} · Tier {tier+1} · {money(encounter.power)} base threat</p></div>{locked?<Lock size={23}/>:<Swords size={23}/>}</section>
   <div className="tg-mechanics"><h3><Info size={15}/>Know the threat</h3>{trainingMechanics(encounter).map(text=><p key={text}>{text}</p>)}</div>
   {loot.length>0&&<p className="tg-loot"><Layers size={14}/><span><b>Real campaign loot:</b> Tier {tier+1} {loot.map(s=>s.name).join(' or ')} set pieces. Practice awards none.</span></p>}
   <button className="tg-button wide" onClick={()=>trialId?onNavigate('forge'):onInspect(stage)}>{trialId?'View Prime Forge board':locked?'Preview in Expedition':'Open in Expedition'}<ArrowUpRight size={15}/></button>
  </section>
  <section className="tg-panel tg-formation" aria-label="Pack selection"><div className="tg-panel-heading"><h2><Users size={18}/>Choose your formation</h2><button className="tg-link" onClick={()=>onNavigate('roster')}>Saved packs<ArrowUpRight size={14}/></button></div>
   <label className="tg-pack-select">Practice pack<select aria-label="Practice pack" value={packs.some(p=>p.id===packId)?packId:''} onChange={e=>setPackId(e.target.value)}>{!packs.some(p=>p.id===packId)&&<option value="">Saved pack removed</option>}{packs.map(p=><option value={p.id} key={p.id}>{p.name}{p.available?'':' · unavailable'}</option>)}</select></label>
   <PackPreview pack={preview.ok?preview.packs[0]:null}/>
   {!preview.ok&&<p className="tg-warning">{preview.reason}</p>}
   <div className="tg-run-controls"><button className="tg-button primary" disabled={!!progress||!preview.ok} onClick={()=>start()}><Play size={16}/>Run 20 practice fights</button><button className="tg-button" disabled={!!progress||!packs.some(p=>p.available)} onClick={()=>start(true)}><Users size={16}/>Compare current + saved packs</button></div>
   <label className="tg-pack-select">Shared pack code<textarea value={sharedCode} maxLength={2500} onChange={event=>setSharedCode(event.target.value)}/></label>
   <button className="tg-button" disabled={!!progress||!sharedCode.trim()} onClick={()=>start('shared')}>Compare current + shared pack</button>
   <p className="tg-note">Shared practice uses your matched companions’ growth and level-one copies of the shared gear templates.</p>
   <p className="tg-note">Twenty repeatable samples per pack, using the real campaign battle engine and the same seed schedule. Results are not guaranteed live win odds. Fights stop after {TRAINING_ROUND_CAP} rounds; unfinished fights are not counted as wins.</p>
   <button className="tg-link" onClick={()=>onNavigate('equipment')}>Adjust equipment in the Armoury<ArrowUpRight size={14}/></button>
   {progress&&<div className="tg-progress" role="status"><strong>Testing {progress.pack} · {progress.done}/{progress.total}</strong><Meter value={progress.done/progress.total*100} label="Practice samples completed"/><button className="tg-button" onClick={cancel}><X size={14}/>Cancel practice</button></div>}
   {error&&<p className="tg-warning" role="alert">{error}</p>}
  </section></div>
  </div>
  {result&&<section hidden={workspace!=='report'} className="tg-results" aria-label="Practice results" ref={workspace==='report'?resultsRef:null} tabIndex={-1}><div className="tg-results-heading"><div><span className="op-kicker">CONTROLLED CAMPAIGN REHEARSAL</span><h2>Practice report · Stage {money(result.stage)}</h2><p>Each pack starts at full battle Health with its own existing equipment. Selecting a report does not equip that pack.</p></div><span className="tg-report-stamp"><FlaskConical size={18}/>NO SAVE CHANGES</span></div>
   {result.skipped.map(p=><p className="tg-warning" key={p.id}>{p.name} skipped: {p.reason}</p>)}
   <div className="tg-comparison" aria-label="Pack comparison">{result.reports.map(r=><button key={r.id} className="tg-report-card" aria-pressed={report?.id===r.id} onClick={()=>showReport(r.id)}><span>{r.name}</span><strong>{r.wins}<small> / {r.trials} wins</small></strong><Meter value={r.wins/r.trials*100} label={r.name+' sample wins'}/><span className="tg-sample-counts">{r.losses} defeats · {r.unresolved} round limits</span><small>Average Health remaining: {percent(r.meanHealthPercent)}</small></button>)}</div>
   {report&&<><div className="tg-report-stats"><div><small>WIN ROUNDS · AVERAGE</small><strong>{report.meanWinRounds===null?'—':report.meanWinRounds.toFixed(1)}</strong></div><div><small>DAMAGE DEALT · AVERAGE</small><strong>{money(Math.round(report.meanDamage))}</strong></div><div><small>DAMAGE TAKEN · AVERAGE</small><strong>{money(Math.round(report.meanReceived))}</strong></div><div><small>HEALING · AVERAGE</small><strong>{money(Math.round(report.meanHealing))}</strong></div></div>
   {report.unresolved>0&&<p className="tg-warning">{report.unresolved} samples reached the {TRAINING_ROUND_CAP}-round limit without a winner. They are not victories or confirmed defeats.</p>}
</>}
  </section>}
  {report&&<div hidden={workspace!=='replay'}><section className="tg-panel tg-replay" ref={workspace==='replay'?replayRef:null} tabIndex={-1} aria-label="Sample battle replay"><p className="tg-note">{result.encounter.primeTrial?'Prime Trial '+result.encounter.primeTrial.rank:'Stage '+money(result.stage)} · {result.encounter.enemy}</p><label className="tg-pack-select">Replay pack<select aria-label="Campaign replay pack" value={report.id} onChange={e=>showReport(e.target.value)}>{result.reports.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label><div className="tg-panel-heading"><h2><RotateCcw size={18}/>Sample 1 replay · {report.name}</h2><span>{report.example.outcome==='victory'?'PRACTICE VICTORY':report.example.outcome==='defeat'?'PRACTICE DEFEAT':'ROUND LIMIT'}</span></div><p className="tg-note">One example fight from the 20 samples, not the average result. Scrub through its rounds to inspect targeting, healing and guardian attacks.</p>
   {currentFrame&&<><div className="tg-arena"><div className="tg-replay-pack">{currentFrame.units.map(u=><div key={u.id} className={u.hp<=0?'fallen':''}><strong>{u.name}<small>{money(u.hp)} / {money(u.max)} HP</small></strong><Meter value={100*u.hp/u.max} label={u.name+' replay health'}/></div>)}</div><span className="tg-arena-vs"><Swords size={26}/><small>ROUND {currentFrame.round}</small></span><div className="tg-replay-enemy"><span>{currentFrame.phase}</span><h3>{result.encounter.enemy.replace(/^THE /,'')}</h3><p>{money(currentFrame.enemyHP)} / {money(currentFrame.enemyMax)} HP</p><Meter value={100*currentFrame.enemyHP/currentFrame.enemyMax} label="Enemy replay health" enemy/><ReplayMechanicSummary frame={currentFrame}/></div></div>
   <div className="tg-replay-controls"><button aria-label="Restart practice replay" onClick={()=>{setRound(0);setPlaying(false);}}><RotateCcw size={16}/></button><button aria-label="Previous practice round" disabled={!round} onClick={()=>{setPlaying(false);setRound(r=>r-1);}}><ChevronLeft size={17}/></button><button onClick={()=>{if(round===replay.length-1)setRound(0);setPlaying(p=>!p);}}>{playing?<Pause size={16}/>:<Play size={16}/>} {playing?'Pause':'Play replay'}</button><button aria-label="Next practice round" disabled={round>=replay.length-1} onClick={()=>{setPlaying(false);setRound(r=>r+1);}}><ChevronRight size={17}/></button><label>Round {round}/{replay.length-1}<input aria-label="Practice replay round" type="range" min="0" max={replay.length-1} value={round} onChange={e=>{setPlaying(false);setRound(Number(e.target.value));}}/></label></div>
   <div className="tg-log" aria-label={'Round '+round+' practice events'}>{currentFrame.events.map((line,i)=><p key={i}>{line}</p>)}</div></>}
   </section></div>}
  {workspace==='setup'&&!result&&!progress&&<div className="tg-empty"><Target size={30}/><div><h2>Find the pack that fits the fight.</h2><p>Try a guardian, compare your saved teams, then adjust growth, gear or companions before the real encounter.</p></div></div>}
  <footer className="tg-footer">Practice uses your current expedition ascension, even when previewing a higher tier. Reports clear when combat-relevant saved data changes, and are not stored in your cloud save. Choose Dungeon runs above to rehearse all five floors. Titan power checks are not simulated here.</footer>
 </div>;
}
