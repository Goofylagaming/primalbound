import React,{useMemo} from 'react';
import {BookOpen,CalendarDays,ArrowUpRight} from 'lucide-react';
import {journeyView} from './journey.js';
import {weeklyView} from './weeklyContracts.js';
import {money} from './game.js';
import './journey.css';
import './fieldwork.css';
const remaining=ms=>{const h=Math.ceil(Math.max(0,ms)/3600000);return h>=24?`${Math.floor(h/24)}d ${h%24}h`:`${h}h`;};
function Progress({value,label}){return <div className="jj-meter" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value)}><span style={{width:Math.max(0,Math.min(100,value))+'%'}}/></div>;}
export function JourneySummary({save,onOpen}){
 const v=useMemo(()=>journeyView(save),[save]),focus=v.focus;
 return <section className="jj-summary" aria-label="Journey progress"><div className="jj-summary-title"><BookOpen size={22}/><div><small>YOUR PERMANENT JOURNEY</small><strong>{v.complete} / {v.total} milestones earned</strong></div></div><div className="jj-summary-goal">{focus?<><small>{focus.pinned?'PINNED GOAL':focus.ready?'REWARD READY':'NEXT MILESTONE'}</small><strong>{focus.name}<span>{focus.earned?'Complete':`${money(focus.value)} / ${money(focus.target)}`}</span></strong><Progress value={focus.percent} label={focus.name+' progress'}/></>:<strong>Every chapter written. All milestones earned.</strong>}</div><button type="button" className="jj-button" onClick={onOpen}>{v.ready.length?`${v.ready.length} reward${v.ready.length===1?'':'s'} ready`:'Open Journey Journal'}<ArrowUpRight size={15}/></button></section>;
}
export function WeeklySummary({save,now,onOpen}){
 const view=weeklyView(save,now);
 return <button className="fw-summary" onClick={onOpen}><span className="fw-summary-icon"><CalendarDays size={22}/></span><span><strong>Weekly field contracts</strong><small>{view.completed}/6 claimed · {view.ready?`${view.ready} reward${view.ready===1?'':'s'} ready`:`Resets in ${remaining(view.remainingMs)}`}</small></span><ArrowUpRight size={18}/></button>;
}
