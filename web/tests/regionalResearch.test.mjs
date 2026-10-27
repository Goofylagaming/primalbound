import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore,biomes,encounters} from '../src/game.js';
import {REGIONAL_IDS} from '../src/regionalConditionState.js';
import {normalizeRegionalResearch,regionalRecord,REGIONAL_RESEARCH_CAP} from '../src/regionalResearchState.js';
import {regionalStanding,regionalBenefits,regionalReturnState,reviewRegionalResearch,researchRegion} from '../src/regionalResearch.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
const now=1793073600000,id=biomes[0].id,context={biomes,encounters};
const prepared=()=>{const s=newSave(now);s.stage=10001;s.idle.herbs=100;s.idle.stones=100;s.researchArchive={insight:200,projects:{biology:3,logistics:3,craftsmanship:3,'guardian-studies':3,'ancient-studies':3}};return s;};
const plan=(s,extra={})=>operationReview(s,{typeId:'survey',biomeId:id,modifierId:'regional-weather',supply:'none',crew:['rex','tri','raptor'],...extra},context);
const enter=(s,extra={})=>{const r=dispatchOperation(s,plan(s,extra),now);assert.equal(r.ok,true,r.reason);return r.save;};
const node=s=>{const started=startOperationNode(s,s.operations.active.id);assert.equal(started.ok,true,started.reason);return resolveOperationNode(started.save,s.operations.active.id,true).save;};
const ready=s=>{while(s.operations.active.status==='active')s=node(s);return s;};
const collect=s=>{const r=extractOperation(s,s.operations.active.id);assert.equal(r.ok,true,r.reason);return r.save;};
const accomplished=()=>{let s=prepared();for(let i=0;i<6;i++)s=collect(ready(enter(s,{typeId:i===1?'recover':'survey'})));return s;};
const buy=(s,project)=>{const r=researchRegion(s,reviewRegionalResearch(s,id,project));assert.equal(r.ok,true,r.reason);return r.save;};
test('twenty regional standing records start empty and ranks use exact earned thresholds',()=>{
 const s=prepared();assert.deepEqual(REGIONAL_IDS,biomes.map(b=>b.id));for(const b of biomes)assert.equal(regionalStanding(s,b.id).rank.name,'Unfamiliar');
 for(const [points,name] of [[0,'Unfamiliar'],[1,'Unfamiliar'],[2,'Field Scout'],[5,'Field Scout'],[6,'Regional Surveyor'],[11,'Regional Surveyor'],[12,'Trailkeeper']])assert.equal(regionalStanding({...s,regionalResearch:{records:{[id]:{points,returns:1}}}},id).rank.name,name);
});
test('normalization is bounded, sparse and conservative about invalid proofs and projects',()=>{
 const raw={records:{[id]:{points:REGIONAL_RESEARCH_CAP+2,returns:2,survey:true,recover:true,outlooks:15,projects:3,lastOperation:9999999999},[biomes[1].id]:{points:'12',returns:-1,survey:1,recover:1,outlooks:999,projects:3},[biomes[2].id]:{points:2,returns:1,projects:3},unknown:{points:12}}},before=JSON.stringify(raw),r=normalizeRegionalResearch(raw);
 assert.equal(r.records[id].points,REGIONAL_RESEARCH_CAP);assert.equal(r.records[id].lastOperation,999999999);assert.equal(r.records[biomes[1].id],undefined);assert.equal(r.records[biomes[2].id].projects,0);assert.equal(r.records.unknown,undefined);assert.equal(JSON.stringify(raw),before);
});
test('only successful full ordinary returns earn standing and exact dispatched weather proof',()=>{
 for(const [extra,points] of [[{},2],[{modifierId:'none',typeId:'recover'},2],[{modifierId:'none',typeId:'hunt'},1]]){const s=collect(ready(enter(prepared(),extra))),r=regionalRecord(s,id);assert.equal(r.points,points);assert.equal(r.returns,1);assert.equal(r.outlooks,extra.modifierId?0:1);assert.equal(regionalRecord(s,biomes[1].id).points,0);}
 for(const mode of ['empty','partial','challenge']){let s=enter(prepared(),mode==='challenge'?{challengeId:'lone-tracker',modifierId:'predator-density',crew:['rex']}:{});s=mode==='partial'?node(s):mode==='challenge'?ready(s):s;s=collect(s);assert.equal(regionalRecord(s,id).points,0);assert.equal(regionalRecord(s,id).outlooks,0);}
});
test('capacity-held rewards and duplicate or old receipts never grant standing',()=>{
 const s=ready(enter(prepared())),blocked={...s,bones:Number.MAX_SAFE_INTEGER},before=JSON.stringify(blocked);assert.equal(extractOperation(blocked,s.operations.active.id).ok,false);assert.equal(JSON.stringify(blocked),before);
 const got=collect(s);assert.equal(extractOperation(got,s.operations.active.id).ok,false);assert.deepEqual(regionalReturnState(got,s.operations.active),got.regionalResearch);
});
test('all twenty regions credit their own exact weather profile and keep other regions unchanged',()=>{
 for(let i=0;i<biomes.length;i++){const s=collect(ready(enter(prepared(),{biomeId:biomes[i].id})));assert.equal(regionalRecord(s,biomes[i].id).outlooks,1<<(i%4));assert.equal(Object.keys(s.regionalResearch.records).length,1);}
});
test('research requires actual Survey, Recover, standing, four profiles and the cleared frontier',()=>{
 const s=accomplished(),r=regionalRecord(s,id);assert.equal(r.points,12);assert.equal(r.outlooks,15);assert.equal(r.survey,true);assert.equal(r.recover,true);
 for(const project of ['field-supplies','specimen-index'])assert.equal(reviewRegionalResearch(s,id,project).ok,true);
 for(const patch of [{points:5},{survey:false},{recover:false}]){const x=structuredClone(s);Object.assign(x.regionalResearch.records[id],patch);assert.equal(reviewRegionalResearch(x,id,'field-supplies').ok,false);}
 const x=structuredClone(s);x.regionalResearch.records[id].outlooks=7;assert.equal(reviewRegionalResearch(x,id,'specimen-index').ok,false);assert.equal(reviewRegionalResearch({...s,stage:1},biomes[1].id,'field-supplies').ok,false);assert.equal(reviewRegionalResearch(s,'unknown','field-supplies').ok,false);assert.equal(reviewRegionalResearch(s,id,'unknown').ok,false);
});
test('canonical project reviews spend exact Insight once and reject stale or forged reviews atomically',()=>{
 const s=accomplished(),p=reviewRegionalResearch(s,id,'field-supplies'),before=JSON.stringify(s),r=researchRegion(s,p);assert.equal(r.ok,true);assert.equal(r.save.researchArchive.insight,s.researchArchive.insight-5);assert.equal(regionalBenefits(r.save,id).supplyPermit,true);assert.equal(researchRegion(r.save,p).ok,false);assert.equal(JSON.stringify(s),before);
 for(const change of [x=>x.researchArchive.insight++,x=>x.regionalResearch.records[id].points++,x=>x.stage--]){const changed=structuredClone(s);change(changed);const snapshot=JSON.stringify(changed);assert.equal(researchRegion(changed,p).ok,false);assert.equal(JSON.stringify(changed),snapshot);}
 const fake=structuredClone(p);fake.review.cost=0;assert.equal(researchRegion(s,fake).ok,false);const poor={...s,researchArchive:{...s.researchArchive,insight:4}};assert.equal(reviewRegionalResearch(poor,id,'field-supplies').ok,false);
});
test('supply permits remove at most one weather item, preserve kits and never refund zero-cost weather',()=>{
 const s=buy(accomplished(),'field-supplies');for(let step=0;step<4;step++){s.regionalConditions.steps[id]=step;const r=plan(s,{supply:'survey'});assert.equal(r.ok,true,r.reason);const {weather,costs,researchBenefits}=r.review;assert.equal(costs.herbs,weather.herbs-researchBenefits.discount.herbs);assert.equal(costs.stones,1+weather.stones-researchBenefits.discount.stones);assert.ok(researchBenefits.discount.herbs+researchBenefits.discount.stones<=1);assert.ok(costs.herbs>=0&&costs.stones>=1);}
});
test('research affects only new weather quotes, keeps rare chance capped and is frozen during held jobs',()=>{
 const earned=accomplished(),plain=plan(earned,{modifierId:'none'}),held=enter(earned),snapshot=JSON.stringify(held.operations.active),funds=held.researchArchive.insight;
 let researched=buy(buy(held,'field-supplies'),'specimen-index');assert.equal(researched.researchArchive.insight,funds-13);assert.equal(JSON.stringify(researched.operations.active),snapshot);assert.equal(researched.operations.active.researchBenefits,undefined);
 researched=collect(ready(researched));for(let step=0;step<4;step++){researched.regionalConditions.steps[id]=step;const r=plan(researched,{typeId:'recover',supply:'survey'});assert.equal(r.ok,true);assert.ok(r.review.rareChance<=.42);assert.equal(r.review.researchBenefits.rareBonus,.02);}
 const ordinary=plan({...researched,operations:{...researched.operations,nextId:earned.operations.nextId},idle:earned.idle},{modifierId:'none'});assert.equal(ordinary.review.rareChance,plain.review.rareChance);assert.deepEqual(ordinary.review.costs,plain.review.costs);
});
test('schema 18 migration invents no standing and preserves old held jobs and source records',()=>{
 const old=ready(enter(prepared()));old.version=18;delete old.regionalResearch;old.operations.history=Array.from({length:20},(_,i)=>({id:'operation-'+i,cleared:3,total:3}));const before=JSON.stringify(old),loaded=restore(old,now);assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.deepEqual(loaded.regionalResearch,{version:1,records:{}});assert.deepEqual(loaded.operations.active,old.operations.active);assert.equal(JSON.stringify(old),before);assert.equal(regionalRecord(collect(loaded),id).points,2);
});
test('new research snapshots cannot alias live records or accept inconsistent held discounts',()=>{
 const s=buy(buy(accomplished(),'field-supplies'),'specimen-index'),p=plan(s),sent=dispatchOperation(s,p,now);assert.equal(sent.ok,true);const frozen=JSON.stringify(sent.save.operations.active);p.review.researchBenefits.discount.herbs=99;s.regionalResearch.records[id].projects=0;assert.equal(JSON.stringify(sent.save.operations.active),frozen);
 for(const change of [x=>x.researchBenefits.discount.herbs=99,x=>x.researchBenefits.rareBonus=1,x=>x.researchBenefits.biomeId='unknown',x=>x.researchBenefits.projects=4]){const held=structuredClone(sent.save);change(held.operations.active);const before=JSON.stringify(held);assert.equal(startOperationNode(held,held.operations.active.id).ok,false);assert.equal(extractOperation(held,held.operations.active.id).ok,false);assert.equal(JSON.stringify(held),before);}
});
test('regional research survives separate-process reload and clocks moving a year in either direction',()=>{
 const s=buy(buy(accomplished(),'field-supplies'),'specimen-index'),url=new URL('../src/game.js',import.meta.url).href;
 for(const offset of [-31536000000,31536000000]){const script=`import {readFileSync} from 'node:fs';import {restore} from ${JSON.stringify(url)};const s=restore(JSON.parse(readFileSync(0,'utf8')),${now+offset});process.stdout.write(JSON.stringify(s.regionalResearch));`;const p=spawnSync(process.execPath,['--input-type=module','-e',script],{input:JSON.stringify(s),encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.deepEqual(JSON.parse(p.stdout),s.regionalResearch);}
 assert.equal(validateCloudSave(s),null);assert.ok(Buffer.byteLength(JSON.stringify(s))<MAX_SAVE_BYTES);
});
