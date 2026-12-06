import test from 'node:test';
import assert from 'node:assert/strict';
import {configuredSeason,seasonLifecycle} from '../season-lifecycle.mjs';
import {calendarResponse} from '../exploration-calendar.mjs';
import {validateCalendar,SEASON_DURATION} from '../../web/src/explorationCatalog.js';
const start='2026-11-10T00:00:00.000Z',end='2026-12-08T00:00:00.000Z';
const definition={version:1,id:'season-zero',startsAt:start,endsAt:end};
const config=JSON.stringify(definition),season=configuredSeason({config});
test('no implicit launch and legacy schedule remains supported',()=>{
 assert.equal(configuredSeason(),null);
 assert.deepEqual(configuredSeason({legacyStart:start}),season);
 assert.deepEqual(configuredSeason({legacyStart:start,config}),season);
 assert.equal(season.endsAt-season.startsAt,SEASON_DURATION);
 assert.ok(Object.isFrozen(season));
});
test('legacy calendar response remains exactly compatible',()=>{
 const calendar=calendarResponse(season.startsAt,'',config);
 assert.ok(validateCalendar(calendar));
 assert.deepEqual(calendar,calendarResponse(season.startsAt,start,''));
});
for(const [label,patch] of Object.entries({version:{version:2},identity:{id:'season-one'},shorter:{endsAt:'2026-12-07T00:00:00.000Z'},longer:{endsAt:'2026-12-09T00:00:00.000Z'},missingStart:{startsAt:undefined},missingEnd:{endsAt:undefined},nullStart:{startsAt:null},offset:{startsAt:'2026-11-10T10:00:00+10:00'},extra:{wipe:true},badDate:{startsAt:'2026-02-30T00:00:00.000Z'}}))test('rejects unsafe configuration: '+label,()=>assert.throws(()=>configuredSeason({config:JSON.stringify({...definition,...patch})})));
for(const config of ['null','[]','{','"season-zero"',' '.repeat(1025)])test('rejects malformed config '+config.slice(0,20),()=>assert.throws(()=>configuredSeason({config})));
test('rejects conflicting configuration instead of silently moving player season',()=>assert.throws(()=>configuredSeason({legacyStart:'2026-11-11T00:00:00.000Z',config})));
test('exact boundaries are scheduled, active, then closed',()=>{
 assert.equal(seasonLifecycle(season.startsAt,null).state,'unscheduled');
 for(const [now,state] of [[season.startsAt-1,'scheduled'],[season.startsAt,'active'],[season.endsAt-1,'active'],[season.endsAt,'closed'],[season.endsAt+1,'closed']]){
  const result=seasonLifecycle(now,season);
  assert.equal(result.state,state);assert.equal(result.enrollmentOpen,state==='active');
  assert.deepEqual(result.season,season);
  assert.deepEqual(result.closeOut,{strategy:'retain-earned-progress',allowStartedExpeditionsToFinish:true,earnedRewardsRemainClaimable:true,resetCoreProgress:false});
 }
});
test('close-out is deterministic and never mutates configuration',()=>{
 const before=JSON.stringify(season),first=seasonLifecycle(season.endsAt,season);
 first.season.startsAt=0;
 assert.equal(JSON.stringify(season),before);
 assert.equal(seasonLifecycle(season.endsAt,season).season.startsAt,season.startsAt);
 assert.deepEqual(seasonLifecycle(season.endsAt,season),seasonLifecycle(season.endsAt,season));
});
for(const now of [-1,NaN,Infinity,1.5])test('invalid lifecycle clock fails closed '+now,()=>assert.throws(()=>seasonLifecycle(now,season)));

import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {serverTestEnv} from './helpers/server-test-env.mjs';
test('mounted HTTP lifecycle and legacy calendar agree without accounts',async()=>{
 const socket=net.createServer();socket.listen(0,'127.0.0.1');await once(socket,'listening');const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 const child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../',import.meta.url),env:serverTestEnv({PORT:String(port),GAME_BASE_PATH:'/web',DATABASE_URL:'',PRIMALBOUND_DB_ENGINE:'',STAGING_TEST_ONLY:'false',PRIMALBOUND_SEASON_ZERO_START:'',PRIMALBOUND_SEASON_CONFIG:config}),stdio:['ignore','pipe','pipe']});
 let log='';child.stdout.on('data',b=>log+=b);child.stderr.on('data',b=>log+=b);
 try{
  let response;for(let i=0;i<100;i++){try{response=await fetch(`http://127.0.0.1:${port}/web/api/exploration/season`);break;}catch{await delay(40);}}
  assert.ok(response,log);assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'no-store');
  const result=await response.json();assert.ok(Math.abs(result.now-Date.now())<5000);assert.deepEqual(result.season,season);
  assert.equal(result.state,seasonLifecycle(result.now,season).state);
  const calendar=await(await fetch(`http://127.0.0.1:${port}/web/api/exploration/calendar`)).json();assert.ok(validateCalendar(calendar));assert.equal(calendar.season.startsAt,result.season.startsAt);assert.equal(calendar.season.endsAt,result.season.endsAt);
 }finally{if(child.exitCode===null&&child.signalCode===null){const exited=once(child,'exit');child.kill('SIGTERM');await exited;}}
});
test('invalid versioned configuration prevents startup before storage/listen',async()=>{
 const child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../',import.meta.url),env:serverTestEnv({DATABASE_URL:'',PRIMALBOUND_DB_ENGINE:'',PRIMALBOUND_SEASON_CONFIG:'{"version":2}',PRIMALBOUND_SEASON_ZERO_START:''}),stdio:['ignore','pipe','pipe']});
 let log='';child.stderr.on('data',b=>log+=b);const [code]=await once(child,'exit');assert.notEqual(code,0);assert.match(log,/Unsupported season configuration/);
});

test('versioned configuration preserves the latest allowed legacy start',()=>{
 const startsAt='2100-01-01T00:00:00.000Z',endsAt=new Date(Date.parse(startsAt)+SEASON_DURATION).toISOString();
 assert.deepEqual(configuredSeason({config:JSON.stringify({...definition,startsAt,endsAt})}),configuredSeason({legacyStart:startsAt}));
});
