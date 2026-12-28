import {plainMechanic} from './bossTactics.js';
import './researchWorkspace.css';
import React,{useState} from "react";
import {CheckCircle2,ChevronRight,Coins,Crown,Dna,Flame,Lock,Map,Shield,Swords,Target,Zap} from "lucide-react";
import {encounters,money} from "./game.js";
import {PRIME_FRONTIER_HUNTS,primeFrontierBoard} from "./primeFrontier.js";
import "./primeFrontier.css";

function FrontierReward({reward}){
 return <div className="pf-rewards"><span><Coins size={14}/>{money(reward.bones)} Bones</span><span><Zap size={14}/>{reward.essence} Prime</span><span><Dna size={14}/>{reward.shards} Shards</span></div>;
}

export default function PrimeFrontierBoard({save,stamina,now=Date.now(),onStart,battleActive=false}){
 const board=primeFrontierBoard(save,encounters,now);
 const [selectedId,setSelectedId]=useState(board.hunts[0].id),selected=board.hunts.find(h=>h.id===selectedId)||board.hunts[0];
 return <section className="pf-board" aria-labelledby="pf-title">
  <header className="pf-heading"><div><span className="pf-kicker"><Map size={14}/> FINITE ENDGAME CHALLENGE</span><h2 id="pf-title">PRIME FRONTIER</h2><p>Five advanced Guardian Hunts test Prime Growth, set gear, hybrid teams and field mastery. Each trophy pays once; replay runs give no extra rewards.</p></div><div className="pf-progress"><strong>{board.cleared}<small> / {PRIME_FRONTIER_HUNTS.length}</small></strong><span>FRONTIER TROPHIES</span></div></header>
  <div className="pf-gate"><Shield size={16}/><span>{!board.campaignCleared?"Clear campaign stage 10,000 to enter the Frontier.":!board.trialsCleared?"Clear all five Prime Trial ranks to reveal the Frontier.":"Five permanent first-clear trophies · no repeat currency or DNA rewards."}</span><span><Flame size={14}/>{stamina.value}/100 stamina</span></div>
  <nav className="rw-choices" aria-label="Prime Frontier hunts">{board.hunts.map(h=><button type="button" key={h.id} aria-pressed={selected.id===h.id} onClick={()=>setSelectedId(h.id)}>Hunt {h.rank} · {h.name}<small>{h.cleared?'TROPHY EARNED':h.unlocked?'AVAILABLE':'LOCKED'} · {h.stamina} stamina</small></button>)}</nav><div className="pf-grid">{[selected].map(hunt=>{
   const canStart=hunt.unlocked&&stamina.value>=hunt.stamina&&!battleActive;
   const status=hunt.cleared?"TROPHY EARNED":hunt.unlocked?"FIRST CLEAR READY":"LOCKED";
   const Icon=hunt.cleared?CheckCircle2:hunt.unlocked?Crown:Lock;
   return <article className={"pf-card"+(hunt.unlocked?"":" is-locked")+(hunt.cleared?" is-cleared":"")} key={hunt.id}>
    <header><span className="pf-rank">{hunt.icon}<small>HUNT {hunt.rank}</small></span><div><span className="pf-status"><Icon size={13}/>{status}</span><h3>{hunt.name}</h3><p>{hunt.subtitle}</p></div></header>
    <div className="pf-encounter"><Swords size={16}/><span>{hunt.enemy}</span><small>Tier 10 · Stage {money(hunt.sourceStage)}</small></div>
    <div className="pf-proof"><Target size={16}/><div><strong>Frontier proof</strong><p>{hunt.proofLabel}</p>{hunt.reason&&!hunt.cleared&&<small>{hunt.reason}</small>}</div></div>
    <div className="pf-mechanic"><Flame size={15}/><div><strong>{hunt.mechanic.name}</strong><p>{plainMechanic(hunt.mechanic)}</p><small>{hunt.mechanic.warning} · every {hunt.mechanic.period} rounds · Health ×{hunt.healthMultiplier} · Attack ×{hunt.attackMultiplier.toFixed(2)}</small></div></div>
    <div className="pf-payout"><b>{hunt.cleared?"FIRST CLEAR CLAIMED":"ONE-TIME TROPHY REWARD"}</b><FrontierReward reward={hunt.firstReward}/></div>
    <button type="button" className="pf-fight" disabled={!canStart} onClick={()=>onStart(hunt.id)}>{!hunt.unlocked?"LOCKED · COMPLETE THE PROOF":stamina.value<hunt.stamina?"NEED "+hunt.stamina+" STAMINA":hunt.cleared?"REPLAY · NO REWARD":"ENTER PRIME HUNT"}<ChevronRight size={16}/></button>
   </article>;
  })}</div>
  <p className="pf-footnote">Hunts use your current pack and cost stamina. You get Bones, Prime Essence and Shards the first time you win each one. They don’t give DNA or gear sets.</p>
 </section>;
}
