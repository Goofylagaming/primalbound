import {dispatchMission,quoteMission,SANCTUARY_MISSIONS} from '../src/sanctuaryMissions.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore,biomes,encounters,species} from '../src/game.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {FOSSIL_RECOVERY_SPECIES,reviewFossilRecovery} from '../src/fossilRecovery.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation,researchProject} from '../src/expeditionOperations.js';
import {ancientRequirements,ancientFossilCount,ANCIENT_HUNTS} from '../src/ancientHunts.js';
import {selectGatheringActivity,collectGathering} from '../src/campSkills.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {campaignSweepFixture} from '../scripts/lib/campaign-sweep.mjs';
import {seededRandom} from '../scripts/lib/endgame-balance.mjs';
import {startOperationEncounter} from '../src/operationsController.js';
const now=1793105000000,context={biomes,encounters},region=biomes[0].id;
const prepared=()=>{const s=newSave(now);s.stage=10001;s.idle.stones=100;s.idle.herbs=100;s.researchArchive={insight:0,projects:{biology:1}};return s;};
test('Fossil Spotlight boosts targeted digs and locks the reviewed odds at dispatch',()=>{
 const save=prepared(),start=Date.UTC(2026,10,6,14),end=start+2*86400000;
 const config={modifierId:'fossil-recovery',fossilSpeciesId:'brachio',biomeId:region,crew:save.active};
 const ordinary=operationReview(save,config,{...context,now:start-1});
 const spotlight=operationReview(save,config,{...context,now:start});
 assert.ok(spotlight.ok,spotlight.reason);
 assert.equal(spotlight.review.rareChance,Math.min(.42,ordinary.review.rareChance+.10));
 assert.equal(dispatchOperation(save,spotlight,end).ok,false);
 const result=dispatchOperation(save,spotlight,start);
 assert.ok(result.ok,result.reason);
 const held=restore(JSON.parse(JSON.stringify(result.save)),end).operations.active;
 assert.equal(held.rareChance,spotlight.review.rareChance);
 assert.deepEqual(held.nodes.map(node=>node.fossil),spotlight.review.nodes.map(node=>node.fossil));
});
const plan=(s,extra={})=>operationReview(s,{typeId:'survey',modifierId:'fossil-recovery',fossilSpeciesId:'brachio',supply:'none',biomeId:region,crew:s.active,...extra},context);
const enter=(s=prepared(),extra={})=>{const r=dispatchOperation(s,plan(s,extra),now);assert.equal(r.ok,true,r.reason);return r.save;};
const node=(s,victory=true)=>{const run=s.operations.active,r=startOperationNode(s,run.id);assert.equal(r.ok,true,r.reason);const next=resolveOperationNode(r.save,run.id,victory,run.cleared,run.token);assert.equal(next.ok,true,next.reason);return next.save;};
const ready=s=>{for(let n=0;n<3;n++)s=node(s);return s;};
const collect=s=>{const r=extractOperation(s,s.operations.active.id);assert.equal(r.ok,true,r.reason);return r;};

test('all 166 natural species have stage-gated targets; hybrids, offspring and unknown IDs are excluded',()=>{
 assert.equal(FOSSIL_RECOVERY_SPECIES.length,166);assert.equal(new Set(FOSSIL_RECOVERY_SPECIES.map(s=>s.id)).size,166);
 for(const target of FOSSIL_RECOVERY_SPECIES){const s=prepared();s.stage=target.unlock;assert.equal(reviewFossilRecovery(s,target.id,region).ok,false);s.stage=target.unlock+1;const r=plan(s,{fossilSpeciesId:target.id});assert.equal(r.ok,true,r.reason);assert.ok(r.review.nodes.every(n=>n.fossil.speciesId===target.id));assert.equal(r.review.type.id,'recover');}
 for(const id of ['hybrid-twin-rex','bred-123','__proto__','unknown'])assert.equal(plan(prepared(),{fossilSpeciesId:id}).ok,false);
});
test('Biology, cleared frontier, materials, crew and mode gates hold before any mutation',()=>{
 for(const edit of [s=>s.researchArchive.projects.biology=0,s=>s.idle.stones=0,s=>s.idle.stones=NaN,s=>s.idle.herbs=Infinity,s=>s.stage=1,s=>s.stage=10002]){const s=prepared();edit(s);const before=JSON.stringify(s);assert.equal(plan(s).ok,false);assert.equal(JSON.stringify(s),before);}
 for(const extra of [{crew:['rex','rex']},{crew:['unowned']},{biomeId:'unknown'},{challengeId:'lone-tracker',crew:['rex']}])assert.equal(plan(prepared(),extra).ok,false);
 const s=prepared();s.active=['tri','raptor'];s.formation=[...s.active];const mission=quoteMission(s,SANCTUARY_MISSIONS[0].id,['rex'],species,now);const away=dispatchMission(s,SANCTUARY_MISSIONS[0].id,['rex'],mission.token,species,now);assert.equal(away.ok,true,away.reason);assert.equal(plan(away.save,{crew:['rex']}).ok,false);
});
test('new quotes reserve one extra Stone and retain Recover chance/cost rules without weather stacking',()=>{
 const s=prepared(),base=plan(s,{modifierId:'none',typeId:'recover'}),dig=plan(s);assert.equal(dig.review.costs.stones,1);assert.equal(dig.review.baseMin,Math.round((18+Math.sqrt(s.stage)*2)*.96*.9));assert.equal(dig.review.rareChance,base.review.rareChance);assert.equal(dig.review.weather,null);assert.equal(dig.review.researchBenefits,null);assert.equal(dig.review.fieldOpportunity,undefined);assert.equal(plan(s,{supply:'survey'}).review.costs.stones,3);
 s.researchArchive.projects={biology:3,craftsmanship:3};assert.equal(plan(s,{supply:'survey'}).review.rareChance,.42);assert.equal(plan(s,{supply:'survey'}).review.costs.stones,2);
});
test('all twenty regions use legal local defenders and the selected recovered species',()=>{
 const s=prepared();for(const b of biomes){const r=plan(s,{biomeId:b.id,fossilSpeciesId:'ark-mammoth'});assert.equal(r.ok,true,r.reason);assert.ok(r.review.nodes.every(n=>n.encounter.biome===biomes.indexOf(b)&&n.fossil.speciesId==='ark-mammoth'));}
 const low=prepared();low.stage=10;const r=plan(low,{fossilSpeciesId:'rex'});assert.equal(r.ok,true);assert.ok(r.review.nodes.every(n=>!(n.encounter.boss||n.encounter.finalGuardian)||n.encounter.global<low.stage));
});
test('canonical dispatch rejects stale/forged targets, finds and costs and detaches all held snapshots',()=>{
 const s=prepared(),q=plan(s),before=JSON.stringify(s);for(const edit of [r=>r.review.fossilRecovery.speciesId='rex',r=>r.review.nodes[0].fossil.speciesId='rex',r=>r.review.costs.stones=0,r=>r.review.fossilRecovery.manifest='fake']){const changed=structuredClone(q);edit(changed);assert.equal(dispatchOperation(s,changed,now).ok,false);assert.equal(JSON.stringify(s),before);}
 const run=dispatchOperation(s,q,now).save,frozen=JSON.stringify(run.operations.active);q.review.snapshot.party[0].level=99;q.review.nodes[0].fossil.piece='limb';assert.equal(JSON.stringify(run.operations.active),frozen);assert.equal(run.idle.stones,99);
 s.stage--;assert.equal(dispatchOperation(s,plan(prepared()),now).ok,false);
});
test('full, partial, empty and failed returns credit only actual cleared finds once',()=>{
 for(const count of [0,1,3]){let s=enter();for(let n=0;n<count;n++)s=node(s);if(count===1)s=node(s,false);const op=s.operations.active,r=collect(s);assert.equal(r.rewards.fossils,count);assert.equal(r.save.idle.stones,99);assert.equal(r.save.regionalConditions.steps[region]||0,0);assert.equal(r.save.fieldOpportunities.steps[region]||0,0);assert.equal(extractOperation(r.save,op.id).ok,false);assert.equal(r.save.companionChronicle.records.rex?.routes||0,count===3?1:0);assert.ok(Object.keys(r.save.researchArchive.fossils||{}).every(id=>id==='brachio'));}
});
test('missing or corrupted frozen terms and all reward overflows hold the entire return',()=>{
 const original=ready(enter());for(const edit of [s=>delete s.operations.active.fossilRecovery,s=>{delete s.operations.active.fossilRecovery;s.operations.active.modifierId='none';},s=>s.operations.active.fossilRecovery.unlock++,s=>s.operations.active.nodes[0].encounter.power++,s=>s.operations.active.nodes[0].bones++,s=>s.operations.active.snapshot.party[0].level++,s=>s.operations.active.rareChance=NaN,s=>s.operations.active.cargo[0].fossil.piece='bad',s=>s.bones=Number.MAX_SAFE_INTEGER,s=>s.researchArchive.insight=999999,s=>{const p=s.operations.active.cargo[0].fossil.piece;s.researchArchive.fossils={brachio:{[p]:Number.MAX_SAFE_INTEGER}};},s=>s.researchArchive.fossilCount=999999999]){const s=structuredClone(original);edit(s);const before=JSON.stringify(s);assert.equal(extractOperation(s,s.operations.active.id).ok,false);assert.equal(JSON.stringify(s),before);}
});
test('malformed held finds reject node start, result and collection without throwing or mutating',()=>{
 const original=node(enter());for(const edit of [s=>s.operations.active.cargo[0]=null,s=>s.operations.active.cargo[0].fossil=null,s=>s.operations.active.nodes[0]=null])for(const action of ['start','resolve','collect']){const s=structuredClone(original),id=s.operations.active.id;if(action==='resolve')s.operations.active.nodeStarted=true;edit(s);const before=JSON.stringify(s);let result;assert.doesNotThrow(()=>{result=action==='start'?startOperationNode(s,id):action==='resolve'?resolveOperationNode(s,id,true,1,s.operations.active.token):extractOperation(s,id);});assert.equal(result.ok,false);assert.equal(JSON.stringify(s),before);}
});

test('later research, frontier and enemy tuning cannot reprice sealed old finds',()=>{
 const s=ready(enter()),expected=collect(s);s.stage=9999;s.researchArchive.projects={biology:3,craftsmanship:3};const source=encounters[s.operations.active.nodes[0].encounter.global-1],power=source.power;try{source.power*=2;const r=collect(s);assert.deepEqual(r.rewards,expected.rewards);assert.deepEqual(r.save.researchArchive.fossils,expected.save.researchArchive.fossils);}finally{source.power=power;}
});
test('schema 21 migration preserves older held jobs and never invents targeted rewards',()=>{
 const s=prepared();s.version=21;const r=dispatchOperation(s,plan(s,{modifierId:'none',typeId:'recover'}),now);assert.equal(r.ok,true);const before=JSON.stringify(r.save),loaded=restore(JSON.parse(before),now);assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.equal(JSON.stringify(r.save),before);assert.deepEqual(loaded.operations.active,r.save.operations.active);assert.equal(loaded.operations.active.fossilRecovery,undefined);assert.equal(collect(ready(loaded)).rewards.fossils,3);
});
test('interrupted and separate-process year-forward/backward reloads keep exact frozen finds',()=>{
 const s=ready(enter());let baseline;for(const offset of [-31536000000,31536000000]){const code=`import{readFileSync}from'node:fs';import{restore}from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};import{extractOperation}from ${JSON.stringify(new URL('../src/expeditionOperations.js',import.meta.url).href)};const s=restore(JSON.parse(readFileSync(0,'utf8')),${now+offset});const r=extractOperation(s,s.operations.active.id);process.stdout.write(JSON.stringify({ok:r.ok,rewards:r.rewards,fossils:r.save?.researchArchive.fossils,meta:s.operations.active.fossilRecovery}));`;const p=spawnSync(process.execPath,['--input-type=module','-e',code],{input:JSON.stringify(s),encoding:'utf8'});assert.equal(p.status,0,p.stderr);const result=JSON.parse(p.stdout);assert.equal(result.ok,true);if(baseline)assert.deepEqual(result,baseline);baseline=result;}
 const initial=enter(),started=startOperationNode(initial,initial.operations.active.id).save,reloaded=restore(JSON.parse(JSON.stringify(started)),now);assert.equal(reloaded.operations.active.status,'interrupted');assert.equal(collect(reloaded).rewards.fossils,0);
});
test('target changes while the combat engine loads reject the stale node',async()=>{
 const s=enter();let current=s,message='';const lock={current:false};await startOperationEncounter({id:s.operations.active.id,save:s,readSave:()=>current,combat:null,battleStartLock:lock,setBattlePreparing:()=>{},setSave:()=>assert.fail('stale write'),setCombat:()=>assert.fail('stale battle'),setPaused:()=>{},showMessage:t=>message=t,loadCombatEngine:async()=>{current=structuredClone(s);current.operations.active.fossilRecovery.speciesId='rex';return {createBattle};}});assert.match(message,/changed/);assert.equal(lock.current,false);
});

test('real recover battles and collections earn the fragments for both late Ancient gates',t=>{
 for(const frontier of [6501,9001]){
  let s=campaignSweepFixture(frontier).save,clock=now;s.researchArchive={insight:0,projects:{},fossils:{},fossilCount:0};s.operations={nextId:1,active:null,history:[],primeTerritoryAncientTrailClears:0};s.idle={...s.idle,job:'fossils',herbs:0,stones:0,last:clock};const random=seededRandom(frontier);
  function route(extra){const q=plan(s,{crew:s.formation,...extra}),d=dispatchOperation(s,q,clock);assert.equal(d.ok,true,d.reason);s=d.save;for(let index=0;index<s.operations.active.nodes.length;index++){const run=s.operations.active,n=startOperationNode(s,run.id);assert.equal(n.ok,true,n.reason);let battle=createBattle(n.encounter,n.snapshot.party,n.snapshot.save);while(!battle.ended&&battle.turn<120)battle=advanceBattle(battle,n.encounter,random);assert.equal(battle.victory,true,'frontier '+frontier+' '+n.encounter.enemy);s=resolveOperationNode(n.save,run.id,true,index,run.token).save;}s=collect(s).save;}
  for(let i=0;(s.researchArchive.insight||0)<5&&i<10;i++)route({modifierId:'none',typeId:'recover'});const researched=researchProject(s,'biology');assert.equal(researched.ok,true,researched.reason);s=researched.save;
  const assigned=selectGatheringActivity(s,'stone-ridge',clock);assert.equal(assigned.ok,true,assigned.reason);s=assigned.save;clock+=8*3600000;const gathered=collectGathering(s,clock);assert.equal(gathered.ok,true);s=gathered.save;assert.ok(s.idle.stones>=100);
  let digs=0;const targets=FOSSIL_RECOVERY_SPECIES.filter(t=>t.unlock<frontier).slice(0,15);for(const target of targets)for(let attempt=0;attempt<50&&!['skull','vertebra','limb','rare-specimen'].every(p=>s.researchArchive.fossils?.[target.id]?.[p]>0);attempt++){route({fossilSpeciesId:target.id});digs++;}
  assert.ok(ancientFossilCount(s)>=60,'all fragments must come from actual returned cargo');const hunt=ANCIENT_HUNTS.find(h=>h.id===(frontier===6501?'pale-thunderer':'riftback-sovereign'));for(let level=0;level<hunt.research;level++){const r=researchProject(s,'ancient-studies');assert.equal(r.ok,true,r.reason);s=r.save;}route({modifierId:'none',typeId:'recover',biomeId:hunt.biomeId});route({modifierId:'none',typeId:'ancient-trail',biomeId:hunt.biomeId});assert.equal(ancientRequirements(s,hunt.id).ok,true,ancientRequirements(s,hunt.id).reason);assert.ok(digs>0&&s.idle.stones<gathered.save.idle.stones);t.diagnostic(JSON.stringify({frontier,digs,uniqueFragments:ancientFossilCount(s),hunt:hunt.id,allRequirements:true,insightRemaining:s.researchArchive.insight}));
 }
});
