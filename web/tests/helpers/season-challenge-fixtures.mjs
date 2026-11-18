import assert from 'node:assert/strict';
import {newSave} from '../../src/game.js';
import {explorationCalendar} from '../../src/explorationCatalog.js';
import {reviewExploration,applyExploration} from '../../src/explorationActions.js';
import {startOperationNode,resolveOperationNode,extractOperation} from '../../src/expeditionOperations.js';

export const SEASON_START=Date.parse('2026-06-07T12:01:00.000Z');
export const AEST_MONDAY=Date.parse('2026-06-07T14:00:00.000Z');
export function expeditionSave(now=SEASON_START){
 const save=newSave(now);save.stage=1001;save.bones=100000;
 save.idle.herbs=save.idle.stones=1000;
 return save;
}
export function enroll(save=expeditionSave(),now=SEASON_START,start=SEASON_START){
 const calendar=explorationCalendar(now,start);
 const result=applyExploration(save,reviewExploration(save,{kind:'enroll'},calendar),calendar);
 assert.equal(result.ok,true,result.reason);return result.save;
}
export function dispatch(save,now=SEASON_START,region=0,start=SEASON_START){
 const calendar=explorationCalendar(now,start),choice={kind:'dispatch',slot:calendar.slot,region,crew:save.active,supply:'none'};
 const result=applyExploration(save,reviewExploration(save,choice,calendar),calendar);
 assert.equal(result.ok,true,result.reason);return result.save;
}
export function clearNodes(save,count=3){
 const id=save.operations.active.id;
 for(let index=save.operations.active.cleared;index<count;index++){
  const started=startOperationNode(save,id);assert.equal(started.ok,true,started.reason);
  const result=resolveOperationNode(started.save,id,true,index,started.save.operations.active.token);
  assert.equal(result.ok,true,result.reason);save=result.save;
 }
 return save;
}
export function extract(save){
 const result=extractOperation(save,save.operations.active.id);
 assert.equal(result.ok,true,result.reason);return result.save;
}
export function complete(save,now=SEASON_START,region=0,start=SEASON_START){return extract(clearNodes(dispatch(save,now,region,start)));}
export function completed(count=12,now=SEASON_START,start=SEASON_START){
 let save=enroll(expeditionSave(start),start,start);
 for(let region=0;region<count;region++)save=complete(save,now,region,start);
 return save;
}
