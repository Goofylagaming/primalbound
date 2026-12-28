import {plainMechanic} from './bossTactics.js';
import React,{useState} from 'react';
import {encounters,money,speciesForDino} from './game.js';
import {riftToken} from './ancientRift.js';
import {riftRoutes,riftRouteReward,riftEventPerk,riftGuardian,RIFT_PERKS,RIFT_TITLES} from './ancientRiftRoutes.js';
import {weekStart} from './weeklyContractCore.js';

const routes={battle:'Battle',elite:'Elite',rest:'Rest',fossil:'Fossil',event:'Event',guardian:'Guardian'};
const perks={fury:'Fury · +8% strike Attack',ward:'Ward · less incoming damage',renewal:'Renewal · periodic healing'};

export default function AncientRiftPage({save,now,onAction,blocked}){
 const [message,setMessage]=useState('');
 const [busy,setBusy]=useState(false);
 const [review,setReview]=useState(false);
 const state=save.ancientRift,run=state?.active;
 const guardian=run?.status==='route'&&(run.depth+1)%5===0?riftGuardian(run.seed,run.depth+1):null;
 const token=run?riftToken(run):null;
 async function act(type,value){
  if(busy||blocked)return;
  setBusy(true);
  try{
   const result=await onAction({type,value,token});
   setMessage(result.ok?(type==='bank'?'Banked '+money(result.bones)+' Bones.':'Rift progress saved.'):result.reason);
   if(result.ok)setReview(false);
  }catch{setMessage('The Rift action could not finish. Try again.');}
  finally{setBusy(false);}
 }
 return <div className="panel">
  <h1>Ancient Rift</h1>
  <p>See how deep your pack can go. You choose the path, and every fifth fight is a boss.</p>
  <p>Your deepest finished run this week: {state?.weekly?.week===weekStart(now)?money(state.weekly.depth):'0'}</p>
  <p>All-time best depth: {money(state?.bestDepth??state?.weekly?.depth??0)}</p>
  <ul aria-label="Rift titles">{RIFT_TITLES.map(({depth,title})=><li key={depth}>{title} · Depth {depth} · {(state?.bestDepth??state?.weekly?.depth??0)>=depth?'Unlocked':'Locked'}</li>)}</ul>
  {!run?<><p>{save.stage<=encounters.length?'Clear Stage 10,000 to enter.':'You need three dinosaurs that aren’t busy. You keep the same pack and gear for the whole run.'}</p>
   <button type="button" disabled={busy||blocked||save.stage<=encounters.length} onClick={()=>act('begin')}>Enter Ancient Rift</button></>:<>
   <h2>Depth {money(run.depth)} · {money(run.heldBones)} Bones held</h2>
   <ul>{run.snapshot.party.map((dino,index)=><li key={dino.id}>{dino.name||speciesForDino(dino)?.name} · {run.health?money(run.health[index])+' Health':'Full Health'}</li>)}</ul>
   {run.perks.length>0&&<p>Active perks: {run.perks.join(', ')}</p>}
   {run.lastBattle&&<section aria-label="Last Rift battle"><h3>{run.lastBattle.victory?'Victory':'Defeat'} · {run.lastBattle.enemy}</h3>
    <p>{run.lastBattle.rounds} rounds</p><ul>{run.lastBattle.feed.map((line,index)=><li key={index}>{line}</li>)}</ul>
   </section>}
   {run.status==='route'&&<section aria-label="Next Rift route"><h3>Choose a route</h3>{guardian&&<p><strong>{guardian.name} · {guardian.mechanic.name}</strong><br/>{plainMechanic(guardian.mechanic)} Weak to {guardian.weakness}. Resists {guardian.resistance}.</p>}{riftRoutes(run.seed,run.depth).map(route=><button type="button" key={route} disabled={busy||blocked||review} onClick={()=>act('route',route)}>{routes[route]} · {route==='rest'?'Restore the pack':route==='event'?perks[riftEventPerk(run.seed,run.depth+1)]:money(riftRouteReward(route,run.depth+1))+(route==='fossil'?' Bones, no fight':' Bones on victory')}</button>)}</section>}
   {run.status==='perk'&&<section aria-label="Rift perks"><h3>Choose a temporary perk</h3>{RIFT_PERKS.map(perk=><button type="button" key={perk} disabled={busy||blocked||review} onClick={()=>act('perk',perk)}>{perks[perk]}</button>)}</section>}
   {review?<section aria-label="Confirm banking"><p>End this run and bank {money(run.status==='defeated'?Math.floor(run.heldBones/2):run.heldBones)} Bones?</p>
    <button type="button" disabled={busy||blocked} onClick={()=>act('bank')}>Confirm banking</button>
    <button type="button" disabled={busy} onClick={()=>setReview(false)}>Keep run open</button>
   </section>:<button type="button" disabled={busy||blocked} onClick={()=>setReview(true)}>{run.status==='defeated'?'Keep half of your Bones':'Keep your Bones and leave'}</button>}
  </>}
  <p role="status">{message}</p>
 </div>;
}
