import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {newSave,species} from '../src/game.js';
import * as legacy from '../src/sanctuaryMissions.js';
import * as state from '../src/missionState.js';
import * as actions from '../src/sanctuaryMissionActions.js';
import {requestMissionAction} from '../src/missionController.js';
import {missionParityMatrix} from './helpers/missionLoadingParity.mjs';
const now=1793070000000;
function prepared(){const s=newSave(now);s.active=['tri','raptor'];s.formation=['tri','raptor'];const q=actions.quoteMission(s,'fernwood-foraging',['rex'],species,now);return {s,action:{type:'dispatch',missionId:'fernwood-foraging',members:['rex'],species,expected:q.token}};}
test('mission compatibility exports retain canonical state/actions and all old-output matrix digests',()=>{
 for(const key of Object.keys(state))assert.equal(legacy[key],state[key]);for(const key of Object.keys(actions))assert.equal(legacy[key],actions[key]);
 const expected=JSON.parse(readFileSync(new URL('./fixtures/w41-2-mission-parity.json',import.meta.url),'utf8'));assert.equal(expected.parent,'1c0b421effaf3a591e807e075e2f877d73a20118');const {parent,...data}=expected;assert.deepEqual(missionParityMatrix(legacy),data);
});
test('optional loading failure never writes, removes crew or reports a successful mission action',async()=>{
 const {s,action}=prepared(),messages=[];let writes=0;const before=JSON.stringify(s);assert.equal(await requestMissionAction({action,readSave:()=>s,setSave:()=>writes++,showMessage:m=>messages.push(m),loadApi:async()=>{throw Error('offline');}}),false);assert.equal(writes,0);assert.equal(JSON.stringify(s),before);assert.match(messages[0],/Unable to load/);
});
test('a change while mission code loads is rejected against current crew and combat preparation',async()=>{
 for(const conflict of ['active','growth','battle','preparing']){const {s,action}=prepared();let current=s,context={},writes=0;const messages=[];
  const ok=await requestMissionAction({action,readSave:()=>current,readContext:()=>context,setSave:()=>writes++,showMessage:m=>messages.push(m),loadApi:async()=>{if(conflict==='active')current={...s,active:['rex']};else if(conflict==='growth')current={...s,dinos:s.dinos.map(d=>d.id==='rex'?{...d,level:100}:d)};else context=conflict==='battle'?{battleActive:true}:{battlePreparing:true};return actions;}});assert.equal(ok,false,conflict);assert.equal(writes,0,conflict);assert.ok(messages[0]);
 }
});
test('final state updater revalidates battles, held crew and balances before any writes',()=>{
 for(const conflict of ['battle','crew','resources']){const {s,action}=prepared();let current=s,context={};
  const dispatch=actions.missionAction({action,readSave:()=>current,readContext:()=>context,now,setSave:fn=>{if(conflict==='battle')context={battlePreparing:true};if(conflict==='crew')current={...current,active:['rex']};current=fn(current);}});assert.equal(dispatch.ok,true);
  if(conflict!=='resources'){assert.equal(current.missions.active.length,0);continue;}
  const held=current,j=current.missions.active[0];actions.missionAction({action:{type:'collect',ids:[j.id]},readSave:()=>current,now:j.readyAt,setSave:fn=>{current={...current,bones:NaN};const bad=current;current=fn(current);assert.equal(current,bad);}});assert.deepEqual(current.missions,held.missions);
 }
});
test('dispatch, recall and collection pay once and preserve active pack through repeated updater evaluation',()=>{
 const {s,action}=prepared();let current=s;const apply=(a,time)=>actions.missionAction({action:a,readSave:()=>current,now:time,setSave:fn=>{current=fn(current);current=fn(current);}});
 assert.equal(apply(action,now).ok,true);assert.equal(current.missions.active.length,1);assert.equal(apply(action,now).ok,false);const job=current.missions.active[0];const before=current.bones;
 assert.equal(apply({type:'recall',id:job.id,expected:actions.missionJobToken(job)},now+1).ok,true);assert.equal(current.bones,before);assert.deepEqual(current.active,s.active);
 const q=actions.quoteMission(current,'fernwood-foraging',['rex'],species,now);assert.equal(apply({...action,expected:q.token},now).ok,true);const j=current.missions.active[0];assert.equal(apply({type:'collect',ids:[j.id]},j.readyAt).ok,true);assert.equal(current.bones,before+40);assert.equal(current.missions.completed,1);assert.equal(apply({type:'collect',ids:[j.id]},j.readyAt).ok,false);assert.equal(current.bones,before+40);assert.deepEqual(current.active,s.active);
});
