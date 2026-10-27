import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync,mkdtempSync,unlinkSync,rmdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {spawnSync} from 'node:child_process';
import {newSave,restore,biomes,encounters} from '../src/game.js';
import {REGIONAL_IDS,REGIONAL_STEP_CAP,normalizeRegionalConditions,regionalStep} from '../src/regionalConditionState.js';
import {regionalOutlook,regionalModifier} from '../src/regionalConditions.js';
import {operationReview,operationRareChance,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {resolveJournalDestination} from '../src/expeditionJournal.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {preparedBalanceSave,campaignPreparation,seededRandom} from '../scripts/lib/endgame-balance.mjs';
import {startOperationEncounter,finishOperationBattle} from '../src/operationsController.js';
import {createDeviceBackup,inspectSaveImport} from '../src/saveTransfer.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=1793073600000,context={biomes,encounters};
const prepared=()=>{const s=newSave(now);s.stage=4501;s.idle.herbs=100;s.idle.stones=100;s.researchArchive={projects:{biology:3,logistics:3,craftsmanship:3,'guardian-studies':3,'ancient-studies':3}};return s;};
const config=(extra={})=>({typeId:'survey',biomeId:biomes[0].id,modifierId:'regional-weather',supply:'none',crew:['rex','tri','raptor'],...extra});
const plan=(s,extra={})=>operationReview(s,config(extra),context);
const enter=(s=prepared(),extra={})=>{const r=dispatchOperation(s,plan(s,extra),now);assert.equal(r.ok,true,r.reason);return r.save;};
const clearNode=s=>{const id=s.operations.active.id,started=startOperationNode(s,id);assert.equal(started.ok,true);return resolveOperationNode(started.save,id,true).save;};
const ready=s=>{while(s.operations.active.status==='active')s=clearNode(s);return s;};
test('all twenty regions have four named bounded outlooks and a forecast independent of time',()=>{
 assert.deepEqual(REGIONAL_IDS,biomes.map(b=>b.id));const s=prepared(),before=JSON.stringify(s);
 for(const biome of biomes){const forecasts=Array.from({length:4},(_,offset)=>regionalOutlook(s,biome.id,offset));assert.equal(new Set(forecasts.map(f=>f.profileId)).size,4);assert.equal(new Set(forecasts.map(f=>f.name)).size,4);assert.ok(forecasts.every(f=>f.name&&f.power<=1.18&&f.reward<=1.12));}
 assert.equal(regionalOutlook(s,'unknown'),null);assert.equal(regionalOutlook(s,biomes[0].id,4),null);assert.equal(JSON.stringify(s),before);
});
test('state normalization is sparse, bounded and rejects malformed counters and unknown regions',()=>{
 const raw={steps:{[biomes[0].id]:REGIONAL_STEP_CAP+1,[biomes[1].id]:'2',[biomes[2].id]:-1,[biomes[3].id]:NaN,[biomes[4].id]:1.5,unknown:20}};
 assert.deepEqual(normalizeRegionalConditions(raw),{version:1,steps:{[biomes[0].id]:REGIONAL_STEP_CAP}});assert.deepEqual(normalizeRegionalConditions(null),{version:1,steps:{}});
});
test('verified W37 standard and Challenge quotes retain their exact seeds, costs and cargo',()=>{
 const fixtures=JSON.parse(readFileSync(new URL('./fixtures/w37-operation-quotes.json',import.meta.url),'utf8')),s=prepared();
 for(const row of fixtures.rows){const result=operationReview(s,row.config,context);assert.equal(result.ok,true,result.reason);const r=result.review;assert.equal(r.token,row.token);assert.deepEqual(r.costs,row.costs);assert.deepEqual(r.nodes.map(n=>({bones:n.bones,fossil:n.fossil,global:n.encounter.global,power:n.encounter.power,creature:n.encounter.creature,enemy:n.encounter.enemy})),row.nodes);assert.equal(r.weather,null);}
});
test('regional profiles replace manual conditions, preserve caps and never stack with Challenges',()=>{
 const s=prepared(),effects=[[1,1,0],[1.08,.92,.10],[1.10,1.08,-.04],[1.18,1.12,.04]];for(let step=0;step<4;step++){s.regionalConditions={version:1,steps:{[biomes[0].id]:step}};const result=plan(s);assert.equal(result.ok,true,result.reason);const {modifier,weather}=result.review;assert.equal(modifier.id,'regional-weather');assert.equal(weather.step,step);assert.deepEqual([modifier.power,modifier.reward,modifier.rareBonus],effects[step]);assert.ok(result.review.nodes.every(n=>n.bones>0&&n.encounter.power>0));}
 assert.equal(plan(s,{challengeId:'lone-tracker',crew:['rex']}).ok,false);
});
test('dispatch rejects tampered costs, rewards, conditions, snapshots and encounters without spending',()=>{
 const s=prepared(),p=plan(s),before=JSON.stringify(s);
 const edits=[r=>r.costs.herbs=999,r=>r.nodes[0].bones*=100,r=>r.nodes[0].fossil.piece=r.nodes[0].fossil.piece==='rare-specimen'?'skull':'rare-specimen',r=>r.nodes[0].encounter.power=1,r=>r.snapshot.party[0].atk=999999,r=>r.weather.step++,r=>r.modifier.reward=100];
 for(const edit of edits){const changed=structuredClone(p);edit(changed.review);assert.equal(dispatchOperation(s,changed,now).ok,false);assert.equal(JSON.stringify(s),before);}
});
test('dispatch rejects stale regional counters and deep-copies held run data',()=>{
 const s=prepared(),p=plan(s),stale={...s,regionalConditions:{version:1,steps:{[biomes[0].id]:1}}};assert.equal(dispatchOperation(stale,p,now).ok,false);
 const sent=dispatchOperation(s,p,now);assert.equal(sent.ok,true);const frozen=JSON.stringify(sent.save.operations.active),owned=JSON.stringify(sent.save.dinos);p.review.nodes[0].bones=999999;p.review.snapshot.party[0].mutations.push('iron-hide');assert.equal(JSON.stringify(sent.save.dinos),owned);s.dinos[0].talents.ferocity=5;assert.equal(JSON.stringify(sent.save.operations.active),frozen);
});
test('full weather extraction advances only its region once, after successful collection',()=>{
 const s=ready(enter()),id=s.operations.active.id,current=regionalOutlook(s,biomes[0].id);assert.equal(current.step,0);const collected=extractOperation(s,id);assert.equal(collected.ok,true,collected.reason);assert.equal(regionalStep(collected.save,biomes[0].id),1);assert.equal(regionalStep(collected.save,biomes[1].id),0);assert.equal(collected.save.ancientHunts.records['moss-crowned-colossus'].surveyed,true);assert.equal(extractOperation(collected.save,id).ok,false);
});
test('non-empty partial returns advance weather but do not grant full-route evidence or honours',()=>{
 const s=clearNode(enter()),collected=extractOperation(s,s.operations.active.id);assert.equal(collected.ok,true,collected.reason);assert.equal(regionalStep(collected.save,biomes[0].id),1);assert.equal(collected.save.ancientHunts.records['moss-crowned-colossus'].surveyed,false);assert.equal(collected.save.companionChronicle.records.rex?.routes||0,0);
});
test('empty retreats, ordinary routes and Challenges never advance weather',()=>{
 for(const extra of [{},{modifierId:'none'},{challengeId:'lone-tracker',modifierId:'predator-density',crew:['rex']}]){let s=enter(prepared(),extra);if(extra.modifierId)s=ready(s);const r=extractOperation(s,s.operations.active.id);assert.equal(r.ok,true,r.reason);assert.equal(regionalStep(r.save,biomes[0].id),0);}
});
test('stale, malformed or overflowing collection holds every reward and counter atomically',()=>{
 const s=ready(enter()),id=s.operations.active.id;
 for(const change of [x=>x.regionalConditions.steps[biomes[0].id]=2,x=>x.operations.active.weather.profileId='unknown',x=>x.operations.active.cargo[0].bones=Infinity,x=>x.bones=Number.MAX_SAFE_INTEGER,x=>x.researchArchive.insight=999999]){const held=structuredClone(s);change(held);const before=JSON.stringify(held);assert.equal(extractOperation(held,id).ok,false);assert.equal(JSON.stringify(held),before);}
});
test('missing or inconsistent frozen weather holds cargo and prevents node launch',()=>{
 for(const change of [x=>delete x.weather,...['name','power','reward','rareBonus','herbs','stones'].map(key=>x=>{x.weather[key]=typeof x.weather[key]==='number'?x.weather[key]+1:'Changed';})]){
  const save=clearNode(enter());change(save.operations.active);const before=JSON.stringify(save),id=save.operations.active.id;
  assert.equal(startOperationNode(save,id).ok,false);assert.equal(extractOperation(save,id).ok,false);assert.equal(JSON.stringify(save),before);
 }
});
test('schema 17 migration preserves held standard jobs, does not invent visits and keeps the source intact',()=>{
 const old=enter(prepared(),{modifierId:'none'});old.version=17;delete old.regionalConditions;const before=JSON.stringify(old),loaded=restore(old,now);assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.deepEqual(loaded.regionalConditions,{version:1,steps:{}});assert.deepEqual(loaded.operations.active,old.operations.active);assert.deepEqual(loaded.inventory,old.inventory);assert.equal(JSON.stringify(old),before);assert.equal(validateCloudSave(loaded),null);
});
test('weather snapshots and forecasts survive separate-process reload under forward and backward clocks',()=>{
 const s=ready(enter()),temp=mkdtempSync(join(tmpdir(),'primalbound-w38-weather-')),file=join(temp,'save.json');writeFileSync(file,JSON.stringify(s));
 const game=new URL('../src/game.js',import.meta.url).href,ops=new URL('../src/expeditionOperations.js',import.meta.url).href,weather=new URL('../src/regionalConditions.js',import.meta.url).href;
 const code=`import {readFileSync} from 'node:fs';import {restore} from ${JSON.stringify(game)};import {extractOperation} from ${JSON.stringify(ops)};import {regionalOutlook} from ${JSON.stringify(weather)};const s=restore(JSON.parse(readFileSync(process.argv[1],'utf8')),Number(process.argv[2])),before=regionalOutlook(s,'verdant-expanse'),r=extractOperation(s,s.operations.active.id);console.log(JSON.stringify({ok:r.ok,before,after:regionalOutlook(r.save,'verdant-expanse'),bones:r.save.bones}));`;
 try{const results=[now-31536000000,now+31536000000].map(clock=>{const child=spawnSync(process.execPath,['--input-type=module','-e',code,file,String(clock)],{encoding:'utf8'});assert.equal(child.status,0,child.stderr);return JSON.parse(child.stdout);});assert.deepEqual(results[0],results[1]);assert.equal(results[0].before.step,0);assert.equal(results[0].after.step,1);assert.equal(results[0].ok,true);}finally{unlinkSync(file);rmdirSync(temp);}
});
test('weather state and held snapshots survive device backup/import within the existing cloud cap',()=>{
 let s=enter();s.regionalConditions.steps[biomes[1].id]=25;const backup=createDeviceBackup(s),imported=inspectSaveImport(JSON.parse(backup.contents),backup.contents,now).restored;assert.deepEqual(imported.regionalConditions,s.regionalConditions);assert.deepEqual(imported.operations.active.weather,s.operations.active.weather);assert.equal(validateCloudSave(imported),null);assert.equal(regionalModifier(imported,biomes[0].id).weather.step,0);
});
test('rare specimen probabilities use the frozen profile tradeoff and retain the original ceiling',()=>{
 const s=prepared();s.researchArchive.projects.biology=0;assert.equal(operationRareChance(s,{rareBonus:.10}),.18);assert.equal(operationRareChance(s,{rareBonus:-.04}),.04);s.researchArchive.projects.biology=3;assert.equal(operationRareChance(s,{supply:'survey',typeId:'recover',rareBonus:.10}),.42);
 for(let step=0;step<4;step++){s.regionalConditions.steps[biomes[0].id]=step;const p=plan(s,{supply:'survey'}),sent=dispatchOperation(s,p,now);assert.equal(sent.ok,true,sent.reason);assert.equal(sent.save.operations.active.rareChance,p.review.rareChance);assert.ok(p.review.rareChance>=0&&p.review.rareChance<=.42);}
});
test('regional entry supply costs match the contract and insufficient supplies never move the outlook',()=>{
 const costs=[[0,0],[1,0],[0,1],[1,1]];for(let step=0;step<4;step++){const s=prepared();s.regionalConditions.steps[biomes[0].id]=step;const p=plan(s);assert.deepEqual([p.review.costs.herbs,p.review.costs.stones],costs[step]);const sent=dispatchOperation(s,p,now);assert.equal(sent.ok,true);assert.equal(sent.save.idle.herbs,100-costs[step][0]);assert.equal(sent.save.idle.stones,100-costs[step][1]);assert.equal(regionalStep(sent.save,biomes[0].id),step);if(step){s.idle.herbs=0;s.idle.stones=0;assert.equal(plan(s).ok,false);assert.equal(regionalStep(s,biomes[0].id),step);}}
});
test('Journal region outlook links resolve canonical identities without accepting caller destinations',()=>{
 const s=prepared();for(const biome of biomes)assert.deepEqual(resolveJournalDestination(s,{section:'regions',id:biome.id,focus:'outlook',biomeId:'forged',destination:{tab:'admin'}}),{tab:'operations',view:'outlooks',biomeId:biome.id});assert.equal(resolveJournalDestination(s,{section:'regions',id:'unknown',focus:'outlook'}),null);
});
test('all twenty regional matrices resolve actual weather-route combat without extra Growth',()=>{
 const base=campaignPreparation(preparedBalanceSave({stage:10001}));base.researchArchive={projects:{biology:3,logistics:3,craftsmanship:3,'guardian-studies':3,'ancient-studies':3}};
 for(const biome of biomes)for(let step=0;step<4;step++)for(let seed=1;seed<=3;seed++){
  let s={...base,regionalConditions:{version:1,steps:{[biome.id]:step}}},p=plan(s,{biomeId:biome.id,crew:base.formation});s=dispatchOperation(s,p,now).save;const random=seededRandom(seed);
  while(s.operations.active.status==='active'){const op=s.operations.active,started=startOperationNode(s,op.id),node=op.nodes[op.cleared];let battle=createBattle(node.encounter,op.snapshot.party,op.snapshot.save);while(!battle.ended&&battle.turn<120)battle=advanceBattle(battle,node.encounter,random);assert.equal(battle.victory,true,biome.name+' profile '+step+' seed '+seed);s=resolveOperationNode(started.save,op.id,battle.victory).save;}
  const result=extractOperation(s,s.operations.active.id);assert.equal(result.ok,true,result.reason);assert.equal(regionalStep(result.save,biome.id),step+1);
 }
});
test('operation loading rejects a closed, advanced or altered run and always releases its lock',async()=>{
 for(const change of [s=>({...s,operations:{...s.operations,active:null}}),s=>clearNode(s),s=>({...s,regionalConditions:{version:1,steps:{[biomes[0].id]:1}}}),s=>{const x=structuredClone(s);x.operations.active.snapshot.party[0].atk++;return x;}]){
  const save=enter(),lock={current:false},preparing=[];let current=save,message='';
  await startOperationEncounter({id:save.operations.active.id,save,readSave:()=>current,combat:null,battleStartLock:lock,setBattlePreparing:value=>preparing.push(value),setSave:()=>assert.fail('A stale launch must not save'),setCombat:()=>assert.fail('A stale launch must not fight'),setPaused:()=>{},showMessage:text=>message=text,loadCombatEngine:async()=>{current=change(current);return {createBattle};}});
  assert.equal(lock.current,false);assert.deepEqual(preparing,[true,false]);assert.match(message,/changed/);
 }
});
test('operation loading rejects another battle that starts during engine loading',async()=>{
 const save=enter(),lock={current:false};let combat=null,message='';
 await startOperationEncounter({id:save.operations.active.id,save,combat,readCombat:()=>combat,battleStartLock:lock,setBattlePreparing:()=>{},setSave:()=>assert.fail('No competing launch write'),setCombat:()=>assert.fail('Keep the newer battle'),setPaused:()=>{},showMessage:value=>message=value,loadCombatEngine:async()=>{combat={id:'newer-battle'};return {createBattle};}});
 assert.match(message,/changed/);assert.equal(lock.current,false);assert.equal(combat.id,'newer-battle');
});
test('operation loading permits unrelated currency changes and launches the exact reserved node and token',async()=>{
 const save=enter(),lock={current:false};let current=save,shown;
 await startOperationEncounter({id:save.operations.active.id,save,readSave:()=>current,combat:null,battleStartLock:lock,setBattlePreparing:()=>{},setSave:update=>{current=update(current);},setCombat:battle=>shown=battle,setPaused:()=>{},showMessage:()=>{},loadCombatEngine:async()=>{current={...current,bones:current.bones+31};return {createBattle};}});
 assert.equal(current.bones,save.bones+31);assert.equal(current.operations.active.nodeStarted,true);assert.equal(shown.operationNodeIndex,0);assert.equal(shown.operationToken,save.operations.active.token);assert.equal(lock.current,false);
});
test('old node outcomes cannot clear a later node or another frozen operation token',()=>{
 let save=clearNode(enter());save=startOperationNode(save,save.operations.active.id).save;const id=save.operations.active.id,token=save.operations.active.token;
 assert.equal(resolveOperationNode(save,id,true,0,token).ok,false);assert.equal(resolveOperationNode(save,id,true,1,'old-token').ok,false);
 let message='';finishOperationBattle(save,{operationId:id,operationNodeIndex:0,operationToken:token},{feed:[]},true,()=>assert.fail('No stale reward write'),()=>{},value=>message=value);assert.match(message,/earlier operation node/);assert.equal(save.operations.active.cleared,1);assert.equal(regionalStep(save,biomes[0].id),0);
});
