import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {freshExploration} from '../src/explorationState.js';
import {discoverySlot,explorationCalendar,SEASON_DURATION} from '../src/explorationCatalog.js';

// Render the real JSX and state helpers without a browser or production bundle.
const built=await build({entryPoints:[fileURLToPath(new URL('../src/SeasonChallengesPanel.jsx',import.meta.url))],
 bundle:true,platform:'node',format:'cjs',write:false,external:['react'],loader: {'.css': 'empty', '.webp': 'dataurl'}});
const module={exports:{}};
new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
const {default:SeasonChallengesPanel,seasonChallengeRewardText}=module.exports;
const START=Date.UTC(2026,10,16),DAY=86400000;
function enrolled(count=0){
 const slot=discoverySlot(START),exploration=freshExploration();
 exploration.seen=slot;exploration.total=count;
 exploration.last=exploration.last.map((value,index)=>index<count?slot:value);
 exploration.season={start:START,enrolled:START,points:Math.min(count,18),claims:0};
 return {operations:{exploration,seasonChallenges:{version:1,start:START,enrolled:START,
  receipts:count?[[slot,(1<<count)-1,0]]:[],dailyClaims:[],weeklyClaims:[]}}};
}
const render=(props={})=>renderToStaticMarkup(React.createElement(SeasonChallengesPanel,{
 save:{operations:{}},calendar:null,fresh:true,onRefresh:()=>{},onReview:()=>{},...props,
}));

test('unavailable calendar is not displayed as an unscheduled season',()=>{
 const html=render();
 assert.match(html,/server calendar is unavailable/);
 assert.doesNotMatch(html,/has not been scheduled/);
 assert.doesNotMatch(html,/<progress/);
});
test('known unscheduled and scheduled seasons have distinct enrollment guidance',()=>{
 assert.match(render({calendar:explorationCalendar(START,null)}),/has not been scheduled/);
 const html=render({calendar:explorationCalendar(START,START+DAY)});
 assert.match(html,/has not opened yet/);assert.match(html,/Season opens/);assert.match(html,/AEST/);
 assert.doesNotMatch(html,/<progress/);
});
test('managed enrollment pause explains new-entry restriction while enrolled challenge rewards remain active',()=>{
 const calendar={...explorationCalendar(START+1000,START),version:2,control:{revision:4,enrollmentOpen:false,enrollmentPaused:true}};
 let html=render({calendar});assert.match(html,/New Season Zero enrollment is paused/);assert.doesNotMatch(html,/Join Season Zero above/);
 html=render({save:enrolled(3),calendar});assert.match(html,/Daily discoveries: 3 of 3 discoveries/);assert.match(html,/Review daily reward/);
});
test('active season shows accessible current goals and exact nonzero rewards',()=>{
 const html=render({save:enrolled(3),calendar:explorationCalendar(START+1000,START)});
 assert.equal((html.match(/<progress /g)||[]).length,2);
 assert.match(html,/aria-label="Daily discoveries: 3 of 3 discoveries"/);
 assert.match(html,/aria-label="Weekly discoveries: 3 of 12 discoveries"/);
 assert.match(html,/300 Bones · 3 Herbs/);assert.match(html,/1,200 Bones · 3 Prime Essence · 2 Shards/);
 assert.match(html,/Monday 00:00 AEST/);assert.match(html,/Dispatch window/);
 assert.match(html,/2026-11-16T14:00:00.000Z/);
 assert.doesNotMatch(html,/undefined|NaN/);
});
test('rollover surfaces retained ready rewards separately from new daily progress',()=>{
 const html=render({save:enrolled(3),calendar:explorationCalendar(START+DAY,START)});
 assert.equal((html.match(/<progress /g)||[]).length,3);
 assert.match(html,/Daily discoveries: 0 of 3 discoveries/);
 assert.match(html,/Earned rewards from previous periods/);
 assert.match(html,/Daily discoveries: 3 of 3 discoveries/);
});
test('stale calendar hides current periods while earned saved rewards stay reviewable',()=>{
 const html=render({save:enrolled(3),calendar:explorationCalendar(START+1000,START),fresh:false});
 assert.match(html,/Calendar check expired/);assert.match(html,/Saved rewards ready to claim/);
 assert.doesNotMatch(html,/In progress/);
 assert.match(html,/<button type="button" aria-label="Review daily reward/);
});
test('season close retains both earned challenges without promising new progress',()=>{
 const html=render({save:enrolled(12),calendar:explorationCalendar(START+SEASON_DURATION,START)});
 assert.match(html,/Season Zero is closed/);assert.match(html,/5 rewards ready/);
 assert.equal((html.match(/Catch-up ready/g)||[]).length,3);
 assert.match(html,/original challenge period/);assert.match(html,/Saved rewards ready to claim/);
 assert.doesNotMatch(html,/In progress/);
});
test('changed server season preserves earned rewards without asking an enrolled player to rejoin',()=>{
 const html=render({save:enrolled(3),calendar:explorationCalendar(START+DAY+1000,START+DAY)});
 assert.match(html,/saved enrollment does not match/);
 assert.match(html,/Saved rewards ready to claim/);
 assert.doesNotMatch(html,/Join Season Zero above|In progress/);
});
test('busy operation disables earned reward actions and claimed history stays visible',()=>{
 const save=enrolled(3);let html=render({save,calendar:explorationCalendar(START,START),disabled:true});
 assert.match(html,/<button type="button" disabled="" aria-label="Review daily reward/);
 save.operations.seasonChallenges.dailyClaims.push(Date.UTC(2026,10,15,14));
 html=render({save,calendar:explorationCalendar(START+DAY,START)});
 assert.match(html,/Challenge history/);assert.match(html,/Reward claimed/);assert.match(html,/1 claimed/);
});
test('invalid challenge record fails closed without exposing any claim action',()=>{
 const save=enrolled(3);save.operations.seasonChallenges.version=99;
 const html=render({save,calendar:explorationCalendar(START,START)});
 assert.match(html,/role="alert"/);assert.match(html,/No progress or rewards have changed/);
 assert.doesNotMatch(html,/Review daily reward|Review weekly reward/);
});
test('catch-up is a separate card with the season cap and an oldest missed day',()=>{
 const DAY=86400000;
 const html=render({save:enrolled(6),calendar:explorationCalendar(START+2*DAY,START)});
 assert.match(html,/Season catch-up/);
 assert.match(html,/Daily rewards remaining:/);assert.match(html,/of 29/);assert.match(html,/of 5/);
 assert.match(html,/AEST/);
 assert.match(html,/aria-label="Review catch-up daily reward for /);
 assert.match(html,/Three extra discoveries recover the oldest missed day/);
 assert.doesNotMatch(html,/only eligible discoveries already dispatched during that period can add progress/);
 assert.doesNotMatch(html,/login streak is required to recover/);
});
test('shared reward review text omits missing and zero currencies',()=>{
 assert.equal(seasonChallengeRewardText({bones:300,herbs:3,essence:0}),'300 Bones · 3 Herbs');
 assert.equal(seasonChallengeRewardText({bones:1200,essence:3,shards:2}),'1,200 Bones · 3 Prime Essence · 2 Shards');
});
