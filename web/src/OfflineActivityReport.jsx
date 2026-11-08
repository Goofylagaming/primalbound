import React from 'react';
import {previousVisitEndedAt,visitStartedAt} from './browserVisit.js';
import {gatheringPreview} from './campSkills.js';
import {missionSummary} from './missionState.js';
import {normalizeWorkshop,RECIPES} from './workshopState.js';

export default function OfflineActivityReport({save,now,gathering}){
 const workshop=normalizeWorkshop(save.workshop);
 const readyOrders=workshop.queue.filter(job=>job.readyAt<=now);
 const readyItems=readyOrders.reduce((total,job)=>total+job.quantity,0);
 const eggs=(save.hatchery?.eggs??[]).filter(egg=>egg.readyAt<=now);
 const missions=missionSummary(save,now).ready;
 const completedAway=job=>job.readyAt>previousVisitEndedAt&&job.readyAt<=visitStartedAt;
 const {bones,herbs,stones}=gathering.reward;
 const arrival=previousVisitEndedAt!==null&&save.idle.last<=previousVisitEndedAt
  ? gatheringPreview(save,visitStartedAt) : null;
 const departure=arrival?gatheringPreview(save,previousVisitEndedAt):null;
 const awayCycles=arrival?arrival.cycles-departure.cycles:0;
 const awayResources=awayCycles>0
  ? [['bones','Bones'],['herbs','Herbs'],['stones','Stone']]
   .map(([key,label])=>[arrival.reward[key]-departure.reward[key],label])
   .filter(([amount])=>amount>0)
   .map(([amount,label])=>amount.toLocaleString('en-AU')+' '+label).join(', ')
  : '';


 return <section className="op-panel" aria-label="Offline activity report">
  <h2>Offline activity</h2>
  <p>Review what is ready now. Collect each reward from its activity.</p>
  {previousVisitEndedAt!==null&&<p>Still unclaimed from between visits on this browser: {readyOrders.filter(completedAway).length} Workshop orders, {eggs.filter(completedAway).length} eggs and {missions.filter(completedAway).length} missions.{awayCycles>0&&<> Gathering completed {awayCycles} additional cycles{awayResources ? " ("+awayResources+")" : ""}.</>}</p>}
  <ul>
   <li><strong>Gathering:</strong> {bones} Bones, {herbs} Herbs, {stones} Stone ready to collect. {gathering.cycles} completed cycles, {gathering.xp} skill XP{gathering.capReached ? " (eight-hour gathering cap reached)" : ""}.</li>
   <li><strong>Workshop:</strong> {readyOrders.length} orders ready to collect ({readyItems} items){readyOrders.length>0&&<ul>{readyOrders.map(order=><li key={order.id}>{order.quantity} × {RECIPES.find(recipe=>recipe.id===order.recipeId).name}</li>)}</ul>}</li>
   <li><strong>Hatchery:</strong> {eggs.length} eggs ready to hatch</li>
   <li><strong>Sanctuary:</strong> {missions.length} missions ready to collect</li>
  </ul>
 </section>;
}
