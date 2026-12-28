import {plainMechanic} from './bossTactics.js';
import './researchWorkspace.css';
import React,{useState} from 'react';
import {CheckCircle2,ChevronRight,Coins,Crown,Dna,Flame,Heart,Lock,Shield,Swords,Target,Zap} from 'lucide-react';
import {money} from './game.js';
import {PRIME_MASTERY,PRIME_TRIALS,PRIME_TRIAL_REPEAT_REWARD_LIMIT,primeTrialBoard,normalizePrimeTrials} from './primeTrials.js';
import PrimeFrontierBoard from './PrimeFrontierBoard.jsx';
import './primeTrials.css';

function Reward({reward}){
 return <div className="pt-rewards"><span><Coins size={14}/>{money(reward.bones)} Bones</span><span><Zap size={14}/>{reward.essence} Prime</span><span><Dna size={14}/>{reward.shards} Shards</span></div>;
}

export default function PrimeTrialsBoard({save,stamina,now=Date.now(),onStart,onStartFrontier,onPractice,onSelectMastery,battleActive=false,includeFrontier=true}){
 const board=primeTrialBoard(save,now),state=normalizePrimeTrials(save.primeTrials,now);
 const [section,setSection]=useState('ranks'),[selectedId,setSelectedId]=useState(()=>board.find(t=>t.unlocked&&!t.firstCleared)?.id||board[0].id);
 const selected=board.find(t=>t.id===selectedId)||board[0];
 const cleared=board.filter(trial=>trial.firstCleared).length;
 return <section className="pt-board panel" aria-labelledby="pt-board-title">
  <header className="pt-heading"><div><span className="pt-kicker"><Crown size={15}/> POST-CAMPAIGN CHALLENGE</span><h2 id="pt-board-title">PRIME TRIALS</h2><p>Five optional guardian ranks open after stage 10,000. Ranks I–IV unlock the next Prime Growth tier; the fifth rank is the final crown.</p></div><div className="pt-progress"><strong>{cleared}<small> / {PRIME_TRIALS.length}</small></strong><span>RANKS CLEARED</span></div></header>
  <div className="pt-gate"><Shield size={16}/><span>{save.stage>10000?'Campaign clear recorded · Prime Trials are available.':'Clear campaign stage 10,000 to open the board.'}</span><span><Flame size={14}/>{stamina.value}/100 stamina</span></div>
  <nav className="rw-choices" aria-label="Prime Trial sections">{[['ranks','Trial ranks'],['mastery','Prime Mastery']].map(([value,label])=><button type="button" key={value} aria-pressed={section===value} onClick={()=>setSection(value)}>{label}</button>)}</nav><div hidden={section!=='ranks'}><nav className="rw-choices" aria-label="Prime Trial ranks">{board.map(t=><button type="button" key={t.id} aria-pressed={selected.id===t.id} onClick={()=>setSelectedId(t.id)}>Rank {t.rank} · {t.name}<small>{t.firstCleared?'CLEARED':t.unlocked?'AVAILABLE':'LOCKED'} · {t.stamina} stamina</small></button>)}</nav><div className="pt-trial-grid">{[selected].map(trial=>{
   const canStart=trial.unlocked&&stamina.value>=trial.stamina&&!battleActive;
   const status=!trial.unlocked?'LOCKED':!trial.firstCleared?'FIRST CLEAR READY':trial.repeatRewardsRemaining?'CLEARED · '+trial.repeatRewardsRemaining+'/'+PRIME_TRIAL_REPEAT_REWARD_LIMIT+' REPEAT REWARDS LEFT':'WEEKLY REWARDS CAPPED';
   return <article className={'pt-trial-card'+(trial.unlocked?'':' is-locked')+(trial.firstCleared?' is-cleared':'')} key={trial.id}>
    <header><span className="pt-rank">{trial.icon}<small>RANK {trial.rank}</small></span><div><span className="pt-status">{trial.unlocked?<CheckCircle2 size={13}/>:<Lock size={13}/>} {status}</span><h3>{trial.name}</h3><p>{trial.subtitle}</p></div></header>
    <div className="pt-encounter"><Swords size={16}/><span>{trial.enemy}</span><small>Tier 10 · Stage {money(trial.sourceStage)}</small></div>
    <div className="pt-mechanic"><Target size={16}/><div><strong>{trial.mechanic.name}</strong><p>{plainMechanic(trial.mechanic)}</p><small>Warning: {trial.mechanic.warning} · every {trial.mechanic.period} rounds</small><small>On top of its stage strength: Health ×{trial.healthMultiplier} · Attack ×{trial.attackMultiplier.toFixed(2)}.</small></div></div>
    {trial.mutation&&<div className="pt-mutation"><Flame size={15}/><span>{trial.mutation.name}: {trial.mutation.attackName}</span></div>}
    <div className="pt-payout"><b>{trial.firstCleared?'FIRST CLEAR REWARD':'FIRST CLEAR'}</b><Reward reward={trial.firstReward}/></div>
    <div className="pt-payout pt-repeat"><b>REPEAT · UP TO {PRIME_TRIAL_REPEAT_REWARD_LIMIT} REWARDED CLEARS / WEEK</b><Reward reward={trial.repeatReward}/></div>
    <div className="pt-card-actions"><button type="button" className="pt-fight" disabled={!canStart} onClick={()=>onStart(trial.id)}>{!trial.unlocked?'LOCKED · CLEAR PREVIOUS RANK':stamina.value<trial.stamina?'NEED '+trial.stamina+' STAMINA':trial.firstCleared&&!trial.repeatRewardsRemaining?'FIGHT AGAIN · NO REWARD':trial.firstCleared?'FIGHT AGAIN':'ENTER PRIME TRIAL'}<ChevronRight size={16}/></button><button type="button" className="pt-practice" onClick={()=>onPractice(trial.id)}><Target size={15}/>Practice free</button></div>
   </article>;
  })}</div></div>
  <div hidden={section!=='mastery'}><section className="pt-mastery" aria-labelledby="pt-mastery-title"><div><span className="pt-kicker"><Shield size={14}/> TRIAL-ONLY SIDEGRADES</span><h3 id="pt-mastery-title">Choose one active Prime Mastery</h3><p>Unlocked masteries help in Prime Trials only. They do not raise campaign attack or change existing encounters.</p></div><div className="pt-mastery-options">{PRIME_MASTERY.map(item=>{
   const unlocked=(state.clears[PRIME_TRIALS[item.rank-1]?.id]||0)>0,active=state.activeMastery===item.id;
   const Icon=item.id==='ward'||item.id==='triple-guard'?Shield:item.id==='mender'?Heart:item.id==='riposte'?Swords:Zap;
   return <button type="button" key={item.id} className={'pt-mastery-option'+(active?' is-active':'')} disabled={!unlocked||battleActive} aria-pressed={active} onClick={()=>onSelectMastery(active?null:item.id)}><Icon size={17}/><span><strong>{item.name}</strong><small>{unlocked?item.description:'Clear Prime Trial '+item.rank+' to unlock.'}</small></span>{active&&<CheckCircle2 size={16}/>}</button>;
  })}</div></section></div>
  <p className="pt-footnote">You get Bones, Prime Essence and Shards the first time you beat each rank. Ranks I–IV also let fully grown dinosaurs grow another 25% each. Rank V is the final challenge. Repeat rewards are limited each week and reset on Monday at 00:00 AEST.</p>
  {includeFrontier&&<PrimeFrontierBoard save={save} stamina={stamina} now={now} onStart={onStartFrontier} battleActive={battleActive}/>}
 </section>;
}

export function PrimeTrialJournalSummary({save,now=Date.now(),onNavigate}){
 const board=primeTrialBoard(save,now),cleared=board.filter(trial=>trial.firstCleared).length;
 const next=board.find(trial=>trial.unlocked&&!trial.firstCleared);
 return <section className="pt-journal panel"><div><span className="pt-kicker"><Crown size={14}/> POST-CAMPAIGN RECORD</span><h2>Prime Trials</h2><p>{save.stage>10000?cleared+' of '+PRIME_TRIALS.length+' ranks cleared'+(next?' · Next: '+next.name:' · All ranks conquered.'):'Unlocks after clearing campaign stage 10,000.'}</p></div><div className="pt-journal-progress" role="progressbar" aria-label="Prime Trial ranks cleared" aria-valuemin={0} aria-valuemax={PRIME_TRIALS.length} aria-valuenow={cleared}><span style={{width:(cleared/PRIME_TRIALS.length*100)+'%'}}/></div><button type="button" className="pt-practice" onClick={()=>onNavigate('forge')}>Open Prime Forge<ChevronRight size={15}/></button></section>;
}
