import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore,species,biomes,encounters,speciesForDino} from '../src/game.js';
import {freshAncientHunts,normalizeAncientHunts} from '../src/ancientHuntState.js';
import {ancientEvidenceAfterExtraction} from '../src/ancientEvidence.js';
import {ANCIENT_HUNTS,ancientRequirements,analyzeAncient,reviewAncientHunt,beginAncientHunt,startAncientBattle,resolveAncientBattle,collectAncientHunt,ancientEncounter} from '../src/ancientHunts.js';
import {ancientCombatContext,ancientSignature} from '../src/ancientCombat.js';
import {advanceBattle} from '../src/combatV2.js';
import {extractOperation,operationReview} from '../src/expeditionOperations.js';
import {hasCreatureArtwork} from '../src/creatureArtwork.js';
import {applySpeciesPortraits} from '../src/speciesPortraits.js';
import {art} from '../src/game.js';
import {EQUIPMENT} from '../src/equipment.js';
const now=Date.now(),id='moss-crowned-colossus';
function prepared(target=id){const s=newSave(now),hunt=ANCIENT_HUNTS.find(h=>h.id===target);s.stage=hunt.minStage;s.formation=['tri','rex','spino'];s.active=[...s.formation];s.ancientHunts.records[target]={surveyed:true,trails:1,analyzed:true,attempts:0,clears:0};s.researchArchive={insight:100,projects:{'ancient-studies':3},fossilCount:60,fossils:Object.fromEntries(species.slice(0,15).map(d=>[d.id,{skull:1,vertebra:1,limb:1,'rare-specimen':1}]))};s.dinos=s.dinos.map(d=>({...d,owned:s.active.includes(d.id)||d.owned,level:100,atk:d.atk+594,hp:d.hp+3465,prime:true}));
 for(const member of s.active){s.inventory.equipped[member]={};for(const slot of ['fang','hide','relic']){const gear=EQUIPMENT.filter(g=>!g.setId&&!g.ancientId&&g.slot===slot&&g.unlock<s.stage).sort((a,b)=>(b.attack+b.hp*.1)-(a.attack+a.hp*.1))[0],uid=member+'-'+slot;s.inventory.items.push({uid,baseId:gear.id,level:5});s.inventory.equipped[member][slot]=uid;}}
 return s;}
function enter(s){const p=reviewAncientHunt(s,id,now);assert.equal(p.ok,true,p.reason);const sent=beginAncientHunt(s,p,now);assert.equal(sent.ok,true,sent.reason);return sent.save;}
function won(s){const run=s.ancientHunts.active,started=startAncientBattle(s,run.id);assert.equal(started.ok,true);return resolveAncientBattle(started.save,run.id,{...started.battle,ended:true,victory:true,enemyHP:0}).save;}
function extraction(save,type='survey',count=3){const nodes=Array.from({length:count},()=>({})),cargo=nodes.map(()=>({bones:1,fossil:{speciesId:'rex',piece:'skull'}}));return {...save,operations:{...save.operations,active:{id:'operation-1',typeId:type,biomeId:'verdant-expanse',status:'ready',nodeStarted:false,nodes,cleared:count,cargo}}};}
test('format 15 migration adds empty hunt records without modifying history or inventing trophies',()=>{
 const old={...newSave(now),version:15,ancientHunts:undefined,bones:731,operations:{nextId:3,active:null,history:[{id:'operation-2',typeId:'ancient-trail',biomeId:'verdant-expanse',cleared:5,total:5}],primeTerritoryAncientTrailClears:1}},before=JSON.stringify(old),loaded=restore(old,now);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.equal(loaded.bones,731);assert.deepEqual(loaded.ancientHunts,freshAncientHunts());assert.deepEqual(loaded.operations.history,old.operations.history);assert.equal(JSON.stringify(old),before);
});
test('only complete extraction awards regional evidence; retreat and duplicate extraction do not',()=>{
 const initial=extraction(newSave(now));assert.equal(initial.ancientHunts.records[id].surveyed,false);const first=extractOperation(initial,'operation-1');assert.equal(first.ok,true);assert.equal(first.save.ancientHunts.records[id].surveyed,true);assert.equal(extractOperation(first.save,'operation-1').ok,false);
 const trail=extractOperation(extraction(first.save,'ancient-trail',5),'operation-1');assert.equal(trail.save.ancientHunts.records[id].trails,1);assert.equal(trail.save.ancientHunts.records[id].clears,0);
 const partial=extraction(newSave(now),'ancient-trail',5);partial.operations.active.cleared=4;partial.operations.active.cargo.pop();partial.operations.active.status='active';assert.equal(ancientEvidenceAfterExtraction(partial,partial.operations.active).records[id].trails,0);
 for(const count of [0,3]){const malformed=extraction(newSave(now),'ancient-trail',count);assert.equal(ancientEvidenceAfterExtraction(malformed,malformed.operations.active).records[id].trails,0);}
});
test('all preparation gates are required and weakness analysis spends Insight once',()=>{
 const s=prepared();s.ancientHunts.records[id].analyzed=false;assert.equal(reviewAncientHunt(s,id,now).ok,false);const before=s.researchArchive.insight,analyzed=analyzeAncient(s,id);assert.equal(analyzed.ok,true);assert.equal(analyzed.save.researchArchive.insight,before-5);assert.equal(analyzeAncient(analyzed.save,id).ok,false);
 for(const field of ['surveyed','trails']){const copy=structuredClone(s);copy.ancientHunts.records[id][field]=false;assert.equal(ancientRequirements(copy,id).ok,false);}
 const fake=structuredClone(s);fake.researchArchive.fossils={};fake.researchArchive.fossilCount=999999;assert.equal(ancientRequirements(fake,id).ok,false);
 assert.equal(ancientRequirements({...s,stage:1000},id).ok,false);assert.equal(analyzeAncient({...s,researchArchive:{...s.researchArchive,insight:0}},id).ok,false);
});
test('entry pays once, preserves independent expedition state, and rejects stale or away crews',()=>{
 const s=prepared(),p=reviewAncientHunt(s,id,now);assert.equal(p.ok,true);const changed=structuredClone(s);changed.dinos.find(d=>d.id==='rex').atk++;assert.equal(beginAncientHunt(changed,p,now).ok,false);
 s.missions.active=[{id:'mission-1',edition:1,missionId:'fernwood-foraging',members:['rex'],startedAt:now,readyAt:now+900000,bonus:0}];assert.equal(beginAncientHunt(s,p,now).ok,false);s.missions.active=[];
 const active=beginAncientHunt(s,p,now);assert.equal(active.save.stamina.value,75);assert.equal(active.save.ancientHunts.records[id].attempts,1);assert.equal(beginAncientHunt(active.save,p,now).ok,false);assert.deepEqual(active.save.dungeons,s.dungeons);assert.deepEqual(active.save.operations,s.operations);
});
test('review reward or encounter tampering cannot change the canonical frozen hunt',()=>{
 const s=prepared(),p=reviewAncientHunt(s,id,now);p.review.reward.bones=1e12;p.review.encounter.power=1;const active=beginAncientHunt(s,p,now).save.ancientHunts.active;assert.notEqual(active.reward.bones,1e12);assert.equal(active.encounter.power,ancientEncounter(id).power);
});
test('frozen snapshots do not change when the live roster, equipment or campaign advances',()=>{
 const entered=enter(prepared()),run=entered.ancientHunts.active,before=JSON.stringify(run),changed=structuredClone(entered);changed.stage=10001;changed.dinos[0].atk*=100;changed.inventory.items=[];assert.equal(JSON.stringify(changed.ancientHunts.active),before);assert.equal(startAncientBattle(changed,run.id).battle.units[0].attack,startAncientBattle(entered,run.id).battle.units[0].attack);
});
test('stale battle results and duplicate collection cannot mint resources or trophies',()=>{
 const source=prepared(),entered=enter(source),run=entered.ancientHunts.active,started=startAncientBattle(entered,run.id),victory={...started.battle,ended:true,victory:true,enemyHP:0};assert.equal(resolveAncientBattle(entered,run.id,victory).ok,false);
 const ended=resolveAncientBattle(started.save,run.id,victory);assert.equal(ended.ok,true);assert.equal(resolveAncientBattle(ended.save,run.id,victory).ok,false);assert.equal(ended.save.bones,source.bones);
 const claimed=collectAncientHunt(ended.save,run.id,now);assert.equal(claimed.ok,true);assert.equal(claimed.report.firstClear,true);assert.equal(claimed.save.ancientHunts.records[id].clears,1);assert.equal(claimed.save.researchArchive.insight,source.researchArchive.insight+8);assert.equal(claimed.save.shards,source.shards);assert.deepEqual(claimed.save.inventory,source.inventory);assert.equal(collectAncientHunt(claimed.save,run.id,now).ok,false);
 const replay=won(enter(claimed.save)),second=collectAncientHunt(replay,replay.ancientHunts.active.id,now);assert.equal(second.report.firstClear,false);assert.equal(second.report.reward.insight,1);assert.equal(second.save.ancientHunts.records[id].clears,2);
});
test('overflow blocks every reward and retains the complete pending first clear',()=>{
 const s=won(enter(prepared())),run=s.ancientHunts.active,full={...s,researchArchive:{...s.researchArchive,insight:999999}},before=JSON.stringify(full);assert.equal(collectAncientHunt(full,run.id,now).ok,false);assert.equal(JSON.stringify(full),before);assert.equal(full.ancientHunts.records[id].clears,0);
 const changed=structuredClone(s);changed.ancientHunts.records[id].clears=1;assert.equal(collectAncientHunt(changed,run.id,now).ok,false);
});
test('only the first five repeat clears pay Insight, and trophies are never duplicated',()=>{
 let current=prepared();
 for(let index=0;index<8;index++){
  current={...current,stamina:{value:100,updatedAt:now}};const ready=won(enter(current)),collected=collectAncientHunt(ready,ready.ancientHunts.active.id,now);
  assert.equal(collected.ok,true);assert.equal(collected.report.firstClear,index===0);assert.equal(collected.report.reward.insight,index===0?8:index<=5?1:0);current=collected.save;
 }
 assert.equal(current.ancientHunts.records[id].clears,8);assert.equal(current.researchArchive.insight,113);
});
test('prepared hunts reload safely; unfinished fights become interrupted and pay nothing',()=>{
 const s=enter(prepared()),run=s.ancientHunts.active,loaded=restore(structuredClone(s),now);assert.equal(loaded.ancientHunts.active.status,'prepared');
 const started=startAncientBattle(s,run.id),moduleUrl=new URL('../src/game.js',import.meta.url).href,script=`import{restore}from ${JSON.stringify(moduleUrl)};let data='';for await(const c of process.stdin)data+=c;console.log(JSON.stringify(restore(JSON.parse(data),${now})));`;
 const child=spawnSync(process.execPath,['--input-type=module','-e',script],{input:JSON.stringify(started.save),encoding:'utf8'});assert.equal(child.status,0,child.stderr);const interrupted=JSON.parse(child.stdout);assert.equal(interrupted.ancientHunts.active.status,'interrupted');assert.equal(startAncientBattle(interrupted,run.id).ok,false);const closed=collectAncientHunt(interrupted,run.id,now);assert.equal(closed.ok,true);assert.deepEqual(closed.report.reward,{bones:0,essence:0,insight:0});assert.equal(closed.save.ancientHunts.records[id].clears,0);
 const ready=won(s),reloaded=restore(structuredClone(ready),now);assert.equal(reloaded.ancientHunts.active.status,'ready');assert.equal(collectAncientHunt(reloaded,run.id,now).ok,true);
});
test('natural Ancient identities are species-backed and never inherit Mutant or campaign rewards',()=>{
 for(const h of ANCIENT_HUNTS){const e=ancientEncounter(h.id);assert.ok(species.some(d=>d.id===e.creature));assert.equal(e.mutation,undefined);assert.equal(e.reward,0);assert.equal(e.shards,0);assert.equal(e.ancient.mechanic.id,h.mechanic.id);}
 assert.equal(ancientEncounter('drowned-monarch').creature,'deino');assert.equal(ancientEncounter(id).creature,'brachio');
});
test('Moss cover, Ashmaw exhaustion and Monarch water/land phases create real damage windows',()=>{
 const units=[],context=(target,turn)=>ancientCombatContext(ancientEncounter(target),{turn},units);
 assert.ok(context(id,0).outgoing<context(id,3).outgoing);assert.ok(context('ashmaw',4).outgoing>1);assert.ok(context('ashmaw',4).incoming<1);assert.ok(context('drowned-monarch',0).outgoing<context('drowned-monarch',1).outgoing);
});
test('Pale charge interception and Rift central anchors change actual signature damage and disorientation',()=>{
 const units=[{id:'tank',hp:100,max:100,position:'frontline',role:'Tank'},{id:'healer',hp:100,max:100,position:'centre',role:'Support'}];let damage=0;
 const strike=target=>ancientSignature({encounter:ancientEncounter(target),units,power:100,phaseDamage:1,hitTarget:(_,n)=>{damage+=n;},pickTarget:()=>units[0]});
 strike('pale-thunderer');const guarded=damage;units[0].role='Apex';damage=0;strike('pale-thunderer');assert.ok(damage>guarded);
 assert.equal(strike('riftback-sovereign').disorientation,0);units[1].hp=0;assert.equal(strike('riftback-sovereign').disorientation,2);
});
test('normalization rejects malformed active hunts and never recovers a fighting hunt as ready',()=>{
 const state=enter(prepared()).ancientHunts;const invalid=structuredClone(state);invalid.active.snapshot.crew=['rex','rex'];assert.equal(normalizeAncientHunts(invalid).active,null);state.active.status='fighting';assert.equal(normalizeAncientHunts(state).active.status,'interrupted');
});
test('all five mechanics execute through the live combat engine with finite bounded results',()=>{
 for(const h of ANCIENT_HUNTS){const s=prepared(h.id),entered=beginAncientHunt(s,reviewAncientHunt(s,h.id,now),now);assert.equal(entered.ok,true,entered.reason);let battle=startAncientBattle(entered.save,entered.run.id).battle;for(let i=0;i<120&&!battle.ended;i++)battle=advanceBattle(battle,entered.run.encounter,()=>.5);assert.ok(Number.isFinite(battle.heroHP)&&Number.isFinite(battle.enemyHP));assert.ok(battle.ended,h.name+' must resolve before the cap');}
});

test('prepared packs can beat every Ancient across twenty seeds at its unlock with no extra growth or Ancient relics',t=>{
 for(const hunt of ANCIENT_HUNTS){let wins=0;const rounds=[];
  for(let seed=1;seed<=20;seed++){
   const save=prepared(hunt.id);save.inventory.items=save.inventory.items.map(item=>({...item,level:10}));
   const entered=beginAncientHunt(save,reviewAncientHunt(save,hunt.id,now),now);let battle=startAncientBattle(entered.save,entered.run.id).battle,value=seed,sawSignature=false;
   const random=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};
   while(!battle.ended&&battle.turn<120){battle=advanceBattle(battle,entered.run.encounter,random);if(battle.last.mechanicAbility)sawSignature=true;}
   assert.equal(sawSignature,true,hunt.name+' should execute its advertised signature for this prepared baseline');
   if(battle.victory)wins++;rounds.push(battle.turn);
  }
  assert.equal(wins,20,hunt.name+' prepared wins '+wins+'/20; rounds '+rounds.join(','));t.diagnostic(hunt.name+': '+wins+'/20 wins, '+Math.min(...rounds)+'–'+Math.max(...rounds)+' rounds.');
 }
});

test('new Ancient Trails use species-backed Warden names, never dedicated Hunt identities',()=>{
 const save=prepared();
 for(const region of biomes){
  const planned=operationReview({...save,stage:10001},{typeId:'ancient-trail',biomeId:region.id,crew:save.active,supply:'none',modifierId:'none'},{biomes,encounters});
  assert.equal(planned.ok,true,planned.reason);const encounter=planned.review.nodes.at(-1).encounter;
  assert.ok(encounter.enemy.includes(speciesForDino({id:encounter.creature}).name));assert.match(encounter.enemy,/Trail Warden$/);
  assert.equal(ANCIENT_HUNTS.some(h=>h.name===encounter.enemy),false);
 }
});

test('all five Hunt species have real installed portraits rather than generic fallback icons',()=>{
 const catalog={...art,creature:{...art.creature}};applySpeciesPortraits(catalog);
 for(const hunt of ANCIENT_HUNTS)assert.equal(hasCreatureArtwork(hunt.creature,catalog),true,hunt.name+' has no portrait');
});

test('invalid frozen payouts, combat multipliers and entry ledgers cannot become playable or partially payable after import',()=>{
 const state=enter(prepared()).ancientHunts;assert.equal(normalizeAncientHunts(state).active.status,'prepared');
 for(const alter of [run=>delete run.recordClearsAtEntry,run=>run.recordClearsAtEntry=-1,run=>run.reward.bones='10',run=>run.reward.insight=1000000,run=>run.encounter.ancient.healthMultiplier=0,run=>run.encounter.ancient.attackMultiplier=-1,run=>run.encounter.ancient.mechanic.period=0]){
  const damaged=structuredClone(state);alter(damaged.active);const before=JSON.stringify(damaged);assert.equal(normalizeAncientHunts(damaged).active,null);assert.equal(JSON.stringify(damaged),before);
 }
});
