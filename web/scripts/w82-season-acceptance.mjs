// Exact-source UI acceptance against the real mounted server and built application.
// Disposable guest saves only. Calendar responses are not replaced with success mocks.
// Fixture battles use the existing successful-node resolver; this is not a combat test.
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
import {configuredSeason} from '../../server/season-lifecycle.mjs';

const SAVE_KEY='primalbound-independent-v2';
const DAY=24*60*60*1000;
const out=new URL('../../evidence/',import.meta.url);
const results=[];
const read=page=>readStoredSave(page,SAVE_KEY);
const core=save=>Object.fromEntries(['stage','dinos','inventory','active','formation'].map(key=>[key,save[key]]));
const protectedSave=save=>({...core(save),bones:save.bones,essence:save.essence,shards:save.shards,
 herbs:save.idle.herbs,stones:save.idle.stones,operations:save.operations});
const challengePanel=page=>page.getByRole('region',{name:'Season challenges',exact:true});
const discoveryPanel=page=>page.getByRole('region',{name:'Discoveries & Relics',exact:true});

function baseSave(){
 const save=newSave(Date.now());
 save.stage=1001;
 save.idle.herbs=save.idle.stones=1000;
 return save;
}
function must(result){assert.equal(result.ok,true,result.reason);return result.save;}
function enroll(save,calendar){return must(applyExploration(save,reviewExploration(save,{kind:'enroll'},calendar),calendar));}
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
function progressFixture(calendar,completed,{held=false,legacy=false}={}){
 let save=enroll(baseSave(),calendar);
 for(let region=0;region<completed;region++){
  save=readyDiscovery(save,calendar,region);
  save=must(extractOperation(save,save.operations.active.id));
 }
 if(held)save=readyDiscovery(save,calendar,completed);
 if(legacy){delete save.operations.seasonChallenges;save.version=33;}
 // Calendar history may be old; passive collection is unrelated to these cases.
 save.idle.last=Date.now();
 return save;
}

function fixtureSchedules(now=Date.now()){
 // Production configuration requires canonical UTC timestamps ending in .000Z.
 const anchor=Math.floor(now/1000)*1000;
 return {anchor,activeStart:anchor-DAY,closedStart:anchor-SEASON_DURATION-2*DAY};
}
function seasonConfiguration(startsAt){
 const config=startsAt===null?'':JSON.stringify({version:1,id:'season-zero',
  startsAt:new Date(startsAt).toISOString(),endsAt:new Date(startsAt+SEASON_DURATION).toISOString()});
 assert.deepEqual(configuredSeason({legacyStart:'',config}),startsAt===null?null:
  {version:1,id:'season-zero',startsAt,endsAt:startsAt+SEASON_DURATION});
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
 child.stdout.on('data',value=>log+=value);child.stderr.on('data',value=>log+=value);
 child.on('error',error=>{spawnError=error;});
 const origin='http://127.0.0.1:'+port;
 async function close(){
  if(child.exitCode===null&&child.signalCode===null){
   const exited=once(child,'exit').catch(()=>{});child.kill('SIGTERM');
   const timer=setTimeout(()=>child.kill('SIGKILL'),5000);timer.unref();
   await exited;clearTimeout(timer);
  }
  fs.writeFileSync(new URL('w82-'+label+'-server.log',out),log);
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
  const calendar=await response.json();assert.equal(validateCalendar(calendar),true);
  assert.equal(calendar.season?.startsAt??null,startsAt);
  const lifecycle=await(await fetch(origin+'/web/api/exploration/season')).json();
  assert.equal(lifecycle.state,startsAt===null?'unscheduled':Date.now()>=startsAt+SEASON_DURATION?'closed':'active');
  const capabilities=await(await fetch(origin+'/web/api/capabilities')).json();
  assert.equal(capabilities.accounts,false,'Guest acceptance must not connect to an account database');
  return {origin,base:origin+'/web/',calendar:async()=>{
   const value=await(await fetch(origin+'/web/api/exploration/calendar')).json();
   assert.equal(validateCalendar(value),true);return value;
  },close};
 }catch(error){await close();throw error;}
}

async function navigate(page,{available=true}={}){
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});
 await menu.waitFor({state:'visible'});
 if(await menu.isVisible())await menu.click();
 await page.getByRole('button',{name:'Expedition Operations',exact:true}).click();
 const select=page.getByLabel('Operations section',{exact:true});
 await select.waitFor({state:'attached'});
 if(await select.isVisible())await select.selectOption('discoveries');
 else await page.getByRole('navigation',{name:'Operations records',exact:true})
  .getByRole('button',{name:'Discoveries & Relics',exact:true}).click();
 const panel=discoveryPanel(page);await panel.waitFor();
 if(available)await panel.getByText('Server calendar refreshed.',{exact:true}).waitFor();
 await panel.getByRole('button',{name:'Season Zero',exact:true}).click();
 await challengePanel(page).waitFor();
 if(!available)await challengePanel(page).getByText(/The server calendar is unavailable/).waitFor();
 return challengePanel(page);
}

async function extractHeld(page){
 await discoveryPanel(page).getByRole('button',{name:'Open active operation',exact:true}).click();
 await page.getByRole('heading',{name:'Route complete',exact:true}).waitFor();
 await page.getByRole('button',{name:'EXTRACT CARGO',exact:true}).click();
 await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key)).operations.active,SAVE_KEY);
 return navigate(page);
}

async function layoutAndScreenshot(page,label,name,viewport){
 for(const panel of [discoveryPanel(page),challengePanel(page)]){
  const box=await panel.boundingBox();
  assert.ok(box&&box.x>=-1&&box.x+box.width<=viewport.width+1,'Season panel exceeds viewport');
  assert.equal(await panel.evaluate(element=>element.scrollWidth<=element.clientWidth+1),true,'Season content has horizontal overflow');
 }
 await challengePanel(page).scrollIntoViewIfNeeded();
 await challengePanel(page).screenshot({path:new URL('w82-'+label+'-'+name+'.png',out).pathname});
}

async function claim(page,cadence,{duplicate=false}={}){
 const before=await read(page);
 const button=challengePanel(page).getByRole('button',{name:new RegExp('^Review '+cadence+' reward for ')});
 await button.click();
 const review=page.getByRole('region',{name:'Discovery action review',exact:true});
 await review.waitFor();
 assert.deepEqual(protectedSave(await read(page)),protectedSave(before),'Review must not mutate saved progress');
 assert.match(await review.innerText(),cadence==='daily'?/300 Bones · 3 Herbs/:/1,200 Bones · 3 Prime Essence · 2 Shards/);
 const confirm=review.getByRole('button',{name:'Confirm season challenge reward',exact:true});
 if(duplicate)await confirm.evaluate(element=>{element.click();element.click();});else await confirm.click();
 await page.waitForFunction(({key,cadence})=>JSON.parse(localStorage.getItem(key)).operations.seasonChallenges[cadence+'Claims'].length===1,
  {key:SAVE_KEY,cadence});
 await review.waitFor({state:'detached'});
 const after=await read(page);
 assert.deepEqual(core(after),core(before));
 assert.deepEqual(after.operations.exploration,before.operations.exploration,'Challenge claims must not rewrite Season Zero milestones');
 assert.equal(after.bones,before.bones+(cadence==='daily'?300:1200));
 assert.equal(after.idle.herbs,before.idle.herbs+(cadence==='daily'?3:0));
 assert.equal(after.essence,before.essence+(cadence==='weekly'?3:0));
 assert.equal(after.shards,before.shards+(cadence==='weekly'?2:0));
 assert.equal(after.idle.stones,before.idle.stones);
 // Closed/offline claims move into collapsed history. Verify the retained control
 // without opening that history or requiring the claimed row to remain visible.
 const claimedButton=challengePanel(page).getByRole('button',{
  name:new RegExp('^Review '+cadence+' reward for '),includeHidden:true,
 });
 assert.equal(await claimedButton.isDisabled(),true);
 return after;
}

async function runCase(browser,label,viewport,name,server,seed,run){
 const context=await browser.newContext({viewport}),errors=[];
 // Fail any incidental remote request rather than touching another player's service.
 await context.route('**/*',route=>new URL(route.request().url()).origin===server.origin?route.continue():route.abort());
 await context.addInitScript(({key,seed})=>{
  if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));
 },{key:SAVE_KEY,seed});
 const page=await context.newPage();page.setDefaultTimeout(15000);
 page.on('pageerror',error=>errors.push(error.message));
 try{
  await page.goto(server.base,{waitUntil:'domcontentloaded'});
  const panel=await navigate(page);
  await run({page,panel,context});
  assert.deepEqual(errors,[],'Unhandled browser errors');
  results.push({browser:label,test:name,ok:true});console.log('PASS',label,name);
 }catch(error){
  results.push({browser:label,test:name,ok:false,error:String(error)});
  fs.writeFileSync(new URL('w82-'+label+'-'+name+'-failure.txt',out),String(error.stack)+'\n'+await page.locator('body').innerText().catch(()=>''));
  await page.screenshot({path:new URL('w82-'+label+'-'+name+'-failure.png',out).pathname,fullPage:true}).catch(()=>{});
  throw error;
 }finally{await context.close();}
}

function checkFixtures(){
 const schedules=fixtureSchedules(Math.floor(Date.now()/1000)*1000+123);
 assert.equal(schedules.anchor%1000,0);
 for(const startsAt of [null,schedules.activeStart,schedules.closedStart])seasonConfiguration(startsAt);
 assert.throws(()=>seasonConfiguration(schedules.activeStart+123),/canonical UTC ISO timestamp/);
 console.log('PASS W82 exact server schedule fixtures through production configuration parser');
 const now=schedules.anchor,calendar=explorationCalendar(now,schedules.activeStart);
 const held=progressFixture(calendar,11,{held:true});
 assert.equal(held.operations.exploration.total,11);
 assert.equal(validateDiscovery(restore(held,now)).ok,true);
 const completed=must(extractOperation(held,held.operations.active.id));
 assert.equal(completed.operations.exploration.total,12);
 assert.ok(completed.operations.seasonChallenges?.receipts.length);
 const legacy=progressFixture(calendar,3,{held:true,legacy:true}),migrated=restore(legacy,now);
 assert.equal(migrated.version,SAVE_FORMAT_VERSION);assert.equal(migrated.operations.seasonChallenges,undefined);
 assert.equal(validateDiscovery(migrated).ok,true);
 const extracted=must(extractOperation(migrated,migrated.operations.active.id));
 assert.equal(extracted.operations.exploration.total,4);
 assert.equal(extracted.operations.seasonChallenges.receipts.length,1);
 console.log('PASS W82 production-action fixtures and format-33 held-operation migration');
}

async function main(){
 fs.mkdirSync(out,{recursive:true});
 assert.ok(process.env.PLAYWRIGHT_MODULE,'PLAYWRIGHT_MODULE must point to the pinned Playwright package');
 const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
 // Optional local diagnostic only. CI leaves this unset and uses pinned native
 // Chromium/WebKit; local runs are labelled explicitly in every result/filename.
 const local=process.env.LOCAL_CHROMIUM;
 const schedules=[];
 try{
  const {activeStart,closedStart}=fixtureSchedules();
  const unscheduled=await startServer('unscheduled',null);schedules.push(unscheduled);
  const active=await startServer('active',activeStart);schedules.push(active);
  const closed=await startServer('closed',closedStart);schedules.push(closed);
  for(const [viewportName,engine,viewport] of [
   ['desktop',chromium,{width:1440,height:1000}],
   ['mobile',local?chromium:webkit,{width:390,height:844}],
   ['narrow-mobile',local?chromium:webkit,{width:320,height:720}],
  ]){
   const label=local?'local-chromium-'+viewportName:viewportName;
   const browser=await engine.launch(local?{executablePath:local,args:['--no-sandbox']}:{});
   try{
    const older=baseSave();older.version=33;
    await runCase(browser,label,viewport,'unscheduled-format33',unscheduled,older,async({page,panel})=>{
     await panel.getByText('Season Zero has not been scheduled on this server.',{exact:true}).waitFor();
     assert.equal(await discoveryPanel(page).getByRole('button',{name:'Review Season Zero enrollment',exact:true}).isDisabled(),true);
     assert.equal(await panel.getByRole('progressbar').count(),0);
     const saved=await read(page);assert.equal(saved.version,SAVE_FORMAT_VERSION);assert.equal(saved.stage,older.stage);assert.equal(saved.bones,older.bones);
     assert.equal(saved.operations.seasonChallenges,undefined);
     await layoutAndScreenshot(page,label,'unscheduled',viewport);
    });
    await runCase(browser,label,viewport,'reviewed-enrollment-and-reload',active,baseSave(),async({page,panel})=>{
     await panel.getByText('Join Season Zero above to start earning challenge progress.',{exact:true}).waitFor();
     const before=await read(page);
     await discoveryPanel(page).getByRole('button',{name:'Review Season Zero enrollment',exact:true}).click();
     assert.deepEqual(protectedSave(await read(page)),protectedSave(before));
     await page.getByRole('button',{name:'Confirm discovery action',exact:true}).click();
     await page.waitForFunction(key=>Boolean(JSON.parse(localStorage.getItem(key)).operations.exploration?.season),SAVE_KEY);
     const enrolled=await read(page);assert.deepEqual(core(enrolled),core(before));
     assert.equal(enrolled.bones,before.bones);assert.equal(enrolled.idle.herbs,before.idle.herbs);
     await panel.getByRole('progressbar',{name:'Daily discoveries: 0 of 3 discoveries',exact:true}).waitFor();
     await panel.getByRole('progressbar',{name:'Weekly discoveries: 0 of 12 discoveries',exact:true}).waitFor();
     await page.reload({waitUntil:'domcontentloaded'});await navigate(page);
     assert.deepEqual((await read(page)).operations.exploration,enrolled.operations.exploration);
    });
    const legacy=progressFixture(await active.calendar(),3,{held:true,legacy:true});
    await runCase(browser,label,viewport,'legacy-no-backfill-held-extraction',active,legacy,async({page,panel})=>{
     const before=await read(page);assert.equal(before.version,SAVE_FORMAT_VERSION);
     assert.equal(before.operations.exploration.total,3);assert.equal(before.operations.seasonChallenges,undefined);
     await panel.getByRole('progressbar',{name:'Daily discoveries: 0 of 3 discoveries',exact:true}).waitFor();
     assert.equal(await panel.getByRole('button',{name:/^Review daily reward for /}).isDisabled(),true);
     const afterPanel=await extractHeld(page),after=await read(page);
     assert.equal(after.operations.exploration.total,4);assert.equal(after.operations.exploration.season.points,4);
     assert.deepEqual(core(after),core(before));
     await afterPanel.getByText('1 eligible discovery',{exact:true}).waitFor();
     await afterPanel.getByRole('progressbar',{name:'Weekly discoveries: 1 of 12 discoveries',exact:true}).waitFor();
    });
    const ready=progressFixture(await active.calendar(),11,{held:true});
    await runCase(browser,label,viewport,'extraction-daily-weekly-claim-once',active,ready,async({page,panel})=>{
     await panel.getByText('11 eligible discoveries',{exact:true}).waitFor();
     await panel.getByRole('progressbar',{name:'Weekly discoveries: 11 of 12 discoveries',exact:true}).waitFor();
     const afterPanel=await extractHeld(page);
     await afterPanel.getByText('12 eligible discoveries',{exact:true}).waitFor();
     await afterPanel.getByRole('progressbar',{name:'Daily discoveries: 3 of 3 discoveries',exact:true}).waitFor();
     await afterPanel.getByRole('progressbar',{name:'Weekly discoveries: 12 of 12 discoveries',exact:true}).waitFor();
     await layoutAndScreenshot(page,label,'rewards-ready',viewport);
     await claim(page,'daily',{duplicate:true});
     const claimed=await claim(page,'weekly',{duplicate:true});
     await page.reload({waitUntil:'domcontentloaded'});await navigate(page);
     assert.deepEqual(protectedSave(await read(page)),protectedSave(claimed),'Claimed state must survive reload exactly');
     const buttons=challengePanel(page).getByRole('button',{name:/^Review (daily|weekly) reward for /});
     assert.equal(await buttons.count(),2);
     for(const button of await buttons.all())assert.equal(await button.isDisabled(),true);
     await layoutAndScreenshot(page,label,'claimed',viewport);
    });
    const endCalendar=explorationCalendar(closedStart+SEASON_DURATION-60000,closedStart);
    const late=progressFixture(endCalendar,11,{held:true});
    await runCase(browser,label,viewport,'closeout-late-extraction-offline-claims',closed,late,async({page,panel,context})=>{
     await panel.getByText(/Season Zero is closed/).waitFor();
     const afterPanel=await extractHeld(page);
     await afterPanel.getByRole('region',{name:'Saved rewards ready to claim',exact:true}).waitFor();
     await afterPanel.getByText('12 eligible discoveries',{exact:true}).waitFor();
     await layoutAndScreenshot(page,label,'closed-earned',viewport);
     let calendarRequests=0;
     page.on('request',request=>{if(new URL(request.url()).pathname==='/web/api/exploration/calendar')calendarRequests++;});
     await context.route('**/web/api/exploration/calendar',route=>route.abort('failed'));
     await afterPanel.getByRole('button',{name:'Refresh challenge calendar',exact:true}).click();
     await afterPanel.getByText(/The server calendar is unavailable/).waitFor();
     const callsBeforeClaim=calendarRequests;
     await claim(page,'daily',{duplicate:true});
     const claimed=await claim(page,'weekly',{duplicate:true});
     assert.equal(calendarRequests,callsBeforeClaim,'Saved earned claims must not require a new calendar request');
     await page.reload({waitUntil:'domcontentloaded'});await navigate(page,{available:false});
     assert.deepEqual(protectedSave(await read(page)),protectedSave(claimed));
     await challengePanel(page).getByText('Challenge history · 2 periods',{exact:true}).click();
     const buttons=challengePanel(page).getByRole('button',{name:/^Review (daily|weekly) reward for /});
     assert.equal(await buttons.count(),2);
     for(const button of await buttons.all())assert.equal(await button.isDisabled(),true);
     await layoutAndScreenshot(page,label,'closed-claimed-history',viewport);
    });
   }finally{await browser.close();}
  }
 }finally{
  for(const server of schedules)await server.close();
  fs.writeFileSync(new URL('w82-season-browser-results.json',out),JSON.stringify({
   engine:local?'Local Chromium only: desktop, 390px and 320px; not native WebKit acceptance':'Native Chromium desktop; native WebKit 390px and 320px',
   server:'Production index.mjs and /web mount; isolated guest saves; real versioned season configuration',
   fixtureScope:'Production dispatch, frozen receipt validation, successful node resolver and extraction. Combat strength and account storage are outside this gate.',
   results,
  },null,2));
 }
}

if(process.argv.includes('--check-fixtures'))checkFixtures();else await main();
