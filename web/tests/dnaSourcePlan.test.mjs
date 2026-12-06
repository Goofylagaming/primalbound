import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';
import {HYBRID_SPECIES,dnaKey,dnaAmount,grantMutantDNA,hybridCost} from '../src/genetics.js';
import {recoverPastDNA,forgeHybrid} from '../src/geneticsTransactions.js';
import {dnaSourcePlan} from '../src/dnaSourcePlan.js';

const hybrid=HYBRID_SPECIES.find(h=>h.name==='Veilstalker');
const matches=encounters.filter(e=>e.boss&&e.mutation?.id===hybrid.bossId);
const fixture=()=>newSave(1000);

test('every hybrid and tier uses exactly its real guardian stages and DNA rewards',()=>{
 for(const h of HYBRID_SPECIES)for(let tier=2;tier<=10;tier++){
  const save={...fixture(),stage:10001},expected=encounters.filter(e=>e.boss&&e.tier===tier&&e.mutation?.id===h.bossId);
  const plan=dnaSourcePlan(save,h.id,encounters,{tier});
  if(!expected.length){assert.equal(plan.ok,false);continue;}
  assert.equal(plan.ok,true);
  assert.deepEqual(plan.sources.map(s=>s.stage),expected.map(e=>e.global));
  for(const source of plan.sources){const e=expected.find(e=>e.global===source.stage),actual=grantMutantDNA(save,e);assert.equal(actual.ok,true);assert.equal(source.amount,actual.amount);assert.equal(source.state,'recoverable');}
 }
});

test('frontier equality is not a clear and already claimed sources never become farmable',()=>{
 const e=matches[0],save={...fixture(),stage:e.global};
 let plan=dnaSourcePlan(save,hybrid.id,encounters,{tier:e.tier});
 assert.equal(plan.sources.find(s=>s.stage===e.global).state,'uncleared');assert.equal(grantMutantDNA(save,e).ok,false);
 save.stage++;plan=dnaSourcePlan(save,hybrid.id,encounters,{tier:e.tier});assert.equal(plan.sources.find(s=>s.stage===e.global).state,'recoverable');
 const recovered=grantMutantDNA(save,e);plan=dnaSourcePlan(recovered.save,hybrid.id,encounters,{tier:e.tier});
 assert.equal(plan.sources.find(s=>s.stage===e.global).state,'recovered');assert.equal(grantMutantDNA(recovered.save,e).ok,false);
});

test('legacy recoverable totals match actual bulk recovery while viewing grants nothing',()=>{
 const save={...fixture(),stage:5001};save.claimed=[dnaKey(matches[0]),dnaKey(matches[0])];
 const before=structuredClone(save),recovered=recoverPastDNA(save,encounters);assert.equal(recovered.ok,true);
 for(const h of HYBRID_SPECIES){const plan=dnaSourcePlan(save,h.id,encounters);assert.equal(plan.recoverableDNA,recovered.save.genetics.dna[h.bossId]-(save.genetics.dna[h.bossId]||0));}
 assert.deepEqual(save,before);
 const cost=hybridCost(hybrid);save.bones=cost.bones;save.shards=cost.shards;
 assert.ok(dnaSourcePlan(save,hybrid.id,encounters).recoverableDNA>=cost.dna);
 dnaSourcePlan(save,hybrid.id,encounters);assert.equal(forgeHybrid(save,hybrid.id).ok,false);
});

test('duplicate catalog entries cannot inflate sources or recoverable rewards',()=>{
 const e=matches[0],save={...fixture(),stage:e.global+1},catalog=[e,{...e},...encounters];
 const actual=dnaSourcePlan(save,hybrid.id,catalog),expected=dnaSourcePlan(save,hybrid.id,encounters);
 assert.deepEqual(actual,expected);assert.equal(actual.recoverableDNA,dnaAmount(e));
});

test('owned hybrids do not ask to buy their DNA again; invalid plans fail safely',()=>{
 const save=fixture();save.dinos=save.dinos.map(d=>d.id===hybrid.id?{...d,owned:true}:d);
 const plan=dnaSourcePlan(save,hybrid.id,encounters);assert.equal(plan.owned,true);assert.equal(plan.shortfall,0);
 for(const stage of [0,1.5,NaN,Infinity])assert.equal(dnaSourcePlan({...save,stage},hybrid.id,encounters).ok,false);
 assert.equal(dnaSourcePlan(save,'unknown',encounters).ok,false);
 assert.equal(dnaSourcePlan(save,hybrid.id,encounters,{tier:1}).ok,false);
});

test('automatic tier prefers old recoverable caches and then the next uncleared source',()=>{
 const first=matches[0],save={...fixture(),stage:3001};
 assert.equal(dnaSourcePlan(save,hybrid.id,encounters).selectedTier,first.tier);
 const recovered=recoverPastDNA(save,encounters).save,next=matches.find(e=>e.global>=save.stage);
 assert.equal(dnaSourcePlan(recovered,hybrid.id,encounters).selectedTier,next.tier);
 const complete=recoverPastDNA({...fixture(),stage:10001},encounters).save;
 assert.equal(dnaSourcePlan(complete,hybrid.id,encounters).nextSource,null);
});

test('actual Laboratory markup distinguishes source states and keeps forging locked on unclaimed DNA',async()=>{
 const {createServer}=await import('vite'),{fileURLToPath}=await import('node:url'),React=await import('react'),{renderToStaticMarkup}=await import('react-dom/server');
 const vite=await createServer({root:fileURLToPath(new URL('..',import.meta.url)),logLevel:'silent',server:{middlewareMode:true,hmr:false,watch:null}});
 try{
  const {default:Guide}=await vite.ssrLoadModule('/src/DnaSourceGuide.jsx'),{default:Lab}=await vite.ssrLoadModule('/src/GeneticLab.jsx');
  const save={...fixture(),stage:3001},cost=hybridCost(hybrid);save.bones=cost.bones;save.shards=cost.shards;
  let html=renderToStaticMarkup(React.createElement(Guide,{save,hybrid}));
  assert.match(html,/Ready to recover/);assert.match(html,/Use Recover Combat DNA above/);assert.ok((html.match(/<li>/g)||[]).length<=5);
  assert.match(html,/Source tier/);assert.match(html,/Tier 10/);assert.doesNotMatch(html,/EVOLVE HYBRID/);
  html=renderToStaticMarkup(React.createElement(Lab,{save,initialHybridId:hybrid.id,onRecover:()=>{},onForge:()=>{}}));
  const card=html.split('GENETIC BLUEPRINT · Rex–Raptor Chimera')[1].split('</article>')[0];
  assert.match(card,/<button disabled="">COLLECT GENETIC MATERIALS/);
  save.dinos=save.dinos.map(d=>d.id===hybrid.id?{...d,owned:true}:d);
  assert.match(renderToStaticMarkup(React.createElement(Guide,{save,hybrid})),/Hybrid already evolved/);
 }finally{await vite.close();}
});
