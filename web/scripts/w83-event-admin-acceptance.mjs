// Exact-source W83 native acceptance. Real production index.mjs, HTTPS, PostgreSQL,
// cookies and mounted /web assets. Requests to any other origin are blocked.
// Successful responses are never fabricated. Transport-loss cases forward the
// real request, then drop its response to verify receipt recovery.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {randomUUID} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {eventAdminFixture,eventFixtureRequest,fixtureSeasonConfiguration,isolatedEventDatabase,DAY} from '../../server/tests/fixtures/event-admin-fixture.mjs';
import {validateCloudSave} from '../../server/account-core.mjs';
import {newSave,restore} from '../src/game.js';
import {readStoredSave} from './lib/storedSave.mjs';
import {SEASON_DURATION,explorationCalendar,validateCalendar} from '../src/explorationCatalog.js';
import {reviewExploration,applyExploration} from '../src/explorationActions.js';
import {validateDiscovery} from '../src/discoveryReceipts.js';
import {seasonChallengeView} from '../src/seasonChallengeView.js';
import {seasonFromAestInput,toAestInput} from '../src/eventAdminView.js';
import {expeditionSave,enroll,completed,dispatch,clearNodes,extract} from '../tests/helpers/season-challenge-fixtures.mjs';

const out=new URL('../../evidence/',import.meta.url),results=[];
const SAVE_KEY='primalbound-independent-v2';
const read=page=>readStoredSave(page,SAVE_KEY);
const core=save=>Object.fromEntries(['stage','dinos','inventory','active','formation'].map(key=>[key,save[key]]));
const protectedSave=save=>({...core(save),bones:save.bones,essence:save.essence,shards:save.shards,herbs:save.idle.herbs,stones:save.idle.stones,operations:save.operations});
const region=(page,name)=>page.getByRole('region',{name,exact:true});
const eventPage=page=>region(page,'Event controls');
const discovery=page=>region(page,'Discoveries & Relics');
const challenges=page=>region(page,'Season challenges');
const eventReview=page=>region(page,'Event change review');
const action=(revision,kind,payload={},reason='Native W83 isolated acceptance')=>({expectedRevision:revision,action:kind,reason,payload});
const season=start=>({version:1,id:'season-zero',startsAt:new Date(start).toISOString(),endsAt:new Date(start+SEASON_DURATION).toISOString()});
const request=(fixture,path,options={})=>eventFixtureRequest(fixture.origin,'/web/api/'+path,options);
async function state(fixture){
 const response=await request(fixture,'event-admin/state',{actor:fixture.roles.admin});assert.equal(response.status,200,JSON.stringify(response.data));return response.data;
}
async function mutate(fixture,envelope,actor=fixture.roles.admin){
 const response=await request(fixture,'event-admin/action',{method:'POST',actor,body:{requestId:randomUUID(),...envelope}});
 assert.equal(response.status,200,JSON.stringify(response.data));return response.data;
}
async function calendar(fixture){
 const response=await request(fixture,'exploration/calendar');assert.equal(response.status,200);assert.equal(validateCalendar(response.data),true);return response.data;
}
function schedules(){
 const now=Math.floor(Date.now()/60000)*60000;
 return {now,future:now+2*DAY,active:now-DAY,closed:now-SEASON_DURATION-2*DAY};
}
function heldSave(start,now){
 const save=clearNodes(dispatch(completed(3,now,start),now,3,start));save.idle.last=Date.now();return save;
}

async function openAccount(page){
 const dialog=page.getByRole('dialog',{name:'Primalbound player account',exact:true});
 if(!await dialog.isVisible())await page.locator('.account-launch').click();
 await dialog.waitFor();return dialog;
}
async function openEvents(page){
 const dialog=await openAccount(page);
 // Administrative access must not require loading or overwriting a cloud save.
 await dialog.getByRole('heading',{name:'Connect your game progress',exact:true}).waitFor();
 await dialog.getByRole('button',{name:'Event controls',exact:true}).click();
 await eventPage(page).getByRole('heading',{name:'Event controls',exact:true}).waitFor();
 await eventPage(page).getByText('Event controls loaded. No schedule changes have been made.',{exact:true}).waitFor();
 await region(page,'Published season').waitFor();
}
async function closeAccount(page){
 const close=page.getByRole('button',{name:'Close account panel',exact:true});
 if(await close.isVisible())await close.click();
}
async function reloadSignedIn(page,accountId){
 // The restored account opens its chooser asynchronously after the document.
 // Wait for its real capability read and dialog before navigating underneath it.
 const checked=page.waitForResponse(response=>new URL(response.url()).pathname==='/web/api/event-admin/status');
 await page.reload({waitUntil:'domcontentloaded'});
 const response=await checked;assert.equal(response.status(),200);
 assert.equal((await response.json()).accountId,accountId);
 await page.getByRole('dialog',{name:'Primalbound player account',exact:true}).waitFor();
}
async function navigateSeason(page,{available=true}={}){
 await closeAccount(page);
 const menu=page.getByRole('button',{name:'Open navigation',exact:true});await menu.waitFor({state:'visible'});if(await menu.isVisible())await menu.click();
 await page.getByRole('button',{name:'Expedition Operations',exact:true}).click();
 const select=page.getByLabel('Operations section',{exact:true});await select.waitFor({state:'attached'});
 if(await select.isVisible())await select.selectOption('discoveries');
 else await page.getByRole('navigation',{name:'Operations records',exact:true}).getByRole('button',{name:'Discoveries & Relics',exact:true}).click();
 await discovery(page).waitFor();
 if(available)await discovery(page).getByText('Server calendar refreshed.',{exact:true}).waitFor();
 await discovery(page).getByRole('button',{name:'Season Zero',exact:true}).click();await challenges(page).waitFor();
}
async function reviewAction(page,label,reason){
 await page.getByLabel('Reason for this change',{exact:true}).fill(reason);
 const button=page.getByRole('button',{name:label,exact:true});
 await button.focus();await button.press('Enter');await eventReview(page).waitFor();
 await page.waitForFunction(()=>document.activeElement?.getAttribute('aria-label')==='Event change review');
}
async function confirmAction(page,label){
 await eventReview(page).getByRole('button',{name:label,exact:true}).click();await eventReview(page).waitFor({state:'detached'});
}
async function refreshEvents(page){
 await page.getByRole('button',{name:'Refresh event controls',exact:true}).click();
 await eventPage(page).getByText('Current server revision loaded. Review any change again before confirming.',{exact:true}).waitFor();
}
async function screenshot(page,label,name,viewport,panels=[eventPage(page)]){
 for(const panel of panels){
  const box=await panel.boundingBox();assert.ok(box&&box.x>=-1&&box.x+box.width<=viewport.width+1,'Panel exceeds the viewport');
  assert.equal(await panel.evaluate(element=>element.scrollWidth<=element.clientWidth+1),true,'Panel content overflows horizontally');
 }
 assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'Document overflows horizontally');
 // Capture the document from its top so the global sticky HUD does not obscure
 // the admin hero inside a tall element crop. The layout assertions above stay.
 await page.evaluate(()=>window.scrollTo({top:0,left:0,behavior:'instant'}));
 await page.screenshot({path:new URL('w83-'+label+'-'+name+'.png',out).pathname,fullPage:true});
}
async function claimDaily(page){
 const before=await read(page),button=challenges(page).getByRole('button',{name:/^Review daily reward for /});
 await button.click();const review=region(page,'Discovery action review');await review.waitFor();
 assert.deepEqual(protectedSave(await read(page)),protectedSave(before),'Review must not change player progress');
 const confirm=review.getByRole('button',{name:'Confirm season challenge reward',exact:true});
 await confirm.evaluate(button=>{button.click();button.click();});
 await page.waitForFunction(key=>JSON.parse(localStorage.getItem(key)).operations.seasonChallenges.dailyClaims.length===1,SAVE_KEY);
 await review.waitFor({state:'detached'});const after=await read(page);
 assert.deepEqual(core(after),core(before));assert.deepEqual(after.operations.exploration,before.operations.exploration);
 assert.equal(after.bones,before.bones+300);assert.equal(after.idle.herbs,before.idle.herbs+3);assert.equal(after.essence,before.essence);assert.equal(after.shards,before.shards);
 const claimed=challenges(page).getByRole('button',{name:/^Review daily reward for /,includeHidden:true});assert.equal(await claimed.isDisabled(),true);return after;
}

async function runCase(browser,label,viewport,timezoneId,name,fixture,role,seed,run){
 const context=await browser.newContext({viewport,timezoneId,ignoreHTTPSErrors:true}),errors=[];
 await context.route('**/*',route=>new URL(route.request().url()).origin===fixture.origin?route.continue():route.abort('blockedbyclient'));
 if(role)await context.addCookies([fixture.roles[role].cookie]);
 await context.addInitScript(({key,seed})=>{if(!localStorage.getItem(key))localStorage.setItem(key,JSON.stringify(seed));},{key:SAVE_KEY,seed});
 const page=await context.newPage();page.setDefaultTimeout(15000);page.on('pageerror',error=>errors.push(error.message));
 try{
  const discoveryResponse=role?page.waitForResponse(response=>new URL(response.url()).pathname==='/web/api/event-admin/status'):null;
  await page.goto(fixture.base,{waitUntil:'domcontentloaded'});
  if(discoveryResponse){const response=await discoveryResponse;assert.equal(response.status(),200);}
  await run({page,context});assert.deepEqual(errors,[],'Unhandled native browser errors');
  results.push({browser:label,timezone:timezoneId,test:name,ok:true});console.log('PASS',label,name);
 }catch(error){
  results.push({browser:label,timezone:timezoneId,test:name,ok:false,error:String(error)});
  fs.writeFileSync(new URL('w83-'+label+'-'+name+'-failure.txt',out),String(error.stack)+'\n'+await page.locator('body').innerText().catch(()=>''));
  await page.screenshot({path:new URL('w83-'+label+'-'+name+'-failure.png',out).pathname,fullPage:true}).catch(()=>{});throw error;
 }finally{await context.close();}
}

async function futureCases(browser,label,viewport,timezone,fixture,times){
 for(const role of ['player','moderator'])await runCase(browser,label,viewport,timezone,role+'-denied',fixture,role,expeditionSave(times.now),async({page})=>{
  const before=await state(fixture),dialog=await openAccount(page);
  assert.equal(await dialog.getByRole('button',{name:'Event controls',exact:true}).count(),0);
  const direct=await page.evaluate(async accountId=>{const response=await fetch('/web/api/event-admin/state',{headers:{'X-Primalbound-Account':accountId}});return {status:response.status,data:await response.json()};},fixture.roles[role].user.id);
  assert.equal(direct.status,403);assert.deepEqual(Object.keys(direct.data),['error']);assert.equal((await state(fixture)).revision,before.revision);
 });

 await runCase(browser,label,viewport,timezone,'draft-publish-conflict-rollback-restart',fixture,'admin',expeditionSave(times.now),async({page,context})=>{
  const originalSaves=await fixture.saveRows();await openEvents(page);const initial=await state(fixture),device=protectedSave(await read(page));
  assert.equal(initial.lifecycle.state,'unscheduled');assert.equal(initial.draft,null);assert.equal((await calendar(fixture)).season,null);
  await screenshot(page,label,'unscheduled-admin',viewport);
  await page.getByLabel('Season start (Brisbane/AEST)',{exact:true}).fill(toAestInput(times.future));
  await page.getByLabel('Reason for this change',{exact:true}).fill('bad');await page.getByRole('button',{name:'Review draft',exact:true}).click();
  await page.getByRole('alert').filter({hasText:'Give a reason of 5 to 240 characters'}).waitFor();assert.equal((await state(fixture)).revision,initial.revision);
  await reviewAction(page,'Review draft','Prepare the 28-day private comparison pilot');
  assert.equal((await state(fixture)).revision,initial.revision);assert.equal((await calendar(fixture)).season,null);
  assert.match(await eventReview(page).innerText(),new RegExp(new Date(times.future).toISOString().replaceAll('.','\\.')));
  assert.match(await eventReview(page).innerText(),/28-day/);assert.equal(await region(page,'Player calendar preview').count(),1);
  await screenshot(page,label,'draft-review',viewport,[eventPage(page),eventReview(page)]);
  await page.keyboard.press('Escape');await eventReview(page).waitFor({state:'detached'});
  assert.equal(await page.getByRole('button',{name:'Review draft',exact:true}).evaluate(element=>element===document.activeElement),true);
  assert.equal((await state(fixture)).revision,initial.revision);
  await reviewAction(page,'Review draft','Save reviewed Brisbane time as a private draft');await confirmAction(page,'Save draft');
  const draft=await state(fixture);assert.equal(draft.draft.season.startsAt,times.future);assert.equal(draft.draft.season.endsAt,times.future+SEASON_DURATION);assert.equal(draft.published,null);assert.equal((await calendar(fixture)).season,null);
  await reviewAction(page,'Review publication','Publish the reviewed schedule in the isolated test');
  assert.equal((await calendar(fixture)).season,null,'Publication preview must leave the public calendar unchanged');
  await confirmAction(page,'Publish schedule');const published=await state(fixture),target=published.revision;
  assert.equal(published.published.startsAt,times.future);assert.equal(published.draft,null);assert.equal((await calendar(fixture)).season.startsAt,times.future);
  await screenshot(page,label,'published-admin',viewport);

  await page.getByLabel('Season start (Brisbane/AEST)',{exact:true}).fill(toAestInput(times.future+DAY));
  await reviewAction(page,'Review draft','Retain this proposed date during a two-admin conflict');
  const changed=await mutate(fixture,action(target,'saveDraft',{season:season(times.future+2*DAY)},'Another administrator saved a newer draft'),fixture.roles.secondAdmin);
  await eventReview(page).getByRole('button',{name:'Save draft',exact:true}).click();await eventReview(page).waitFor({state:'detached'});
  await page.getByRole('alert').filter({hasText:'Event controls changed'}).waitFor();assert.equal((await state(fixture)).revision,changed.state.revision);
  assert.equal(await page.getByLabel('Season start (Brisbane/AEST)',{exact:true}).inputValue(),toAestInput(times.future+DAY));
  assert.equal(await page.getByRole('button',{name:'Review draft',exact:true}).isDisabled(),true);await refreshEvents(page);

  await context.route('**/web/api/event-admin/state',route=>route.abort('failed'));
  await page.getByRole('button',{name:'Refresh event controls',exact:true}).click();
  await page.getByRole('alert').filter({hasText:'could not reach the server'}).waitFor();assert.equal((await state(fixture)).revision,changed.state.revision);
  await context.unroute('**/web/api/event-admin/state');await refreshEvents(page);

  await reviewAction(page,'Review cancellation','Cancel only the unpublished future player schedule');
  const requests=[];let dropped=false,committedReceipt=null;
  await context.route('**/web/api/event-admin/action',async route=>{
   requests.push(route.request().postDataJSON());
   if(!dropped){dropped=true;const response=await route.fetch();assert.equal(response.status(),200);committedReceipt=(await response.json()).receipt;await route.abort('failed');}
   else await route.continue();
  });
  await eventReview(page).getByRole('button',{name:'Cancel schedule',exact:true}).click();
  await eventReview(page).getByRole('button',{name:'Retry same change',exact:true}).waitFor();
  const afterLostResponse=await state(fixture);assert.equal(afterLostResponse.published,null);assert.equal(afterLostResponse.draft,null);
  await eventReview(page).getByRole('button',{name:'Retry same change',exact:true}).click();await eventReview(page).waitFor({state:'detached'});
  assert.equal(requests.length,2);assert.deepEqual(requests[1],requests[0],'Uncertain retry must preserve exact request ID, revision, reason and payload');
  assert.equal((await state(fixture)).revision,afterLostResponse.revision);assert.equal(committedReceipt.revision,afterLostResponse.revision);
  await page.getByText(/The original receipt was recovered/).waitFor();await context.unroute('**/web/api/event-admin/action');
  await reviewAction(page,'Review rollback to revision '+target,'Restore the previous audited future publication');
  assert.equal((await calendar(fixture)).season,null);await confirmAction(page,'Restore schedule');
  const restored=await state(fixture);assert.equal(restored.revision,afterLostResponse.revision+1);assert.equal(restored.published.startsAt,times.future);assert.equal(restored.audit[0].action,'rollback');
  assert.equal(restored.audit.length,restored.revision);
  await fixture.restart({configuration:''});await reloadSignedIn(page,fixture.roles.admin.user.id);await openEvents(page);
  const restarted=await state(fixture);assert.equal(restarted.revision,restored.revision);assert.deepEqual(restarted.audit,restored.audit);assert.equal((await calendar(fixture)).season.startsAt,times.future);
  assert.deepEqual(protectedSave(await read(page)),device);assert.deepEqual(await fixture.saveRows(),originalSaves);
  await screenshot(page,label,'restored-audit',viewport);

  await reviewAction(page,'Review cancellation','Identity switch must prevent this pending confirmation');
  // Even another authorized administrator must not confirm a review pinned to
  // the prior account. The production response is409, and private UI is cleared.
  await context.clearCookies();await context.addCookies([fixture.roles.secondAdmin.cookie]);
  await eventReview(page).getByRole('button',{name:'Cancel schedule',exact:true}).click();
  await page.getByText('Event administrator access is unavailable for this account. Reopen your account panel after signing in with an authorized account.',{exact:true}).waitFor();
  assert.equal(await region(page,'Published season').count(),0);assert.equal(await region(page,'Event audit history').count(),0);assert.equal(await eventReview(page).count(),0);
  assert.equal((await state(fixture)).revision,restored.revision);assert.deepEqual(await fixture.saveRows(),originalSaves);
 });
}

async function activeCases(browser,label,viewport,timezone,fixture,times){
 await runCase(browser,label,viewport,timezone,'pause-between-review-and-enrollment',fixture,'player',expeditionSave(times.now),async({page})=>{
  await navigateSeason(page);const before=await read(page),initial=await state(fixture);
  await discovery(page).getByRole('button',{name:'Review Season Zero enrollment',exact:true}).click();await region(page,'Discovery action review').waitFor();
  await mutate(fixture,action(initial.revision,'pauseEnrollment',{},'Pause after a player has reviewed enrollment'));
  await region(page,'Discovery action review').getByRole('button',{name:'Confirm discovery action',exact:true}).click();
  await discovery(page).getByText('New Season Zero enrollment is paused. Existing progress and earned rewards are retained.',{exact:true}).waitFor();
  assert.deepEqual(protectedSave(await read(page)),protectedSave(before));
  await discovery(page).getByRole('button',{name:'Refresh season calendar',exact:true}).click();await discovery(page).getByText('Server calendar refreshed.',{exact:true}).waitFor();
  assert.equal(await discovery(page).getByRole('button',{name:'Review Season Zero enrollment',exact:true}).isDisabled(),true);
  await screenshot(page,label,'paused-new-player',viewport,[discovery(page),challenges(page)]);
 });
 await runCase(browser,label,viewport,timezone,'active-lock-and-resume-pause-controls',fixture,'admin',expeditionSave(times.now),async({page})=>{
  await openEvents(page);const before=await state(fixture),saves=await fixture.saveRows();assert.equal(before.locked,true);
  assert.equal(await page.getByLabel('Season start (Brisbane/AEST)',{exact:true}).isDisabled(),true);assert.equal(await page.getByRole('button',{name:'Review cancellation',exact:true}).isDisabled(),true);
  await reviewAction(page,'Review enrollment resume','Resume enrollment without changing the locked dates');await confirmAction(page,'Resume enrollment');assert.equal((await calendar(fixture)).control.enrollmentOpen,true);
  await reviewAction(page,'Review enrollment pause','Pause new enrollment while retaining enrolled explorers');await confirmAction(page,'Pause enrollment');
  const after=await state(fixture);assert.deepEqual(after.published,before.published);assert.equal(after.lockedAt,before.lockedAt);assert.deepEqual(await fixture.saveRows(),saves);
  await screenshot(page,label,'active-locked',viewport);
 });
 await runCase(browser,label,viewport,timezone,'paused-existing-dispatch',fixture,'player',enroll(expeditionSave(times.now),times.now,times.active),async({page})=>{
  await navigateSeason(page);const before=await read(page);
  await discovery(page).getByText('New enrollment is paused. Your existing enrollment, eligible discoveries and earned rewards continue.',{exact:true}).waitFor();
  await discovery(page).getByRole('button',{name:'World Events',exact:true}).click();
  await discovery(page).getByRole('button',{name:'Review discovery expedition',exact:true}).click();await region(page,'Discovery action review').waitFor();
  await region(page,'Discovery action review').getByText(/one Season Zero point/).waitFor();
  await region(page,'Discovery action review').getByRole('button',{name:'Confirm discovery action',exact:true}).click();
  await page.waitForFunction(key=>Boolean(JSON.parse(localStorage.getItem(key)).operations.active),SAVE_KEY);
  const after=await read(page);assert.equal(after.operations.active.discovery.seasonStart,times.active);assert.equal(validateDiscovery(after).ok,true);assert.deepEqual(after.operations.exploration.season,before.operations.exploration.season);
 });
 await runCase(browser,label,viewport,timezone,'paused-held-extraction-and-offline-earned-claim',fixture,'player',heldSave(times.active,times.now),async({page,context})=>{
  await navigateSeason(page);const before=await read(page);
  await discovery(page).getByRole('button',{name:'Open active operation',exact:true}).click();await page.getByRole('heading',{name:'Route complete',exact:true}).waitFor();
  await page.getByRole('button',{name:'EXTRACT CARGO',exact:true}).click();await page.waitForFunction(key=>!JSON.parse(localStorage.getItem(key)).operations.active,SAVE_KEY);await navigateSeason(page);
  const extracted=await read(page);assert.equal(extracted.operations.exploration.total,4);assert.deepEqual(core(extracted),core(before));assert.equal(extracted.operations.exploration.season.start,times.active);
  let calendarCalls=0;page.on('request',request=>{if(new URL(request.url()).pathname==='/web/api/exploration/calendar')calendarCalls++;});
  await context.route('**/web/api/exploration/calendar',route=>route.abort('failed'));
  await challenges(page).getByRole('button',{name:'Refresh challenge calendar',exact:true}).click();await challenges(page).getByText(/The server calendar is unavailable/).waitFor();
  const callsBefore=calendarCalls,claimed=await claimDaily(page);assert.equal(calendarCalls,callsBefore,'Earned claims must not require a fresh server calendar');
  await reloadSignedIn(page,fixture.roles.player.user.id);await navigateSeason(page,{available:false});
  assert.deepEqual(protectedSave(await read(page)),protectedSave(claimed));await screenshot(page,label,'paused-earned-claim',viewport,[discovery(page),challenges(page)]);
 });
}

async function closedCases(browser,label,viewport,timezone,fixture,times){
 await runCase(browser,label,viewport,timezone,'closed-managed-dates-cannot-reopen',fixture,'admin',expeditionSave(times.now),async({page})=>{
  await openEvents(page);const current=await state(fixture);assert.equal(current.lifecycle.state,'closed');assert.equal(current.locked,true);
  assert.equal(await page.getByLabel('Season start (Brisbane/AEST)',{exact:true}).isDisabled(),true);
  assert.equal(await page.getByRole('button',{name:'Review enrollment resume',exact:true}).count(),0);assert.equal(await page.getByRole('button',{name:'Review enrollment pause',exact:true}).count(),0);
  assert.equal(await page.getByRole('button',{name:/^Review rollback to revision /}).count(),0);await screenshot(page,label,'closed-admin',viewport);
 });
 const earned=completed(3,times.closed+DAY,times.closed);earned.idle.last=Date.now();
 await runCase(browser,label,viewport,timezone,'closed-managed-earned-claim',fixture,'player',earned,async({page})=>{
  await navigateSeason(page);await challenges(page).getByText(/Season Zero is closed/).waitFor();
  await challenges(page).getByRole('region',{name:'Saved rewards ready to claim',exact:true}).waitFor();const claimed=await claimDaily(page);
  assert.equal(claimed.operations.exploration.season.start,times.closed);assert.equal((await calendar(fixture)).control.enrollmentOpen,false);
 });
}

function checkFixtures(){
 const times=schedules();for(const start of [null,times.future,times.active,times.closed])fixtureSeasonConfiguration(start);
 assert.throws(()=>fixtureSeasonConfiguration(times.future+123));
 assert.equal(isolatedEventDatabase('postgresql://pb_test:isolated@postgres/primalbound_season_admin_test').pathname,'/primalbound_season_admin_test');
 assert.deepEqual(seasonFromAestInput(toAestInput(times.future)),season(times.future));
 for(const [start,now] of [[times.active,times.now],[times.closed,times.closed+DAY]]){
  const held=heldSave(start,now);assert.equal(validateCloudSave(held),null);assert.equal(validateDiscovery(restore(held,Date.now())).ok,true);
  const extracted=extract(held);assert.equal(extracted.operations.exploration.total,4);assert.ok(seasonChallengeView(extracted,null).rows.some(row=>row.cadence==='daily'&&row.ready));
 }
 const current=explorationCalendar(times.now,times.active),paused={...current,version:2,control:{revision:2,enrollmentOpen:false,enrollmentPaused:true}},seed=expeditionSave(times.now);
 assert.equal(validateCalendar(paused),true);assert.equal(reviewExploration(seed,{kind:'enroll'},paused).ok,false);
 const enrolled=enroll(seed,times.now,times.active),choice={kind:'dispatch',slot:paused.slot,region:0,crew:enrolled.active,supply:'none'},review=reviewExploration(enrolled,choice,paused);
 assert.equal(review.ok,true,review.reason);assert.equal(applyExploration(enrolled,review,paused).ok,true);
 console.log('PASS W83 guarded database/configuration, AEST conversion, real-action held saves, retained claims and paused-calendar fixtures');
}

async function main(){
 fs.mkdirSync(out,{recursive:true});assert.ok(process.env.PLAYWRIGHT_MODULE,'PLAYWRIGHT_MODULE must point to the pinned native Playwright package');isolatedEventDatabase();
 const {chromium,webkit}=await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
 try{
  for(const [label,engine,viewport,timezone] of [
   ['desktop-chromium',chromium,{width:1440,height:1000},'UTC'],
   ['webkit-390',webkit,{width:390,height:844},'America/New_York'],
   ['webkit-320',webkit,{width:320,height:720},'Australia/Brisbane'],
  ]){
   const browser=await engine.launch(),fixtures=[],times=schedules();
   try{
    const future=await eventAdminFixture({label:label+'-future'});fixtures.push(future);await futureCases(browser,label,viewport,timezone,future,times);
    const active=await eventAdminFixture({label:label+'-active',seasonStart:times.active});fixtures.push(active);await activeCases(browser,label,viewport,timezone,active,times);
    const closed=await eventAdminFixture({label:label+'-closed',seasonStart:times.closed});fixtures.push(closed);await closedCases(browser,label,viewport,timezone,closed,times);
   }finally{
    await browser.close();
    for(const fixture of fixtures){await fixture.close();fs.writeFileSync(new URL('w83-'+fixture.label+'-server.log',out),fixture.log());}
   }
  }
 }finally{
  fs.writeFileSync(new URL('w83-event-admin-browser-results.json',out),JSON.stringify({
   engine:'Pinned native Chromium desktop and WebKit 390px/320px; independent UTC, New York and Brisbane device timezones',
   server:'Production index.mjs, actual /web mount, real PostgreSQL rows and secure cookie sessions in disposable schemas',
   fixtureScope:'Production dispatch, node resolution and extraction construct earned evidence. This gate verifies event controls and retained progress; retained full-game/native gates run separately.',
   results,
  },null,2));
 }
}

if(process.argv.includes('--check-fixtures'))checkFixtures();else await main();
