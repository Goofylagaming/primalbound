import './primeAscent.css';
import React,{useEffect,useState} from 'react';
import {PRIME_FRONTIER_HUNTS} from './primeFrontier.js';
import {ascentRecordBoard} from './primeAscentRecords.js';
import {freshAscentSession} from './primeAscentSessionState.js';
import {primeAscentEncounter} from './primeAscentCatalog.js';
import {encounters,money} from './game.js';
import ReplayMechanicSummary from './ReplayMechanicSummary.jsx';

export default function PrimeAscentBoard({save,onAction,battleActive=false}){
 const [selected,setSelected]=useState('frontier-crown-of-ash/initiate'),[review,setReview]=useState(null),[busy,setBusy]=useState(false),[message,setMessage]=useState('');
 const session=save.primeAscent||freshAscentSession(),board=ascentRecordBoard(session.records,save.primeFrontier),entry=board.entries?.find(e=>e.id===selected),active=session.active,battle=active?.battle;
 const encounter=entry&&primeAscentEncounter(entry.family,entry.rank,encounters);
 useEffect(()=>{setReview(null);},[selected,save]);
 async function act(type,extra={}){
  if(busy||battleActive||!onAction)return;setBusy(true);
  try{const result=await onAction({type,family:entry?.family,rank:entry?.rank,...extra});if(!result?.ok){setMessage(result?.reason||'This action could not be completed.');return;}
   setMessage(result.message||'');if(type==='review'||type==='review-exit')setReview({...result,type});else setReview(null);
  }catch{setMessage('Ascent could not complete this action. Your saved progress was kept.');}finally{setBusy(false);}
 }
 if(!board.ok)return <section role="alert">{board.reason}</section>;
 const disabled=busy||battleActive||!onAction;
 return <section className="rw-forge ascent-board" aria-label="Prime Ascent"><h2>PRIME ASCENT</h2><p>Fifteen optional challenges. Entry is free. First victories earn rank trophies; replays improve your records. No currency or stat rewards.</p>
 {save.primeFrontier!==31&&<p>Earn all five original Frontier trophies to unlock Initiate ranks.</p>}
 <div className="rw-forge-layout"><section className="panel rw-browser" aria-label="Ascent rank selection">{PRIME_FRONTIER_HUNTS.map(family=><fieldset key={family.id}><legend>{family.name}</legend>{board.entries.filter(e=>e.family===family.id).map(e=><button type="button" key={e.id} aria-pressed={selected===e.id} onClick={()=>setSelected(e.id)}>{e.rank} · {e.record?'Trophy earned':e.unlocked?'Available':'Locked'}</button>)}</fieldset>)}</section>
 <section className="panel" aria-label="Selected Ascent rank">{entry&&<><h3>{PRIME_FRONTIER_HUNTS.find(h=>h.id===entry.family)?.name} · {entry.rank}</h3><p>{encounter.primeAscent.mechanic.description}</p><p>Signature every {encounter.primeAscent.mechanic.period} rounds. {encounter.mutation?'Also uses '+encounter.mutation.attackName+'.':'Signature only; no additional mutation attack.'}</p>{entry.record&&<p>{money(entry.record.count)} clears · best {entry.record.bestRounds} rounds · most survivors {entry.record.bestSurvivors}</p>}<button type="button" disabled={disabled||!entry.unlocked||Boolean(active)} onClick={()=>act('review')}>Review free entry</button></>}</section></div>
 {active&&<section className="panel" aria-label="Current Ascent encounter"><h3>{active.encounter.name}</h3><p>Round {battle.turn} · {battle.ended?(battle.victory?'Victory — claim your record':'Defeat'):battle.turn>=600?'Time limit reached':'In progress'}</p><p>Guardian Health: {money(battle.enemyHP)} / {money(battle.enemyMax)}</p><ul>{battle.units.map(u=><li key={u.id}>{u.name} · {u.position} · {money(u.hp)} / {money(u.max)} Health</li>)}</ul><ReplayMechanicSummary frame={{round:battle.turn,enemyHP:battle.enemyHP,heroHP:battle.heroHP,units:battle.units,telegraph:battle.telegraph,telegraphLabel:battle.telegraphLabel,telegraphLead:battle.telegraphLead,mechanicEvent:battle.last?.mechanicEvent}}/><ol aria-label="Ascent combat events">{battle.feed.map((line,i)=><li key={i}>{line==='VICTORY — rewards collected!'?'VICTORY — claim your trophy or record.':line}</li>)}</ol><button type="button" disabled={disabled||battle.ended||battle.turn>=600} onClick={()=>act('step')}>Advance one round</button><button type="button" disabled={disabled||!battle.ended||!battle.victory} onClick={()=>act('claim')}>Claim trophy / record</button><button type="button" disabled={disabled} onClick={()=>act('review-exit')}>Leave encounter…</button></section>}
 {review&&<section className="panel" aria-label="Review Ascent action"><h3>{review.type==='review'?'Confirm free entry':'Confirm leaving'}</h3><p>{review.type==='review'?'Your current formation, equipment effects and encounter are frozen when you start.':review.message}</p>{review.type==='review'&&<ul aria-label="Reviewed Ascent formation">{review.party?.map(u=><li key={u.id}><strong>{u.name}</strong> · {u.role} · {u.position}<br/>{money(u.attack)} Attack · {money(u.max)} Health</li>)}</ul>}<button type="button" disabled={disabled} onClick={()=>act(review.type==='review'?'start':'exit',{token:review.token})}>Confirm</button><button type="button" onClick={()=>setReview(null)}>Cancel</button></section>}
 {battleActive&&<p>Close the current battle before managing Ascent.</p>}<p role="status">{busy?'Preparing Ascent…':message}</p></section>;
}


