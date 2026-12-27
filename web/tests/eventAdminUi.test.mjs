import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {SEASON_DURATION} from '../src/explorationClock.js';

const built=await build({entryPoints:[fileURLToPath(new URL('../src/EventAdminPage.jsx',import.meta.url))],bundle:true,platform:'node',format:'cjs',write:false,external:['react'],loader: {'.css': 'empty', '.webp': 'dataurl'}});
const module={exports:{}};
new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
const {EventAdminWorkspace,EventChangeReview,default:EventAdminPage}=module.exports;
const NOW=Date.UTC(2027,0,1),START=NOW+86400000;
const season={version:1,id:'season-zero',startsAt:START,endsAt:START+SEASON_DURATION};
const state=()=>({accountId:'admin',now:NOW,revision:3,published:null,draft:null,enrollmentPaused:false,locked:false,lockedAt:null,closedAt:null,clockProtected:false,lifecycle:{state:'unscheduled'},permissions:{canEditSchedule:true,canPauseEnrollment:false,canResumeEnrollment:false},audit:[],nextAuditBeforeRevision:null});
const render=(patch={},props={})=>renderToStaticMarkup(React.createElement(EventAdminWorkspace,{state:{...state(),...patch},start:'',reason:'',onStart:()=>{},onReason:()=>{},onReview:()=>{},...props}));
const review=action=>({request:{action,expectedRevision:3,reason:'Approved pilot schedule <script>unsafe()</script>',payload:action==='rollback'?{targetRevision:1}:{},requestId:'stable-id'},now:NOW,preview:{action,expectedRevision:3,summary:'Review this exact change.',publishedBefore:null,publishedAfter:action==='saveDraft'?null:season,draftAfter:action==='saveDraft'?{season}:null,enrollmentPausedAfter:false,locked:false}});

test('unscheduled controls show no default start, public dates or publication action',()=>{
 const html=render();
 assert.match(html,/Published season/);assert.match(html,/>Unscheduled</);
 assert.match(html,/No season is scheduled/);assert.match(html,/Private · Invisible to players/);
 assert.match(html,/id="event-season-start"[^>]*value=""/);
 assert.doesNotMatch(html,/Review publication|2027-01-02/);
 assert.match(html,/Reason for this change/);
});
test('saved drafts expose AEST, exact UTC and a separate publication review',()=>{
 const html=render({draft:{season,reason:'First pilot window',updatedAt:NOW,updatedBy:{id:'admin',username:'EventKeeper'}}});
 assert.match(html,/Draft pending/);assert.match(html,/Saved private draft/);
 assert.match(html,/2 Jan 2027, 10:00 AEST/);assert.match(html,/2027-01-02T00:00:00.000Z/);
 assert.match(html,/30 Jan 2027, 10:00 AEST/);assert.match(html,/Review publication/);
 assert.match(html,/EventKeeper/);assert.match(html,/First pilot window/);
});
test('active and closed schedules lock editing while preserving clear enrollment controls',()=>{
 let html=render({published:season,now:START,locked:true,lifecycle:{state:'active'},permissions:{canEditSchedule:false,canPauseEnrollment:true,canResumeEnrollment:false}});
 assert.match(html,/>Active</);assert.match(html,/The original dates are locked/);
 assert.match(html,/<button type="button" disabled="">Review cancellation/);
 assert.match(html,/<button type="submit" disabled="">Review draft/);
 assert.match(html,/Review enrollment pause/);assert.match(html,/earned claims/);
 html=render({published:season,now:START+SEASON_DURATION,locked:true,lifecycle:{state:'closed'},permissions:{canEditSchedule:false,canPauseEnrollment:false,canResumeEnrollment:false}});
 assert.match(html,/>Closed</);assert.match(html,/New enrollment:<\/strong> Closed/);
 assert.doesNotMatch(html,/Review enrollment resume|Review enrollment pause/);
 html=render({published:season,now:START,locked:true,permissions:{canEditSchedule:false,canPauseEnrollment:true,canResumeEnrollment:false}},{now:START+SEASON_DURATION});
 assert.match(html,/<button type="button" disabled="">Review enrollment pause/);
});
test('paused and clock-protected states explain their different effects',()=>{
 let html=render({published:season,now:START,locked:true,enrollmentPaused:true,permissions:{canEditSchedule:false,canPauseEnrollment:false,canResumeEnrollment:true}});
 assert.match(html,/New enrollment:<\/strong> Paused/);assert.match(html,/Review enrollment resume/);
 assert.match(html,/Pausing affects new enrollment only/);
 html=render({published:season,clockProtected:true,locked:true,lifecycle:{state:'closed'},permissions:{canEditSchedule:false,canPauseEnrollment:false,canResumeEnrollment:false}});
 assert.match(html,/Clock protection is active/);assert.match(html,/player calendar stays unavailable/);assert.match(html,/>Closed</);
});
test('draft review makes private storage and eventual player preview distinct from current publication',()=>{
 const html=renderToStaticMarkup(React.createElement(EventChangeReview,{review:review('saveDraft'),busy:false,onConfirm:()=>{},onCancel:()=>{}}));
 assert.match(html,/aria-label="Event change review" tabindex="-1"/);
 assert.match(html,/Preview only · Nothing saved yet/);assert.match(html,/Published after confirmation/);
 assert.match(html,/Private draft after confirmation/);assert.match(html,/Player calendar if this draft is published/);
 assert.match(html,/Enrollment has not opened yet/);assert.match(html,/Save draft/);
 assert.match(html,/&lt;script&gt;unsafe\(\)&lt;\/script&gt;/);assert.doesNotMatch(html,/<script>/);
});
test('uncertain confirmation keeps its review and offers only the same-change retry',()=>{
 const html=renderToStaticMarkup(React.createElement(EventChangeReview,{review:{...review('publishDraft'),uncertain:true},busy:false,onConfirm:()=>{},onCancel:()=>{}}));
 assert.match(html,/Confirmation pending/);assert.match(html,/Retry same change/);
 assert.match(html,/<button type="button" disabled="">Cancel review/);
 assert.match(html,/request ID stay unchanged/);
});
test('rollback is tied to a named audit revision and ineligible snapshots have no restore button',()=>{
 const entry={revision:1,action:'initialize',actor:null,reason:'Initialized with no schedule.',at:NOW,publishedAfter:null,enrollmentPausedAfter:false,canRollback:true};
 let html=render({published:season,audit:[entry]});
 assert.match(html,/aria-label="Review rollback to revision 1"/);
 assert.match(html,/Event audit history/);assert.match(html,/Initialized with no schedule/);
 assert.match(html,/Server/);assert.match(html,/Published snapshot at revision 1/);
 html=render({published:season,audit:[{...entry,canRollback:false,rollbackReason:'Published dates are locked.'}]});
 assert.doesNotMatch(html,/Review rollback/);assert.match(html,/Published dates are locked/);
 const confirm=renderToStaticMarkup(React.createElement(EventChangeReview,{review:review('rollback'),busy:false,onConfirm:()=>{},onCancel:()=>{}}));
 assert.match(confirm,/Restore snapshot <strong>1/);assert.match(confirm,/Restore schedule/);
});
test('signed-out route never exposes private schedule data or mutation actions',()=>{
 const html=renderToStaticMarkup(React.createElement(EventAdminPage,{cloud:{user:null},onBack:()=>{}}));
 assert.match(html,/Sign in to an authorized Primalbound account/);
 assert.doesNotMatch(html,/Published season|Season schedule draft|Review draft|Event audit history/);
});
