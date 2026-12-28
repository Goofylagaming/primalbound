import './primeAscent.css';
import React,{useEffect,useState} from 'react';
import {PRIME_FRONTIER_HUNTS} from './primeFrontier.js';
import {ascentRecordBoard} from './primeAscentRecords.js';
import {freshAscentSession} from './primeAscentSessionState.js';
import {primeAscentEncounter} from './primeAscentCatalog.js';
import {plainMechanic} from './bossTactics.js';
import {encounters,money} from './game.js';
import ReplayMechanicSummary from './ReplayMechanicSummary.jsx';
import EnemyCombatEffects from './EnemyCombatEffects.jsx';

const rankName=rank=>rank[0].toUpperCase()+rank.slice(1);
export default function PrimeAscentBoard({save,onAction,battleActive=false,onNavigate}){
 const [selected,setSelected]=useState('frontier-crown-of-ash/initiate'),[review,setReview]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const session=save.primeAscent||freshAscentSession(),board=ascentRecordBoard(session.records,save.primeFrontier),entry=board.entries?.find(e=>e.id===selected),active=session.active,battle=active?.battle;
 const encounter=entry&&primeAscentEncounter(entry.family,entry.rank,encounters);
 useEffect(()=>{setReview(null);},[selected,save]);
 async function act(type,extra={}){
  if(busy||battleActive||!onAction)return;setBusy(true);
  try{const result=await onAction({type,family:entry?.family,rank:entry?.rank,...extra});if(!result?.ok){setMessage(result?.reason||'That did not work. Try again.');return;}
   setMessage(result.message||'');if(type==='review'||type==='review-exit')setReview({...result,type});else setReview(null);
  }catch{setMessage('That did not work. Your progress is safe.');}finally{setBusy(false);}
 }
 if(!board.ok)return <section role="alert">{board.reason}</section>;
 const disabled=busy||battleActive||!onAction;
 const crew=save.formation||save.active||[];
 const reserveGear=Object.entries(save.inventory?.equipped||{}).some(([owner,slots])=>!crew.includes(owner)&&save.dinos?.some(d=>d.owned&&d.id===owner)&&Object.values(slots||{}).some(uid=>save.inventory?.items?.some(item=>item.uid===uid)));
 return <section className="rw-forge ascent-board" aria-label="Prime Ascent"><h2>PRIME ASCENT</h2><p>Fifteen extra-hard boss fights for strong packs. They are free to enter. Your first win at each rank earns a trophy, and you can play again to beat your record. You do not win Bones or power here.</p>
 {reserveGear&&!active&&<aside className="panel" aria-label="Equipment preparation"><h3>Some of your gear is not being used</h3><p>Dinosaurs outside your pack are wearing gear. It might help the ones who are fighting, so check it before you pay for more training.</p><p>Auto-equip will not take gear from another dinosaur. Take it off that dinosaur first, then put it on the one you want.</p>{onNavigate&&<button type="button" disabled={busy||battleActive} onClick={()=>{setReview(null);onNavigate("equipment");}}>Open Armoury</button>}</aside>}
 {save.primeFrontier!==31&&<p>Win all five Prime Frontier trophies to unlock the first rank, Initiate.</p>}
 <div className="rw-forge-layout"><section className="panel rw-browser" aria-label="Ascent rank selection">{PRIME_FRONTIER_HUNTS.map(family=><fieldset key={family.id}><legend>{family.name}</legend>{board.entries.filter(e=>e.family===family.id).map(e=><button type="button" key={e.id} aria-pressed={selected===e.id} onClick={()=>setSelected(e.id)}>{rankName(e.rank)} · {e.record?'Trophy earned':e.unlocked?'Available':'Locked'}</button>)}</fieldset>)}</section>
 <section className="panel" aria-label="Selected Ascent rank">{entry&&<><h3>{PRIME_FRONTIER_HUNTS.find(h=>h.id===entry.family)?.name} · {rankName(entry.rank)}</h3><p><strong>Special move: {encounter.primeAscent.mechanic.name}.</strong> {plainMechanic(encounter.primeAscent.mechanic)}</p><p>It uses this every {encounter.primeAscent.mechanic.period} rounds. {encounter.mutation?'It also has a second move, '+encounter.mutation.attackName+'.':'It has no second move at this rank.'}</p>{entry.record&&<p>Wins: {money(entry.record.count)} · Fastest: {entry.record.bestRounds} rounds · Most dinosaurs left standing: {entry.record.bestSurvivors}</p>}<button type="button" disabled={disabled||!entry.unlocked||Boolean(active)} onClick={()=>act('review')}>Enter for free</button></>}</section></div>
 {active&&<EnemyCombatEffects combat={battle} encounter={active.encounter}/>}
 {active&&<section className="panel" aria-label="Current Ascent encounter"><h3>{active.encounter.name}</h3><p>Round {battle.turn} · {battle.ended?(battle.victory?'You won! Claim your trophy or record':'Defeat'):battle.turn>=600?'Time limit reached':'In progress'}</p><p>Boss Health: {money(battle.enemyHP)} / {money(battle.enemyMax)}</p><ul>{battle.units.map(u=><li key={u.id}>{u.name} · {u.position} · {money(u.hp)} / {money(u.max)} Health</li>)}</ul><ReplayMechanicSummary frame={{round:battle.turn,enemyHP:battle.enemyHP,heroHP:battle.heroHP,units:battle.units,telegraph:battle.telegraph,telegraphLabel:battle.telegraphLabel,telegraphLead:battle.telegraphLead,mechanicEvent:battle.last?.mechanicEvent}}/><ol aria-label="Ascent combat events">{battle.feed.map((line,i)=><li key={i}>{line==='VICTORY — rewards collected!'?'YOU WON — claim your trophy or record.':line}</li>)}</ol><button type="button" disabled={disabled||battle.ended||battle.turn>=600} onClick={()=>act('step')}>Fight the next round</button><button type="button" disabled={disabled||!battle.ended||!battle.victory} onClick={()=>act('claim')}>Claim trophy or record</button><button type="button" disabled={disabled} onClick={()=>act('review-exit')}>Leave fight…</button></section>}
 {review&&<section className="panel" aria-label="Review Ascent action"><h3>{review.type==='review'?'Start this fight?':'Leave this fight?'}</h3><p>{review.type==='review'?'This is the pack that will fight. Changing your pack or gear after you start will not change this fight.':review.message}</p>{review.type==='review'&&<ul aria-label="Your pack for this fight">{review.party?.map(u=><li key={u.id}><strong>{u.name}</strong> · {u.role} · {u.position}<br/>{money(u.attack)} Attack · {money(u.max)} Health</li>)}</ul>}<button type="button" disabled={disabled} onClick={()=>act(review.type==='review'?'start':'exit',{token:review.token})}>Confirm</button><button type="button" onClick={()=>setReview(null)}>Cancel</button></section>}
 {battleActive&&<p>Close your current battle first.</p>}<p role="status">{busy?'Getting ready…':message}</p></section>;
}


