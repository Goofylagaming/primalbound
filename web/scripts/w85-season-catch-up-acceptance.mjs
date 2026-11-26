// Exact-source W85 acceptance. Disposable guest saves against the mounted game server.
// The closed calendar is a local fixture. This script does not schedule a production season.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave,restore} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {explorationCalendar,SEASON_DURATION,validateCalendar} from '../src/explorationCatalog.js';
import {reviewExploration,applyExploration} from '../src/explorationActions.js';
import {startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {validateDiscovery} from '../src/discoveryReceipts.js';
import {readSeasonChallenges,seasonCatchUpPlan,seasonChallengePeriod} from '../src/seasonChallengeState.js';
import {reviewSeasonChallenge,applySeasonChallenge} from '../src/seasonChallengeActions.js';
import {configuredSeason} from '../../server/season-lifecycle.mjs';

const SAVE_KEY='primalbound-independent-v2';
const DAY=24*60*60*1000;
const out=new URL('../../evidence/',import.meta.url);
const results=[];
const read=page=>readStoredSave(page,SAVE_KEY);
const challengePanel=page=>page.getByRole('region',{name:'Season challenges',exact:true});
const discoveryPanel=page=>page.getByRole('region',{name:'Discoveries & Relics',exact:true});

function must(result){assert.equal(result.ok,true,result.reason);return result.save;}
function baseSave(now){
 const save=newSave(now);save.stage=1001;save.bones=5000;save.essence=20;save.shards=8;
 save.idle.herbs=save.idle.stones=1000;save.idle.last=Date.now();
 return save;
}
function readyDiscovery(save,calendar,region){
 const choice={kind:'dispatch',slot:calendar.slot,region,crew:save.active,supply:'none'};
 save=must(applyExploration(save,reviewExploration(save,choice,calendar),calendar));
 const id=save.operations.active.id;
 for(let index=0;index<3;index++){
  save=must(startOperationNode(save,id));
  save=must(resolveOperationNode(save,id,true,index,save.operations.active.token));
 }
 assert.equal(validateDiscovery(save).ok,true);
 return save;
}
function enrolledRun(start,count,{held=false,version=SAVE_FORMAT_VERSION}={}){
 const calendar=explorationCalendar(start,start);
 let save=baseSave(start);
 save=must(applyExploration(save,reviewExploration(save,{kind:'enroll'},calendar),calendar));
 for(let region=0;region<count;region++){
  save=readyDiscovery(save,calendar,region);
  save=must(extractOperation(save,save.operations.active.id));
 }
 if(held)save=readyDiscovery(save,calendar,count);
 save.version=version;save.idle.last=Date.now();
 return save;
}

function checkFixtures(){
 const start=Date.parse('2026-06-07T12:01:00.000Z');
 const opened=enrolledRun(start,5);
 const early=seasonCatchUpPlan(opened.operations.seasonChallenges,{mode:'clock',now:start+SEASON_DURATION});
 assert.equal(early.daily.surplus,2);assert.equal(early.daily.offers[0].ready,false);assert.equal(early.daily.offers[0].shortfall,1);
 const held=enrolledRun(start,5,{held:true});
 const fed=must(extractOperation(held,held.operations.active.id));
 const closed=seasonCatchUpPlan(fed.operations.seasonChallenges,{mode:'clock',now:start+SEASON_DURATION});
 assert.equal(closed.daily.surplus,3);assert.equal(closed.daily.offers[0].ready,true);
 assert.equal(closed.daily.offers[1].ready,false);
 const period=closed.daily.offers[0].period;
 const review=reviewSeasonChallenge(fed,{cadence:'daily',period,observedAt:start+SEASON_DURATION});
 const claimed=applySeasonChallenge(fed,review);
 assert.equal(claimed.ok,true,claimed.reason);assert.equal(claimed.save.bones,fed.bones+300);assert.equal(claimed.save.idle.herbs,fed.idle.herbs+3);
 assert.equal(applySeasonChallenge(claimed.save,review).ok,false);
 assert.equal(claimed.save.operations.seasonChallenges.dailyClaims.length,1);
 const legacy=enrolledRun(start,6,{version:36}),before=JSON.stringify(legacy),loaded=restore(structuredClone(legacy),start);
 assert.equal(JSON.stringify(legacy),before);assert.equal(loaded.version,SAVE_FORMAT_VERSION);
 assert.equal(loaded.bones,legacy.bones);assert.equal(loaded.idle.herbs,legacy.idle.herbs);
 assert.deepEqual(loaded.operations.seasonChallenges.dailyClaims,[]);
 const bad=structuredClone(loaded);bad.version=36;bad.operations.seasonChallenges.dailyClaims=[seasonChallengePeriod('daily',start)+DAY];
 assert.throws(()=>readSeasonChallenges(bad.operations.seasonChallenges,bad.operations.exploration,36),/season challenge/);
 assert.equal(configuredSeason({legacyStart:'',config:''}),null);
 console.log('PASS W85 oldest-first surplus, post-close extraction, idempotent claim, format 36 migration and unscheduled config');
}

function fixtureSchedules(now=Date.now()){
 const anchor=Math.floor(now/1000)*1000;
 return {anchor,closedStart:anchor-SEASON_DURATION-2*DAY};
}
function seasonConfiguration(startsAt){
 const config=startsAt===null?'':JSON.stringify({version:1,id:'season-zero',startsAt:new Date(startsAt).toISOString(),endsAt:new Date(startsAt+SEASON_DURATION).toISOString()});
 assert.equal(configuredSeason({legacyStart:'',config})?.startsAt??null,startsAt);
 return config;
}
async function startServer(label,startsAt){
 const config=seasonConfiguration(startsAt);
 const socket=net.createServer();
 socket.listen(0,'127.0.0.1');await once(socket,'listening');
 const port=socket.address().port;await new Promise(resolve=>socket.close(resolve));
 const child=spawn(process.execPath,['index.mjs'],{cwd:new URL('../../server/',import.meta.url),
  env:{...process.env,PORT:String(port),GAME_BASE_PATH:'/web',DATABASE_URL:'',PRIMALBOUND_DB_ENGINE:'',
   STAGING_TEST_ONLY:'false',PRIMALBOUND_COMMUNITY_ENABLED:'false',PRIMALBOUND_SEASON_ZERO_START:'',PRIMALBOUND_SEASON_CONFIG:config},
  stdio:['ignore','pipe','pipe']});
 let log='',spawnError=null;
 child.stdout.on('data',value=>{log+=value;});child.stderr.on('data',value=>{log+=value;});
 child.on('error',error=>{spawnError=error;});
 const origin='http://127.0.0.1:'+port;
 async function close(){
  if(child.exitCode===null&&child.signalCode===null){
   const exited=once(child,'exit').catch(()=>{});child.kill('SIGTERM');
   const timer=setTimeout(()=>child.kill('SIGKILL'),5000);timer.unref();
   await exited;clearTimeout(timer);
  }
  fs.writeFileSync(new URL('w85-'+label+'-server.log',out),log);
 }
 try{
  let ready=false;
  for(let attempt=0;attempt<100;attempt++){
   if(spawnError)throw spawnError;
   if(child.exitCode!==null)break;
   try{if((await fetch(origin+'/web/api/exploration/calendar')).ok){ready=true;break;}}catch{}
   await delay(100);
  }
  assert.ok(ready,'Mounted server did not start: '+log);
  const response=await fetch(origin+'/web/api/exploration/calendar');
  assert.equal(response.headers.get('cache-control'),'no-store');
  const calendar=await response.json();
  assert.equal(validateCalendar(calendar),true);
  assert.equal(calendar.season?.startsAt??null,startsAt);
  const lifecycle=await(await fetch(origin+'/web/api/exploration/season')).json();
  assert.equal(lifecycle.state,startsAt===null?'unscheduled':'closed');
  const capabilities=await(await fetch(origin+'/web/api/capabilities')).json();
  assert.equal(capabilities.accounts,false);
  return {origin,base:origin+'/web/',close};
 }catch(error){await close();throw error;}
}

async function openSeason(page){
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});
 const target=page.getByRole('button',{name:'Expedition Operations',exact:true});
 await menu.or(target).first().waitFor({state:'visible'});
 if(!(await target.isVisible()))await menu.click();
 await target.click();
 const select=page.getByLabel('Operations section',{exact:true});
 await select.waitFor({state:'attached'});
 if(await select.isVisible())await select.selectOption('discoveries');
 else await page.getByRole('navigation',{name:'Operations records',exact:true}).getByRole('button',{name:'Discoveries & Relics',exact:true}).click();
 const panel=discoveryPanel(page);await panel.waitFor();
 await panel.getByText('Server calendar refreshed.',{exact:true}).waitFor();
 await panel.getByRole('button',{name:'Season Zero',exact:true}).click();
 const challenges=challengePanel(page);await challenges.waitFor();
 return challenges;
}
async function layout(page,label,name,viewport,panel){
 const box=await panel.boundingBox();
 assert.ok(box&&box.x>=-1&&box.x+box.width<=viewport.width+1,'Panel exceeds the viewport');
 assert.equal(await panel.evaluate(element=>element.scrollWidth<=element.clientWidth+1),true,'Panel content overflows horizontally');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Document overflows horizontally');
 await panel.scrollIntoViewIfNeeded();
 await panel.screenshot({path:new URL('w85-'+label+'-'+name+'.png',out).pathname});
}
async function runCase(browser,label,viewport,name,server,seed,run){
 const context=await browser.newContext({viewport}),errors=[];
 await context.route('**/*',route=>new URL(route.request().url()).origin===server.origin?route.continue():route.abort());
 await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key:SAVE_KEY,seed});
 const page=await context.newPage();page.setDefaultTimeout(20000);
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(server.base,{waitUntil:'domcontentloaded'});
  await run(page);
  assert.deepEqual(errors,[],'Unhandled browser errors');
  results.push({browser:label,test:name,ok:true});console.log('PASS',label,name);
 }catch(error){
  results.push({browser:label,test:name,ok:false,error:String(error)});
  fs.writeFileSync(new URL('w85-'+label+'-'+name+'-failure.txt',out),String(error.stack||error)+'\n'+await page.locator('body').innerText().catch(()=>''));
  await page.screenshot({path:new URL('w85-'+label+'-'+name+'-failure.png',out).pathname,fullPage:true}).catch(()=>{});
  throw error;
 }finally{await context.close();}
}

async function main(){
 fs.mkdirSync(out,{recursive:true});
 assert.ok(process.env.PLAYWRIGHT_MODULE,'PLAYWRIGHT_MODULE must point to the pinned Playwright package');
 const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
 const local=process.env.LOCAL_CHROMIUM;
 const servers=[];
 try{
  const unscheduled=await startServer('unscheduled',null);servers.push(unscheduled);
  const {closedStart}=fixtureSchedules();
  const closed=await startServer('closed',closedStart);servers.push(closed);
  for(const [viewportName,engine,viewport] of [
   ['desktop',chromium,{width:1440,height:1000}],
   ['mobile',local?chromium:webkit,{width:390,height:844}],
   ['narrow-mobile',local?chromium:webkit,{width:320,height:720}],
  ]){
   const label=local?'local-chromium-'+viewportName:viewportName;
   const browser=await engine.launch(local?{executablePath:local,args:['--no-sandbox']}:{});
   try{
    const legacy=enrolledRun(closedStart,3,{version:36});
    await runCase(browser,label,viewport,'format36-upgrade',unscheduled,legacy,async page=>{
     await page.waitForFunction(({key,version})=>JSON.parse(localStorage.getItem(key)).version===version,{key:SAVE_KEY,version:SAVE_FORMAT_VERSION});
     const saved=await read(page);
     assert.equal(saved.bones,legacy.bones);assert.equal(saved.idle.herbs,legacy.idle.herbs);
     assert.deepEqual(saved.operations.seasonChallenges.dailyClaims,[]);
     assert.deepEqual(Object.keys(saved.operations.seasonChallenges).sort(),['dailyClaims','enrolled','receipts','start','version','weeklyClaims']);
    });
    const held=enrolledRun(closedStart,5,{held:true});
    await runCase(browser,label,viewport,'closed-surplus-catch-up',closed,held,async page=>{
     const season=await openSeason(page);
     await season.getByText('Season Zero is closed. Eligible discoveries already dispatched can still be fully extracted for their original challenge period.',{exact:true}).waitFor();
     await season.getByRole('region',{name:'Season catch-up',exact:true}).waitFor();
     await season.getByText(/Daily rewards remaining: .+ of 29/).waitFor();
     await season.getByText(/Weekly rewards remaining: .+ of 5/).waitFor();
     assert.equal(await season.getByText('only eligible discoveries already dispatched during that period can add progress').count(),0);
     const first=season.locator('.season-catch-up li').first();
     await first.getByText('1 more extra discovery needed',{exact:true}).waitFor();
     await layout(page,label,'shortfall',viewport,season);
     await discoveryPanel(page).getByRole('button',{name:'Open active operation',exact:true}).click();
     await page.getByRole('heading',{name:'Route complete',exact:true}).waitFor();
     await page.getByRole('button',{name:'EXTRACT CARGO',exact:true}).click();
     await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key)).operations.active,SAVE_KEY);
     const after=await openSeason(page);
     const ready=after.locator('.season-catch-up li').first();
     await ready.getByText('Catch-up ready',{exact:true}).waitFor();
     const before=await read(page);
     await ready.getByRole('button',{name:/^Review catch-up daily reward for /}).click();
     const review=page.getByRole('region',{name:'Discovery action review',exact:true});
     await review.waitFor();
     assert.match(await review.innerText(),/300 Bones · 3 Herbs/);
     assert.equal((await read(page)).bones,before.bones);
     const confirm=review.getByRole('button',{name:'Confirm season challenge reward',exact:true});
     await confirm.evaluate(button=>{button.click();button.click();});
     await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).operations.seasonChallenges.dailyClaims.length===1,SAVE_KEY);
     const claimed=await read(page);
     assert.equal(claimed.bones,before.bones+300);assert.equal(claimed.idle.herbs,before.idle.herbs+3);
     assert.equal(claimed.essence,before.essence);assert.equal(claimed.shards,before.shards);
     assert.equal(claimed.operations.exploration.season.points,before.operations.exploration.season.points);
     await ready.getByRole('button',{name:/^Catch-up daily reward claimed for /}).waitFor();
     assert.equal(await ready.getByRole('button',{name:/^Catch-up daily reward claimed for /}).isDisabled(),true);
     await page.reload({waitUntil:'domcontentloaded'});
     const reloaded=await openSeason(page);
     assert.equal((await read(page)).bones,claimed.bones);
     await reloaded.locator('.season-catch-up li').first().getByText('Recovered',{exact:true}).waitFor();
     await layout(page,label,'recovered',viewport,reloaded);
    });
   }finally{await browser.close();}
  }
 }finally{
  for(const server of servers)await server.close();
  fs.writeFileSync(new URL('w85-season-browser-results.json',out),JSON.stringify({
   engine:local?'Local Chromium only: desktop, 390px and 320px; not native WebKit acceptance':'Native Chromium desktop; native WebKit 390px and 320px',
   results,
  },null,2));
 }
}

if(process.argv.includes('--check-fixtures'))checkFixtures();else await main();
