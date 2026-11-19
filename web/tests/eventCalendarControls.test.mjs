import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {advanceCalendar,DISCOVERY_EPOCH as E,DISCOVERY_WINDOW as W,explorationCalendar,SEASON_DURATION,validateCalendar} from '../src/explorationCatalog.js';
import {applyExploration,reviewExploration} from '../src/explorationActions.js';
import {extractOperation,resolveOperationNode,startOperationNode} from '../src/expeditionOperations.js';
import {seasonCalendarView} from '../src/seasonCalendarView.js';
import {seasonChallengeView} from '../src/seasonChallengeView.js';

const NOW=E+120*W+1000;
const managed=(now=NOW,start=NOW,revision=3,paused=false)=>({...explorationCalendar(now,start),version:2,control:{revision,enrollmentOpen:start!==null&&!paused&&now>=start&&now<start+SEASON_DURATION,enrollmentPaused:paused}});
const fresh=()=>{const save=newSave(NOW);save.stage=1001;save.idle.herbs=save.idle.stones=100;return save;};

test('managed calendars require the exact new control fields and preserve exact legacy calendars',()=>{
 assert.equal(validateCalendar(explorationCalendar(NOW)),true);
 assert.equal(validateCalendar(managed()),true);assert.equal(validateCalendar(managed(NOW,null)),true);
 const c=managed();
 for(const value of [null,{},[],{...c.control,revision:-1},{...c.control,revision:'3'},{...c.control,enrollmentOpen:1},{...c.control,enrollmentPaused:'false'},{...c.control,extra:true},{revision:3,enrollmentOpen:true}])assert.equal(validateCalendar({...c,control:value}),false,JSON.stringify(value));
 assert.equal(validateCalendar({...c,extra:true}),false);
 assert.equal(validateCalendar({...c,version:1}),false);
 assert.equal(validateCalendar({...explorationCalendar(NOW),version:2}),false);
 assert.equal(validateCalendar({...managed(NOW,null),control:{revision:3,enrollmentOpen:true,enrollmentPaused:false}}),false);
 assert.equal(validateCalendar({...managed(NOW,null),control:{revision:3,enrollmentOpen:false,enrollmentPaused:true}}),false);
 assert.equal(validateCalendar({...c,control:{...c.control,enrollmentPaused:true}}),false);
});
test('display time cannot open enrollment across the start without a fresh server response',()=>{
 const issued=managed(NOW-1000,NOW),displayed=advanceCalendar(issued,2000);
 assert.equal(validateCalendar(displayed),true);assert.equal(displayed.control.enrollmentOpen,false);
 assert.equal(seasonCalendarView(displayed).enrollmentOpen,false);
 assert.match(reviewExploration(fresh(),{kind:'enroll'},displayed).reason,/Refresh/);
 assert.equal(reviewExploration(fresh(),{kind:'enroll'},managed(NOW+1000,NOW)).ok,true);
 assert.equal(issued.now,NOW-1000);
});
test('display time closes an issued open window exactly at the end',()=>{
 const issued=managed(NOW+SEASON_DURATION-1,NOW),displayed=advanceCalendar(issued,1);
 assert.equal(validateCalendar(displayed),true);assert.equal(displayed.control.enrollmentOpen,false);
 assert.equal(seasonCalendarView(displayed).state,'closed');assert.equal(issued.control.enrollmentOpen,true);
});
test('a future paused schedule explains that reaching the start does not resume enrollment',()=>{
 const calendar=managed(NOW,NOW+86400000,4,true),view=seasonCalendarView(calendar);
 assert.equal(view.state,'scheduled');assert.equal(view.enrollmentOpen,false);
 assert.match(view.title,/enrollment paused/);assert.match(view.message,/will remain unavailable until resumed/);
 assert.doesNotMatch(view.message,/Enrollment has not opened yet/);
});
test('new enrollment pauses safely and a previously open review cannot confirm against paused controls',()=>{
 const save=fresh(),before=structuredClone(save),review=reviewExploration(save,{kind:'enroll'},managed());
 assert.equal(review.ok,true);assert.equal(review.review.details.controlRevision,3);
 const result=applyExploration(save,review,managed(NOW,NOW,4,true));
 assert.equal(result.ok,false);assert.match(result.reason,/paused/);assert.deepEqual(save,before);
 assert.equal(reviewExploration(save,{kind:'enroll'},managed(NOW,NOW,4,true)).ok,false);
});
test('pause then resume requires a fresh review even when the original dates are unchanged',()=>{
 const save=fresh(),review=reviewExploration(save,{kind:'enroll'},managed());
 const result=applyExploration(save,review,managed(NOW,NOW,5,false));
 assert.equal(result.ok,false);assert.match(result.reason,/terms changed/);
 const refreshed=reviewExploration(save,{kind:'enroll'},managed(NOW,NOW,5,false));
 assert.equal(applyExploration(save,refreshed,managed(NOW,NOW,5,false)).ok,true);
});
test('paused enrollment keeps enrolled dispatch, extraction and offline earned claims working',()=>{
 let save=fresh();const open=managed();save=applyExploration(save,reviewExploration(save,{kind:'enroll'},open),open).save;
 const paused=managed(NOW,NOW,4,true);
 for(let region=0;region<3;region++){
  const preview=reviewExploration(save,{kind:'dispatch',slot:paused.slot,region,crew:save.active,supply:'none'},paused);
  assert.equal(preview.ok,true,preview.reason);assert.equal(preview.review.details.terms.seasonStart,NOW);
  const dispatched=applyExploration(save,preview,paused);assert.equal(dispatched.ok,true,dispatched.reason);save=dispatched.save;
  const id=save.operations.active.id;
  for(let i=0;i<3;i++){
   const battle=startOperationNode(save,id);assert.equal(battle.ok,true,battle.reason);
   const win=resolveOperationNode(battle.save,id,true,i,battle.save.operations.active.token);assert.equal(win.ok,true,win.reason);save=win.save;
  }
  const extraction=extractOperation(save,id);assert.equal(extraction.ok,true,extraction.reason);save=extraction.save;
 }
 assert.equal(save.operations.exploration.season.points,3);
 const before=save.bones,milestone=reviewExploration(save,{kind:'season',index:0});
 const claimed=applyExploration(save,milestone);assert.equal(claimed.ok,true,claimed.reason);assert.ok(claimed.save.bones>before);save=claimed.save;
 const daily=seasonChallengeView(save,null).history.find(row=>row.cadence==='daily'&&row.ready);
 assert.ok(daily,'retained daily reward exists without a calendar');
 const challenge=reviewExploration(save,{kind:'challenge',cadence:'daily',period:daily.period}),earned=applyExploration(save,challenge);
 assert.equal(earned.ok,true,earned.reason);assert.equal(earned.save.stage,1001);
 assert.equal(applyExploration(earned.save,challenge).ok,false);
});
