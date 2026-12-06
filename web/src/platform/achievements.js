/** Unlock rules copied from Journey, the collection metrics and companion chronicle accolades.
 * Evaluation is read-only: it does not claim Journey rewards or write the save. */
import {JOURNEY_GOALS} from '../journey.js';
import {journeyStats} from '../journeyState.js';
import {ACCOLADES,earnedAccolades} from '../companionChronicle.js';

const COLLECTION_METRICS=new Set(['species','hybrids']);
const apiId=(source,id)=>`pb_${source}_${String(id).replace(/-/g,'_')}`;
const journeySource=goal=>COLLECTION_METRICS.has(goal.metric)?'collection':'milestone';

export const ACHIEVEMENTS=Object.freeze([
 ...JOURNEY_GOALS.map(goal=>{
  const source=journeySource(goal);
  return Object.freeze({
   id:apiId(source,goal.id),source,sourceId:goal.id,name:goal.name,summary:goal.description,
   metric:goal.metric,target:goal.target,
   rule:`${goal.description} Also unlocked when Journey earned or claimed contains ${goal.id}. Evaluating this does not claim or pay the Journey reward.`
  });
 }),
 ...ACCOLADES.map(accolade=>Object.freeze({
  id:apiId('chronicle',accolade.id),source:'chronicle',sourceId:accolade.id,name:accolade.name,
  summary:`Companion chronicle accolade: ${accolade.name}.`,metric:accolade.kind,target:accolade.at,
  rule:`A companion chronicle record has ${accolade.kind} at least ${accolade.at}. The chronicle is not changed.`
 }))
]);

if(new Set(ACHIEVEMENTS.map(entry=>entry.id)).size!==ACHIEVEMENTS.length)throw new Error('Duplicate achievement id.');

function readStats(save){
 try{return journeyStats(save);}catch{return null;}
}
function ledgerIds(save){
 const ids=new Set(),journey=save.journey;
 if(!journey||typeof journey!=='object'||Array.isArray(journey))return ids;
 for(const key of ['earned','claimed']){
  const list=journey[key];
  if(!Array.isArray(list))continue;
  for(const id of list)if(typeof id==='string')ids.add(id);
 }
 return ids;
}
function chronicleIds(save){
 const records=save.companionChronicle?.records,ids=new Set();
 if(!records||typeof records!=='object'||Array.isArray(records))return ids;
 for(const record of Object.values(records))for(const accolade of earnedAccolades(record))ids.add(accolade.id);
 return ids;
}

/** Stable catalogue order. The same save always returns the same ids, and the save is not modified. */
export function evaluateAchievements(save){
 if(!save||typeof save!=='object'||Array.isArray(save))return Object.freeze([]);
 const stats=readStats(save),earned=ledgerIds(save),chronicle=chronicleIds(save),unlocked=[];
 for(const entry of ACHIEVEMENTS){
  if(entry.source==='chronicle'){if(chronicle.has(entry.sourceId))unlocked.push(entry.id);continue;}
  const value=stats?.[entry.metric];
  if(earned.has(entry.sourceId)||Number.isFinite(value)&&value>=entry.target)unlocked.push(entry.id);
 }
 return Object.freeze(unlocked);
}
