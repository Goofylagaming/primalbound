import React,{useMemo} from 'react';
import {previousVisitEndedAt,visitStartedAt} from './browserVisit.js';
import {offlineActivityReport} from './offlineProgress.js';

const number=value=>Math.floor(value||0).toLocaleString('en-AU');

export default function OfflineActivityReport({save,now,gathering,onCollect,collectBlocked=false}){
 const minute=Math.floor(now/60000);
 const report=useMemo(()=>offlineActivityReport(save,now,{
  previousVisitEndedAt,visitStartedAt,gathering
 }),[save,minute,gathering.cycles,gathering.xp,gathering.capReached,gathering.reward.bones,gathering.reward.herbs,gathering.reward.stones]);
 const resources=report.gathering.resources.filter(entry=>entry.amount>0);
 return <section className="op-panel oa-report" aria-label="Offline activity report">
  <h2>Welcome back</h2>
  <p>{report.timeAwayLabel}. {report.lostLabel}. {report.capLabel}.</p>
  {report.visitAwayMs!==null&&report.visitAwayMs!==report.awayMs&&<p>{report.gatheringAwayLabel}.</p>}
  <ul>
   <li><strong>Gathering:</strong> {resources.length?resources.map(entry=>entry.text).join('; '):'Nothing is waiting.'} {report.gathering.cycles} completed cycles, {number(report.gathering.xp)} skill XP{report.gathering.xpPerHour>0?' ('+number(report.gathering.xpPerHour)+' XP per hour)':''}{report.gathering.capReached?' Cap reached.':''}</li>
   <li><strong>Sanctuary:</strong> {report.missions.length?report.missions.map(mission=>mission.name).join(', '):'No missions finished'}{report.missions.length?' finished and still waiting':''}</li>
   <li><strong>Workshop:</strong> {report.orders.length?report.orders.map(order=>order.quantity+' × '+order.name).join(', '):'No orders finished'}</li>
   <li><strong>Hatchery:</strong> {report.eggs} {report.eggs===1?'egg':'eggs'} ready</li>
   <li><strong>Offline Journey:</strong> {report.journey.armed&&report.journey.ok?report.journey.wins+' '+(report.journey.wins===1?'win':'wins')+'. '+report.journey.stoppedLabel:report.journey.stoppedLabel}</li>
   <li><strong>Contracts:</strong> {report.dailyNote}</li>
   <li><strong>Stamina:</strong> {report.staminaLabel}</li>
  </ul>
  <p>Gathering and an armed Offline Journey are paid together. Finished missions, workshop orders and eggs stay in their own activities until you collect them there. Nothing on this list is paid until you collect.</p>
  <button type="button" className="op-button op-button-primary oa-collect" disabled={!report.canCollect||collectBlocked} onClick={()=>onCollect("collect")}>Collect gains</button>
 </section>;
}
