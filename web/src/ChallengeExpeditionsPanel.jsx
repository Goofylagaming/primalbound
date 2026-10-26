import React,{useMemo,useState} from "react";
import {Trophy,Compass,Shield} from "lucide-react";
import {biomes,encounters,money,speciesForDino} from "./game.js";
import {formationOrder,FORMATION_POSITIONS} from "./packPresets.js";
import {missionAwayIds} from "./sanctuaryMissions.js";
import {CHALLENGE_EXPEDITIONS,OPERATION_TYPES,OPERATION_MODIFIERS,operationReview} from "./expeditionOperations.js";
import {normalizeChallengeExpeditions} from "./challengeExpeditionState.js";

export default function ChallengeExpeditionsPanel({save,active,battleActive,onDispatch,onViewOperation}){
 const [challengeId,setChallenge]=useState(CHALLENGE_EXPEDITIONS[0].id);
 const [slots,setSlots]=useState(()=>[formationOrder(save)[0]||"","",""]);
 const [biomeId,setBiome]=useState(biomes[0].id);
 const challenge=CHALLENGE_EXPEDITIONS.find(x=>x.id===challengeId),type=OPERATION_TYPES.find(x=>x.id===challenge.typeId),modifier=OPERATION_MODIFIERS.find(x=>x.id===challenge.modifierId);
 const progress=normalizeChallengeExpeditions(save.challengeExpeditions),record=progress.records[challengeId],crew=slots.filter(Boolean),away=missionAwayIds(save);
 const regions=biomes.filter((b,i)=>encounters.some(e=>e.biome===i&&e.global<=save.stage)),owned=save.dinos.filter(d=>d.owned);
 const review=useMemo(()=>operationReview(save,{challengeId,biomeId,crew:slots.filter(Boolean),supply:"none"},{biomes,encounters}),[save,challengeId,biomeId,slots]);
 const selectChallenge=id=>{setChallenge(id);if(id==="lone-tracker")setSlots(current=>[current.find(Boolean)||"","",""]);};
 const dispatch=()=>{if(!review.ok||active||battleActive)return;onDispatch(review);onViewOperation();};
 return <section className="challenge-board">
  <div className="panel challenge-intro"><Trophy size={25}/><div><h2>Challenge expeditions</h2><p>Five permanent contracts test different crews and equipment choices. Clear every node and extract to earn each medal. Retry whenever you like; medals have no expiry.</p><small>Routes use your latest unlocked tier in the selected region. The route stays fixed for the same contract, region and campaign stage.</small></div><b>{CHALLENGE_EXPEDITIONS.filter(x=>progress.records[x.id].cleared).length} / 5 MEDALS</b></div>
  <div className="challenge-cards" aria-label="Challenge contracts">{CHALLENGE_EXPEDITIONS.map(item=>{const r=progress.records[item.id],locked=save.stage<item.minStage;return <button key={item.id} className={(item.id===challengeId?"selected ":"")+(r.cleared?"earned":"")} onClick={()=>selectChallenge(item.id)} aria-pressed={item.id===challengeId}><span>{r.cleared?<Trophy size={18}/>:<Shield size={18}/>} {locked?"LOCKED":r.cleared?"MEDAL EARNED":"OPEN CONTRACT"}</span><h3>{item.name}</h3><p>{item.rule}</p><small>{locked?`Stage ${money(item.minStage)}`:`${r.attempts} attempts · best ${r.bestCleared}/${OPERATION_TYPES.find(t=>t.id===item.typeId).nodes} nodes`}</small></button>})}</div>
  {active?<div className="panel op-planner"><h3>A field crew is already deployed</h3><p>Complete or extract the current operation before starting another contract.</p><div className="op-actions"><button onClick={onViewOperation}>VIEW CURRENT OPERATION</button></div></div>:<div className="panel op-planner">
   <div className="section-heading"><Trophy size={20}/><div><h2>{challenge.name}</h2><p>{challenge.rule} Clear all {type.nodes} nodes to earn the {challenge.medal}.</p><small>{type.name} · {modifier.name} · no optional supply kit</small></div></div>
   <div className="op-form-grid"><label>Region<select value={biomeId} onChange={e=>setBiome(e.target.value)}>{regions.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}</select><small>Enemies come from the latest tier you have reached here.</small></label><label>Permanent record<strong>{record.cleared?`${challenge.medal} earned`:`Best: ${record.bestCleared}/${type.nodes} nodes`}</strong><small>{record.attempts} attempts. Normal Bones and fossil cargo are held until extraction.</small></label></div>
   <div className="crew-select"><div className="section-heading"><Shield size={18}/><div><h3>Challenge crew</h3><p>Choose one to three companions in formation order. The selected crew and equipment are frozen at dispatch.</p></div></div><div className="op-form-grid">{FORMATION_POSITIONS.map((position,index)=><label key={position}>{position}<select aria-label={`Challenge ${position}`} value={slots[index]||""} disabled={battleActive} onChange={e=>setSlots(current=>{const next=[...current];next[index]=e.target.value;const chosen=next.filter(Boolean);return [...chosen,...Array(3-chosen.length).fill("")];})}><option value="">Empty position</option>{owned.map(d=><option key={d.id} value={d.id} disabled={away.has(d.id)||crew.includes(d.id)&&slots[index]!==d.id}>{d.name||speciesForDino(d)?.name||d.id} · Lv {d.level}{d.prime?" · Prime":""}{away.has(d.id)?" · Away":""}</option>)}</select></label>)}</div></div>
   <div className="op-review"><div><span className="eyebrow">CHALLENGE REVIEW</span><strong>{review.ok?`${type.nodes} nodes · ${money(review.review.baseMin)}–${money(review.review.baseMax)} Bones per node + one fossil`:review.reason}</strong><small>{review.ok?`${review.review.costs.herbs} Herbs / ${review.review.costs.stones} Stone on dispatch. Full extraction earns a cosmetic medal.`:"Meet the contract, research and crew requirements before dispatch."}</small></div><button className="primary" disabled={!review.ok||battleActive} onClick={dispatch}><Compass size={16}/> START CHALLENGE</button></div>
  </div>}
 </section>;
}
