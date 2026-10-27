import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {newSave,restore,biomes,encounters,speciesForDino} from '../src/game.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {REGIONAL_IDS} from '../src/regionalConditionState.js';
import {FIELD_OPPORTUNITY_CAP,normalizeFieldOpportunities,fieldOpportunityStep} from '../src/fieldOpportunityState.js';
import {FIELD_OPPORTUNITIES,fieldOpportunity,fieldOpportunityCandidates} from '../src/fieldOpportunities.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {regionalRecord} from '../src/regionalResearchState.js';
import {validateCloudSave} from '../../server/account-core.mjs';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {preparedBalanceSave,campaignPreparation,seededRandom} from '../scripts/lib/endgame-balance.mjs';
import {startOperationEncounter} from '../src/operationsController.js';
const now=1793073600000,id=biomes[0].id,context={biomes,encounters};
const prepared=()=>{const s=newSave(now);s.stage=4501;s.idle.herbs=100;s.idle.stones=100;s.researchArchive={insight:100,projects:{biology:3,logistics:3,craftsmanship:3,'guardian-studies':3,'ancient-studies':3}};s.regionalResearch={version:1,records:Object.fromEntries(REGIONAL_IDS.map(id=>[id,{points:2,returns:1,survey:true,recover:false,outlooks:0,projects:0,lastOperation:0}]))};return s;};
const plan=(s,extra={})=>operationReview(s,{typeId:'survey',biomeId:id,modifierId:'regional-opportunity',supply:'none',crew:['rex','tri','raptor'],...extra},context);
const enter=(s=prepared(),extra={})=>{const r=dispatchOperation(s,plan(s,extra),now);assert.equal(r.ok,true,r.reason);return r.save;};
const node=(s,victory=true)=>{const r=startOperationNode(s,s.operations.active.id);assert.equal(r.ok,true,r.reason);return resolveOperationNode(r.save,s.operations.active.id,victory).save;};
const ready=s=>{while(s.operations.active.status==='active')s=node(s);return s;};
const collect=s=>{const r=extractOperation(s,s.operations.active.id);assert.equal(r.ok,true,r.reason);return r;};
test('all twenty regions have four fixed opportunities and prospective forecasts without clocks',()=>{
 const s=prepared(),before=JSON.stringify(s);assert.deepEqual(REGIONAL_IDS,biomes.map(b=>b.id));for(const b of biomes){const rows=Array.from({length:4},(_,i)=>fieldOpportunity(s,b.id,i,context));assert.equal(new Set(rows.map(r=>r.kind)).size,4);assert.ok(rows.every(r=>r.power<=1.12&&r.bonus.herbs+r.bonus.stones<=2));}
 assert.equal(fieldOpportunity(s,'unknown',0,context),null);assert.equal(fieldOpportunity(s,id,4,context),null);assert.equal(JSON.stringify(s),before);
});
test('frozen W39 standard, researched weather and Challenge quotes remain exactly unchanged',()=>{
 const fixture=JSON.parse(readFileSync(new URL('./fixtures/w39-operation-quotes.json',import.meta.url),'utf8'));
 for(const row of fixture.rows){const s={...newSave(fixture.now),...fixture.overrides},r=operationReview(s,row.config,context);assert.equal(r.ok,true,r.reason);assert.deepEqual(r.review,row.review);}
});
test('opportunity counters normalize conservatively without changing their source',()=>{
 const raw={steps:{[id]:FIELD_OPPORTUNITY_CAP+1,[biomes[1].id]:'2',[biomes[2].id]:-1,[biomes[3].id]:1.5,unknown:20}},before=JSON.stringify(raw);assert.deepEqual(normalizeFieldOpportunities(raw),{version:1,steps:{[id]:FIELD_OPPORTUNITY_CAP}});assert.equal(JSON.stringify(raw),before);assert.deepEqual(normalizeFieldOpportunities(null),{version:1,steps:{}});
});
test('frontier and Field Scout gates are enforced and opportunity types cannot be forged or stacked',()=>{
 const s=prepared();delete s.regionalResearch;assert.equal(plan(s).ok,false);const q=prepared();q.stage=1;assert.equal(plan(q,{biomeId:biomes[1].id}).ok,false);assert.equal(plan(q).ok,true);assert.equal(plan(q,{challengeId:'lone-tracker',crew:['rex']}).ok,false);
 for(let step=0;step<4;step++){q.fieldOpportunities.steps[id]=step;const p=plan(q,{typeId:'ancient-trail'});assert.equal(p.ok,true,p.reason);assert.equal(p.review.type.id,FIELD_OPPORTUNITIES[step].typeId);assert.equal(p.review.weather,null);assert.equal(p.review.researchBenefits,null);assert.ok(p.review.rareChance<=.42);}
});
test('empty, partial and failed returns cannot reroll targets, encounters, Bones or fossils',()=>{
 for(const mode of ['empty','partial','failed']){const s=prepared(),original=plan(s);let run=enter(s);if(mode==='partial')run=node(run);if(mode==='failed')run=node(run,false);const back=collect(run).save,next=plan(back);assert.notEqual(next.review.token,original.review.token);assert.deepEqual(next.review.nodes,original.review.nodes);assert.deepEqual(next.review.fieldOpportunity,original.review.fieldOpportunity);assert.equal(fieldOpportunityStep(back,id),0);assert.equal(regionalRecord(back,id).points,2);}
});
test('all regional migration targets are legal and Predator Pressure never invents an uncleared Guardian',()=>{
 const s=prepared();for(let index=0;index<biomes.length;index++)for(let phase=0;phase<4;phase++){const b=biomes[index],step=(phase-index%4+4)%4;s.fieldOpportunities.steps[b.id]=step;s.stage=(index+1)*50;const r=plan(s,{biomeId:b.id});assert.equal(r.ok,true,r.reason);const o=r.review.fieldOpportunity,pool=fieldOpportunityCandidates(o,context);assert.ok(pool.length>0);assert.ok(pool.every(e=>!(e.boss||e.finalGuardian)||e.global<s.stage));assert.ok(r.review.nodes.every(n=>pool.some(e=>e.global===n.encounter.global)));if(o.kind==='migration')assert.ok(r.review.nodes.every(n=>n.encounter.creature===o.targetCreature));if(o.kind==='predator-pressure')assert.equal(r.review.nodes[2].encounter.global,[...pool].sort((a,b)=>b.power-a.power||b.global-a.global)[0].global);}
});
test('new Compy opportunities use the real Compsognathus identity without changing legacy routes',()=>{
 const s=prepared();s.stage=1;s.fieldOpportunities.steps[id]=2;const r=plan(s);assert.equal(r.ok,true);assert.equal(r.review.fieldOpportunity.targetCreature,'comps');assert.equal(speciesForDino({id:'comps'}).species,'Compsognathus');assert.ok(r.review.nodes.every(n=>n.encounter.enemy==='Wild Compys'&&n.encounter.creature==='comps'&&n.fossil.speciesId==='comps'));assert.equal(encounters[0].creature,'raptor');assert.equal(plan(s,{modifierId:'none'}).review.nodes[0].encounter.creature,'raptor');
});
test('canonical dispatch rejects tampered opportunities and deep-copies all held terms',()=>{
 const s=prepared(),p=plan(s),before=JSON.stringify(s);for(const edit of [r=>r.fieldOpportunity.step++,r=>r.fieldOpportunity.bonus.stones=999,r=>r.fieldOpportunity.targetCreature='fake',r=>r.fieldOpportunity.targetGlobal=10000,r=>r.costs.stones=0,r=>r.nodes[0].bones=999999,r=>r.snapshot.party[0].atk=999999]){const changed=structuredClone(p);edit(changed.review);assert.equal(dispatchOperation(s,changed,now).ok,false);assert.equal(JSON.stringify(s),before);}
 const sent=dispatchOperation(s,p,now).save,frozen=JSON.stringify(sent.operations.active);p.review.fieldOpportunity.bonus.stones=999;s.dinos[0].talents.ferocity=5;assert.equal(JSON.stringify(sent.operations.active),frozen);
});
test('only full collection pays frozen materials and advances one opportunity exactly once',()=>{
 const s=prepared(),run=ready(enter(s)),held=run.operations.active,got=collect(run);assert.equal(run.idle.stones,99);assert.equal(got.save.idle.stones,101);assert.equal(got.save.idle.herbs,100);assert.deepEqual(got.rewards.materials,{herbs:0,stones:2});assert.equal(got.rewards.opportunityCompleted,true);assert.equal(fieldOpportunityStep(got.save,id),1);assert.equal(fieldOpportunityStep(got.save,biomes[1].id),0);assert.equal(got.save.regionalConditions.steps[id]||0,0);assert.equal(regionalRecord(got.save,id).points,4);assert.equal(regionalRecord(got.save,id).outlooks,0);assert.equal(extractOperation(got.save,held.id).ok,false);
 for(const mode of ['empty','partial','failed']){let r=enter();if(mode==='partial')r=node(r);if(mode==='failed')r=node(r,false);const back=collect(r);assert.deepEqual(back.rewards.materials,{herbs:0,stones:0});assert.equal(back.save.idle.stones,99);assert.equal(back.rewards.opportunityCompleted,false);assert.equal(fieldOpportunityStep(back.save,id),0);}
});
test('stale, missing, malformed, overflowing or inconsistent returns hold every reward atomically',()=>{
 const source=ready(enter());for(const edit of [s=>s.fieldOpportunities.steps[id]=1,s=>delete s.operations.active.fieldOpportunity,s=>s.operations.active.rareChance=Infinity,s=>s.operations.active.status='active',s=>s.operations.active.fieldOpportunity.kind='fake',s=>s.operations.active.fieldOpportunity.bonus.stones=99,s=>s.operations.active.nodes[0].encounter.creature='fake',s=>s.operations.active.cargo[0].bones++,s=>s.idle.stones=Number.MAX_SAFE_INTEGER,s=>s.idle.herbs=Infinity,s=>s.idle.stones=NaN,s=>s.bones=Number.MAX_SAFE_INTEGER,s=>s.researchArchive.insight=999999]){const s=structuredClone(source);edit(s);const before=JSON.stringify(s);assert.equal(extractOperation(s,s.operations.active.id).ok,false);assert.equal(JSON.stringify(s),before);}
});
test('weather research does not discount or boost opportunities and ordinary jobs receive no bonus',()=>{
 const s=prepared(),original=plan(s);s.regionalResearch.records[id]={points:12,returns:6,survey:true,recover:true,outlooks:15,projects:3,lastOperation:0};const researched=plan(s);assert.deepEqual(researched.review.costs,original.review.costs);assert.equal(researched.review.rareChance,original.review.rareChance);assert.equal(researched.review.researchBenefits,null);
 const standard=ready(enter(s,{modifierId:'none'})),back=collect(standard);assert.equal(back.rewards.materials,undefined);assert.equal(fieldOpportunityStep(back.save,id),0);assert.equal(back.save.idle.stones,s.idle.stones);
});
test('schema 19 held jobs migrate unchanged, without inventing opportunity history or rewards',()=>{
 for(const modifierId of ['none','regional-weather']){const old=ready(enter(prepared(),{modifierId}));old.version=19;delete old.fieldOpportunities;const before=JSON.stringify(old),loaded=restore(old,now);assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.deepEqual(loaded.fieldOpportunities,{version:1,steps:{}});assert.deepEqual(loaded.operations.active,old.operations.active);assert.deepEqual(loaded.inventory,old.inventory);assert.equal(JSON.stringify(old),before);assert.equal(collect(loaded).rewards.materials,undefined);assert.equal(validateCloudSave(loaded),null);}
});
test('an interrupted process cannot advance or reroll its opportunity on recovery',()=>{
 const s=prepared(),original=plan(s),sent=enter(s),started=startOperationNode(sent,sent.operations.active.id).save,reloaded=restore(JSON.parse(JSON.stringify(started)),now+10000);assert.equal(reloaded.operations.active.status,'interrupted');assert.equal(reloaded.operations.active.nodeStarted,false);const back=collect(reloaded);assert.equal(back.rewards.opportunityCompleted,false);assert.deepEqual(back.rewards.materials,{herbs:0,stones:0});assert.equal(fieldOpportunityStep(back.save,id),0);assert.deepEqual(plan(back.save).review.nodes,original.review.nodes);
});
test('separate-process reload with clocks moved a year preserves a held opportunity and its collection',()=>{
 const s=ready(enter()),game=new URL('../src/game.js',import.meta.url).href,ops=new URL('../src/expeditionOperations.js',import.meta.url).href;let baseline;
 for(const offset of [-31536000000,31536000000]){const script=`import {readFileSync} from 'node:fs';import {restore} from ${JSON.stringify(game)};import {extractOperation} from ${JSON.stringify(ops)};const s=restore(JSON.parse(readFileSync(0,'utf8')),${now+offset});const r=extractOperation(s,s.operations.active.id);process.stdout.write(JSON.stringify({held:s.operations.active,result:r.ok,rewards:r.rewards,state:r.save.fieldOpportunities,stocks:r.save.idle,bones:r.save.bones,standing:r.save.regionalResearch}));`;const p=spawnSync(process.execPath,['--input-type=module','-e',script],{input:JSON.stringify(s),encoding:'utf8'});assert.equal(p.status,0,p.stderr);const actual=JSON.parse(p.stdout);assert.equal(actual.result,true);if(baseline)assert.deepEqual(actual,baseline);baseline=actual;}
});
test('loader races reject changed opportunity terms even if the old token and node remain',async()=>{
 const s=enter(),lock={current:false};let current=s,message='';
 await startOperationEncounter({id:s.operations.active.id,save:s,readSave:()=>current,combat:null,battleStartLock:lock,setBattlePreparing:()=>{},setSave:()=>assert.fail('No stale write'),setCombat:()=>assert.fail('No stale fight'),setPaused:()=>{},showMessage:value=>message=value,loadCombatEngine:async()=>{current=structuredClone(s);current.fieldOpportunities.steps[id]=4;current.operations.active.fieldOpportunity.step=4;return {createBattle};}});
 assert.match(message,/changed/);assert.equal(lock.current,false);
});
test('all twenty regions and all four opportunities resolve actual combat and atomic full collection',()=>{
 const base=campaignPreparation(preparedBalanceSave({stage:10001}));
 for(const biome of biomes)for(let step=0;step<4;step++)for(let seed=1;seed<=3;seed++){
  let s={...prepared(),...base,idle:{...base.idle,herbs:100,stones:100},regionalResearch:prepared().regionalResearch,fieldOpportunities:{version:1,steps:{[biome.id]:step}}};s=enter(s,{biomeId:biome.id,crew:base.formation});const random=seededRandom(Math.imul(seed,0x9e3779b1)>>>0),kind=s.operations.active.fieldOpportunity.kind;
  for(let n=0;n<3;n++){const run=s.operations.active,started=startOperationNode(s,run.id);assert.equal(started.ok,true,started.reason);let battle=createBattle(started.encounter,started.snapshot.party,started.snapshot.save);while(!battle.ended&&battle.turn<120)battle=advanceBattle(battle,started.encounter,random);assert.equal(battle.victory,true,biome.id+'/'+kind+'/'+seed);s=resolveOperationNode(started.save,run.id,true,n,run.token).save;}
  const r=collect(s);assert.equal(r.rewards.opportunityCompleted,true);assert.equal(fieldOpportunityStep(r.save,biome.id),step+1);assert.equal(r.save.operations.active,null);
 }
});
