import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {newSave,restore} from '../src/game.js';
import * as state from '../src/craftingState.js';
import * as light from '../src/workshopState.js';
import * as crafting from '../src/crafting.js';
import * as skills from '../src/campSkills.js';
import {workshopSummary,loadWorkshopGoalSummary,workshopGoalFallback} from '../src/workshopSummary.js';
import {workshopParityMatrix,WORKSHOP_PARITY_NOW as now} from './helpers/workshopParity.mjs';
test('legacy crafting imports share the same canonical recipe catalog and save normalizer',()=>{
 for(const key of ['CRAFT_QUANTITIES','RECIPES','CRAFTING_QUEUE_MAX','freshWorkshop','normalizeWorkshop'])assert.equal(state[key],light[key]);
});
test('complete workshop outputs match 1296 quote views captured from verified W40.1 parent',()=>{
 const expected=JSON.parse(readFileSync(new URL('./fixtures/w40-1-workshop-parity.json',import.meta.url),'utf8'));
 assert.equal(expected.parent,'04714dbf96568f5b0fba42e450adfe2f62a02570');const {parent,...data}=expected;
 assert.deepEqual(workshopParityMatrix({newSave,state,crafting,skills}),data);
});
test('Outpost idle and pending-goal summaries are pure and never claim readiness without checking',()=>{
 const s=newSave(now);assert.equal(workshopSummary(s,now).label,'27 recipes · plan your next craft');s.workshop.goal={recipeId:'razor-claws',quantity:5};const before=JSON.stringify(s),summary=workshopSummary(s,now);assert.equal(summary.kind,'goal');assert.match(summary.label,/5 × Razor Claws · Checking supplies/);assert.doesNotMatch(summary.label,/Ready to craft/);assert.equal(JSON.stringify(s),before);
 s.workshop.goal={recipeId:'not-a-recipe',quantity:5};assert.equal(workshopSummary(s,now).kind,'idle');
});
test('held orders take priority over goals and retain exact clock/ready boundaries after restore',()=>{
 let s=newSave(now);s.idle.stones=20;s=crafting.setCraftingGoal(s,'field-tonic',5).save;s=crafting.startCrafting(s,'razor-claws',1,now).save;const before=JSON.stringify(s),ready=s.workshop.job.readyAt;
 assert.equal(workshopSummary(s,ready-1).kind,'job');assert.doesNotMatch(workshopSummary(s,ready-1).label,/Ready to collect/);assert.equal(workshopSummary(s,ready).label,'1 × Razor Claws · Ready to collect');assert.deepEqual(workshopSummary(restore(JSON.parse(before),now),ready),workshopSummary(s,ready));assert.equal(JSON.stringify(s),before);
});
test('optional goal-view loading failures keep a truthful label and do not change the save',async()=>{
 const s=newSave(now),summary={goal:{recipeId:'razor-claws',quantity:1},recipe:light.RECIPES.find(r=>r.id==='razor-claws')},before=JSON.stringify(s);
 const fallback=await loadWorkshopGoalSummary(async()=>{throw Error('temporary chunk failure');});assert.equal(fallback.default,workshopGoalFallback);assert.match(fallback.default(summary),/Goal tracked · open Workshop to review/);assert.doesNotMatch(fallback.default(summary),/Ready to craft/);
 const module={default:()=> 'loaded view'};assert.equal(await loadWorkshopGoalSummary(async()=>module),module);assert.equal(JSON.stringify(s),before);
});
test('the real production module graph keeps detailed Workshop and mission actions out of static startup',async()=>{
 const {build}=await import('vite');let checked=false;
 await build({root:fileURLToPath(new URL('../',import.meta.url)),logLevel:'silent',build:{write:false,emptyOutDir:false},plugins:[{name:'test-workshop-startup-boundary',generateBundle(options,bundle){
  const chunks=Object.values(bundle).filter(c=>c.type==='chunk'),byFile=new Map(chunks.map(c=>[c.fileName,c])),visited=new Set();
  function visit(chunk){if(!chunk||visited.has(chunk.fileName))return;visited.add(chunk.fileName);chunk.imports.forEach(name=>visit(byFile.get(name)));}
  chunks.filter(c=>c.isEntry).forEach(visit);const modules=chunks.filter(c=>visited.has(c.fileName)).flatMap(c=>Object.keys(c.modules)).map(id=>id.replaceAll('\\','/'));
  assert.ok(modules.some(id=>id.endsWith('/workshopState.js')),'held-order validation must stay immediate');
  assert.ok(!modules.some(id=>id.endsWith('/craftingState.js')||id.endsWith('/CraftingGoalSummary.jsx')),'optional detailed checks must not load statically');
  assert.ok(modules.some(id=>id.endsWith('/missionState.js')),'held missions must validate immediately');assert.ok(modules.some(id=>id.endsWith('/breedingPairState.js')),'saved pair validation must stay immediate');assert.ok(!modules.some(id=>id.endsWith('/breedingPairs.js')||id.endsWith('/BreedingPairsPanel.jsx')),'pair actions and UI must remain optional');
  assert.ok(!modules.some(id=>id.endsWith('/hatcheryController.js')||id.endsWith('/hatcheryReviews.js')),'hatching and name transactions must remain optional');
  assert.ok(!modules.some(id=>id.endsWith('/sanctuaryMissionActions.js')||id.endsWith('/missionCatalog.js')),'mission transactions and detailed catalog must load on demand');checked=true;
 }}]});assert.equal(checked,true);
});
