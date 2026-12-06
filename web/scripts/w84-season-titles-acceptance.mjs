// Exact-source W84 acceptance. Disposable guest saves against the mounted game server.
// Calendar responses are not replaced. No season is activated or scheduled by this script.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import net from 'node:net';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {setTimeout as delay} from 'node:timers/promises';
import {pathToFileURL} from 'node:url';
import {newSave,restore} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {freshExploration} from '../src/explorationState.js';
import {SEASON_REWARDS,SEASON_DURATION,discoverySlot,explorationCalendar,validateCalendar} from '../src/explorationCatalog.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {reviewExploration,applyExploration} from '../src/explorationActions.js';
import {reviewSeasonTitle,applySeasonTitle} from '../src/seasonTitleActions.js';
import {combatPower} from '../src/endgame.js';
import {packShareCode} from '../src/packShare.js';
import {formationOrder} from '../src/packPresets.js';
import {showcaseOptions,profileSnapshot} from '../../server/community-rules.mjs';
import {configuredSeason} from '../../server/season-lifecycle.mjs';

const SAVE_KEY='primalbound-independent-v2';
const DAY=24*60*60*1000;
const out=new URL('../../evidence/',import.meta.url);
const results=[];
const read=page=>readStoredSave(page,SAVE_KEY);
const discoveryPanel=page=>page.getByRole('region',{name:'Discoveries & Relics',exact:true});
const profilePanel=page=>page.getByRole('region',{name:'Season titles',exact:true});
const powerOf=save=>combatPower(formationOrder(save).map(id=>save.dinos.find(dino=>dino.id===id)),save.idle,save.inventory,save.titans,save);
const shareCode=page=>page.locator('label').filter({hasText:/^Pack share code/}).locator('textarea').inputValue();

function legacySave(start,claims,points,{equipped=null,version=34}={}){
 const save=newSave(Date.now());
 save.stage=1001;save.bones=5000;save.essence=20;save.shards=8;save.idle.herbs=100;save.idle.stones=100;save.idle.last=Date.now();
 const exploration=freshExploration();
 exploration.total=points;exploration.seen=points?discoverySlot(start):-1;
 if(points)exploration.last[0]=exploration.seen;
 exploration.season={start,enrolled:start,points,claims};
 save.operations={...save.operations,exploration};
 save.version=version;
 if(version>=35&&claims)save.operations.seasonRewards={version:1,start,earned:['trail-seeker','discovery-keeper','season-zero-pathfinder'].filter((_,index)=>(claims&(1<<index))!==0),equipped};
 return save;
}

function checkFixtures(){
 assert.deepEqual(SEASON_REWARDS.map(reward=>[reward.id,reward.target,reward.reward]),[
  ['trail-seeker',3,{bones:200,essence:0,shards:1}],
  ['discovery-keeper',9,{bones:600,essence:2,shards:2}],
  ['season-zero-pathfinder',18,{bones:1500,essence:5,shards:3}],
 ]);
 const start=Date.parse('2026-06-07T12:01:00.000Z');
 for(const [claims,points,earned] of [[0,18,undefined],[1,18,['trail-seeker']],[3,18,['trail-seeker','discovery-keeper']],[7,18,['trail-seeker','discovery-keeper','season-zero-pathfinder']]]){
  const old=legacySave(start,claims,points),before=JSON.stringify(old),loaded=restore(structuredClone(old),start);
  assert.equal(JSON.stringify(old),before);
  assert.equal(loaded.version,SAVE_FORMAT_VERSION);
  assert.equal(loaded.bones,5000);assert.equal(loaded.essence,20);assert.equal(loaded.shards,8);
  assert.deepEqual(loaded.operations.seasonRewards?.earned,earned);
  assert.equal(loaded.operations.seasonRewards?.equipped??null,null);
 }
 const disguised=legacySave(start,1,3);disguised.operations.seasonRewards={version:1,start,earned:['trail-seeker'],equipped:null};
 const frozen=JSON.stringify(disguised);
 assert.throws(()=>restore(disguised,start),/format 35/);
 assert.equal(JSON.stringify(disguised),frozen);
 const pointsOnly=restore(legacySave(start,0,18),start);
 assert.equal(pointsOnly.operations.seasonRewards,undefined);
 const current=restore(legacySave(start,7,18),start);
 const beforePower=powerOf(current),beforeCode=packShareCode(current);
 const review=reviewSeasonTitle(current,{equip:'trail-seeker'});
 const equipped=applySeasonTitle(current,review);
 assert.equal(equipped.save.operations.seasonRewards.equipped,'trail-seeker');
 assert.equal(powerOf(equipped.save),beforePower);
 assert.equal(packShareCode(equipped.save),beforeCode);
 const stale=reviewSeasonTitle(equipped.save,{equip:null});
 assert.equal(applySeasonTitle(current,stale).ok,false);
 assert.equal(current.operations.seasonRewards.equipped,null);
 const paused={...explorationCalendar(start+1000,start),version:2,control:{revision:2,enrollmentOpen:false,enrollmentPaused:true}};
 const closed=explorationCalendar(start+SEASON_DURATION,start);
 const held=legacySave(start,1,9,{equipped:'trail-seeker',version:35});
 for(const calendar of [paused,closed]){
  assert.equal(reviewExploration(held,{kind:'enroll'},calendar).ok,false);
  const claimed=applyExploration(held,reviewExploration(held,{kind:'season',index:1},calendar),calendar);
  assert.equal(claimed.ok,true,claimed.reason);
  assert.equal(claimed.save.operations.seasonRewards.equipped,'trail-seeker');
  assert.deepEqual(claimed.save.operations.seasonRewards.earned,['trail-seeker','discovery-keeper']);
 }
 const show=JSON.stringify(showcaseOptions(equipped.save));
 const profile=JSON.stringify(profileSnapshot(equipped.save,['milestones','collection','builds']));
 assert.equal(show.includes('Trail Seeker')||profile.includes('Trail Seeker'),false);
 console.log('PASS W84 catalog, 34->35 backfill, points-only refusal, bad record, equip, pause/close and community exclusion');
 const schedules=fixtureSchedules();
 for(const startsAt of [null,schedules.closedStart]){
  const config=startsAt===null?'':JSON.stringify({version:1,id:'season-zero',startsAt:new Date(startsAt).toISOString(),endsAt:new Date(startsAt+SEASON_DURATION).toISOString()});
  assert.equal(configuredSeason({legacyStart:'',config})?.startsAt??null,startsAt);
 }
 console.log('PASS W84 unscheduled and closed configuration fixtures');
}

function fixtureSchedules(now=Date.now()){
 const anchor=Math.floor(now/1000)*1000;
 return {anchor,closedStart:anchor-SEASON_DURATION-2*DAY};
}

async function startServer(label,startsAt){
 const config=startsAt===null?'':JSON.stringify({version:1,id:'season-zero',startsAt:new Date(startsAt).toISOString(),endsAt:new Date(startsAt+SEASON_DURATION).toISOString()});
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
  fs.writeFileSync(new URL('w84-'+label+'-server.log',out),log);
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

async function openSection(page,name){
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});
 await menu.click();
 await page.getByRole('button',{name,exact:true}).click();
 const target=page.getByRole('button',{name,exact:true});
 // After a reload the phone drawer is closed until the shell has painted.
 // Checking visibility before that paint skips the menu and never reveals the section.
 await menu.or(target).first().waitFor({state:'visible'});
 if(!(await target.isVisible()))await menu.click();
 await target.click();
}
async function openSeason(page){
 await openSection(page,'Expedition Operations');
 const select=page.getByLabel('Operations section',{exact:true});
 await select.waitFor({state:'attached'});
 if(await select.isVisible())await select.selectOption('discoveries');
 else await page.getByRole('navigation',{name:'Operations records',exact:true}).getByRole('button',{name:'Discoveries & Relics',exact:true}).click();
 const panel=discoveryPanel(page);await panel.waitFor();
 await panel.getByText('Server calendar refreshed.',{exact:true}).waitFor();
 await panel.getByRole('button',{name:'Season Zero',exact:true}).click();
 return panel;
}
async function openProfile(page){
 await openSection(page,'Expedition Profile');
 await page.getByRole('heading',{name:'Expedition Profile',exact:true}).waitFor();
 await profilePanel(page).waitFor();
 return profilePanel(page);
}
async function layout(page,label,name,viewport,panel){
 const box=await panel.boundingBox();
 assert.ok(box&&box.x>=-1&&box.x+box.width<=viewport.width+1,'Panel exceeds the viewport');
 assert.equal(await panel.evaluate(element=>element.scrollWidth<=element.clientWidth+1),true,'Panel content overflows horizontally');
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Document overflows horizontally');
 await panel.scrollIntoViewIfNeeded();
 await panel.screenshot({path:new URL('w84-'+label+'-'+name+'.png',out).pathname});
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
  fs.writeFileSync(new URL('w84-'+label+'-'+name+'-failure.txt',out),String(error.stack||error)+'\n'+await page.locator('body').innerText().catch(()=>''));
  await page.screenshot({path:new URL('w84-'+label+'-'+name+'-failure.png',out).pathname,fullPage:true}).catch(()=>{});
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
    await runCase(browser,label,viewport,'unscheduled-no-title',unscheduled,newSave(Date.now()),async page=>{
     const season=await openSeason(page);
     await season.getByText('Season Zero has not been scheduled on this server.',{exact:true}).waitFor();
     assert.equal(await season.getByRole('button',{name:'Review Season Zero enrollment',exact:true}).isDisabled(),true);
     const profile=await openProfile(page);
     await profile.getByText('No Season Zero title earned.',{exact:true}).waitFor();
     await layout(page,label,'unscheduled',viewport,profile);
    });
    const partial=legacySave(Date.parse('2026-06-07T12:01:00.000Z'),1,18);
    await runCase(browser,label,viewport,'format34-partial-backfill',unscheduled,partial,async page=>{
     await page.waitForFunction(({key,version})=>JSON.parse(localStorage.getItem(key)).version===version&&JSON.parse(localStorage.getItem(key)).operations.seasonRewards?.earned?.length===1,{key:SAVE_KEY,version:SAVE_FORMAT_VERSION});
     const saved=await read(page);
     assert.equal(saved.bones,5000);assert.equal(saved.essence,20);assert.equal(saved.shards,8);
     assert.deepEqual(saved.operations.seasonRewards,{version:1,start:partial.operations.exploration.season.start,earned:['trail-seeker'],equipped:null});
     const profile=await openProfile(page);
     await profile.getByText('No season title is equipped.',{exact:true}).waitFor();
     await profile.getByRole('button',{name:'Equip Trail Seeker',exact:true}).waitFor();
     assert.equal(await profile.getByRole('button',{name:'Equip Discovery Keeper',exact:true}).count(),0);
     await layout(page,label,'partial-title',viewport,profile);
     await openSection(page,'Community');
     const community=page.locator('.community-page');
     await community.getByRole('heading',{name:'Explore together',exact:true}).waitFor();
     assert.equal(await community.getByText('Trail Seeker',{exact:true}).count(),0);
     assert.equal(await community.getByText('Discovery Keeper',{exact:true}).count(),0);
     assert.equal(await community.getByText('Season Zero Pathfinder',{exact:true}).count(),0);
    });
    const ready=legacySave(Date.parse('2026-06-07T12:01:00.000Z'),0,3);
    await runCase(browser,label,viewport,'claim-once-equip-unequip',unscheduled,ready,async page=>{
     await page.waitForFunction(({key,version})=>{const save=JSON.parse(localStorage.getItem(key));return save.version===version&&save.operations.seasonRewards===undefined;},{key:SAVE_KEY,version:SAVE_FORMAT_VERSION});
     const profile=await openProfile(page);
     await profile.getByText('No Season Zero title earned.',{exact:true}).waitFor();
     const power=await page.getByText(/^Active pack power:/).innerText();
     const share=await shareCode(page);
     const season=await openSeason(page);
     await season.getByRole('button',{name:'Review Trail Seeker reward',exact:true}).click();
     const review=page.getByRole('region',{name:'Discovery action review',exact:true});
     await review.waitFor();
     assert.equal((await read(page)).bones,5000);
     const confirm=review.getByRole('button',{name:'Confirm discovery action',exact:true});
     await confirm.evaluate(button=>{button.click();button.click();});
     await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).operations.seasonRewards?.earned?.[0]==='trail-seeker',SAVE_KEY);
     const claimed=await read(page);
     assert.equal(claimed.bones,5200);assert.equal(claimed.essence,20);assert.equal(claimed.shards,9);
     assert.equal(claimed.operations.seasonRewards.equipped,null);
     assert.equal(await season.getByRole('button',{name:'Season reward claimed',exact:true}).first().isDisabled(),true);
     const equippedProfile=await openProfile(page);
     await equippedProfile.getByRole('button',{name:'Equip Trail Seeker',exact:true}).click();
     const titleReview=page.getByRole('region',{name:'Season title review',exact:true});
     await titleReview.waitFor();
     await titleReview.getByRole('button',{name:'Cancel season title review',exact:true}).click();
     assert.equal((await read(page)).operations.seasonRewards.equipped,null);
     await equippedProfile.getByRole('button',{name:'Equip Trail Seeker',exact:true}).click();
     await titleReview.getByRole('button',{name:'Confirm season title',exact:true}).click();
     await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).operations.seasonRewards.equipped==='trail-seeker',SAVE_KEY);
     await equippedProfile.getByText('Equipped title: Trail Seeker',{exact:true}).waitFor();
     assert.equal(await page.getByText(/^Active pack power:/).innerText(),power);
     assert.equal(await shareCode(page),share);
     await layout(page,label,'equipped',viewport,equippedProfile);
     await page.reload({waitUntil:'domcontentloaded'});
     const reloaded=await openProfile(page);
     await reloaded.getByText('Equipped title: Trail Seeker',{exact:true}).waitFor();
     await reloaded.getByRole('button',{name:'Unequip season title',exact:true}).click();
     await page.getByRole('region',{name:'Season title review',exact:true}).getByRole('button',{name:'Confirm season title',exact:true}).click();
     await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).operations.seasonRewards.equipped===null,SAVE_KEY);
     await reloaded.getByText('No season title is equipped.',{exact:true}).waitFor();
     assert.equal((await read(page)).bones,5200);
    });
    const kept=legacySave(closedStart,7,18,{equipped:'season-zero-pathfinder',version:35});
    await runCase(browser,label,viewport,'closed-season-keeps-title',closed,kept,async page=>{
     const season=await openSeason(page);
     await season.getByText('Season Zero is closed. Eligible discoveries already dispatched can still be fully extracted for their original challenge period.',{exact:true}).waitFor();
     const saved=await read(page);
     assert.equal(saved.bones,5000);assert.equal(saved.essence,20);assert.equal(saved.shards,8);
     assert.equal(saved.operations.seasonRewards.equipped,'season-zero-pathfinder');
     const profile=await openProfile(page);
     await profile.getByText('Equipped title: Season Zero Pathfinder',{exact:true}).waitFor();
     await profile.getByRole('listitem').filter({hasText:'Trail Seeker'}).waitFor();
     await profile.getByRole('listitem').filter({hasText:'Discovery Keeper'}).waitFor();
     await layout(page,label,'closed',viewport,profile);
    });
   }finally{await browser.close();}
  }
 }finally{
  for(const server of servers)await server.close();
  fs.writeFileSync(new URL('w84-season-browser-results.json',out),JSON.stringify({
   engine:local?'Local Chromium only: desktop, 390px and 320px; not native WebKit acceptance':'Native Chromium desktop; native WebKit 390px and 320px',
   results,
  },null,2));
 }
}

if(process.argv.includes('--check-fixtures'))checkFixtures();else await main();
