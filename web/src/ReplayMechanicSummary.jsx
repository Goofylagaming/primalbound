import React from 'react';
import {money} from './game.js';

/** Recorded facts only: older replay frames may lack timing or target details. */
export default function ReplayMechanicSummary({frame}){
 if(!frame)return null;
 const ended=frame.enemyHP===0||frame.heroHP===0||(frame.units?.length>0&&frame.units.every(u=>u.hp===0));
 const warning=!ended&&frame.telegraph?(frame.telegraphLabel||(typeof frame.telegraph==='string'?frame.telegraph:'Boss signature')):null;
 const due=Number.isInteger(frame.telegraphLead)&&frame.telegraphLead>0&&Number.isInteger(frame.round)?frame.round+frame.telegraphLead:null;
 const event=frame.mechanicEvent;
 if(!warning&&!event)return null;
 return <section className="tg-log" aria-label="Recorded guardian mechanics" style={{overflowWrap:'anywhere'}}>
  {warning&&<p style={{fontSize:'1rem',lineHeight:1.5}}><strong>Incoming: {warning}</strong>{due!==null?` · expected strike round ${due}`:''}</p>}
  {event&&<><p style={{fontSize:'1rem',lineHeight:1.5}}><strong>Landed: {event.name}</strong> · round {event.round}</p><ul>{(event.hits||[]).map((hit,i)=>{
   const unit=frame.units?.find(u=>u.id===hit.targetId);
   return <li key={i}>{unit?.name||hit.targetId}{hit.position?` · ${hit.position}`:''} · {money(hit.damage)} damage</li>;
  })}</ul></>}
 </section>;
}


