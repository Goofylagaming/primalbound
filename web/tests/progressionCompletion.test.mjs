import {SAVE_FORMAT_VERSION as CURRENT_FORMAT} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species,encounters,biomes} from '../src/game.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {PROGRESSION_GOALS} from '../src/progressionMilestones.js';
import {PROGRESSION_GOAL_IDS,emptyProgressionPerks,legacyPoints,masteryPoints,pointsUsed,validateProgressionPerks,progressionBonuses,snapshotProgression} from '../src/progressionPerkState.js';
import {LEGACY_TRACKS,MASTERY_NODES,HABITAT_UPGRADE_COSTS,reviewProgressionAction,applyProgressionAction,progressionPerksView} from '../src/progressionPerks.js';
import {HABITATS,habitatReserves,sanctuaryCareReduction,assignHabitat} from '../src/sanctuaryHabitats.js';
import {sequenceGenome,recessiveForecast,inheritedRecessives} from '../src/recessiveGenetics.js';
import {readRecessiveGenome} from '../src/recessiveState.js';
import {breedingPlan,breedEgg,hatchEgg,geneBonuses as hatcheryBonuses} from '../src/breeding.js';
import {reviewBreeding,reviewedBreedingAction} from '../src/breedingReviews.js';
import {geneBonuses} from '../src/geneBonuses.js';
import {breedingTargetChance} from '../src/progressionPlanning.js';
import {createBattle} from '../src/combatV2.js';
import {combatPower} from '../src/endgame.js';
import {dungeonCrewSnapshot} from '../src/dungeonRuns.js';
import {operationReview,dispatchOperation} from '../src/expeditionOperations.js';
import {trainingStateKey} from '../src/trainingGrounds.js';
import {armOfflineJourney,settleOfflineJourney} from '../src/offlineJourney.js';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {progressionTransitionProblem} from '../../server/progression-transition.mjs';
import {createDeviceBackup,inspectSaveImport} from '../src/saveTransfer.js';
const now=1794258000000;
const freeze=x=>{if(x&&typeof x==='object'){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
function funded(){const s=newSave(now);s.journey.earned=[...PROGRESSION_GOAL_IDS];s.speciesMastery={rex:250,tri:250,raptor:250};s.bones=100000;s.idle.stones=1000;s.idle.herbs=100;s.dinos.filter(d=>d.owned).forEach(d=>d.level=25);return s;}
function apply(s,choice){const p=reviewProgressionAction(s,choice);assert.equal(p.ok,true,p.reason);const result=applyProgressionAction(s,p);assert.equal(result.ok,true,result.reason);return result.save;}
function habitatSave(){const s=funded();s.active=['tri'];s.formation=['tri'];s.dinos.find(d=>d.id==='stego').owned=true;s.sanctuaryHabitats={rex:'Forest',raptor:'Forest',stego:'Forest'};return s;}
const money=s=>({bones:s.bones,idle:s.idle,essence:s.essence,shards:s.shards});

test('completion keeps the same 15 Legacy point sources and caps',()=>{assert.deepEqual(PROGRESSION_GOAL_IDS,PROGRESSION_GOALS.map(g=>g.id));assert.equal(SAVE_FORMAT_VERSION,35);assert.equal(LEGACY_TRACKS.length,3);assert.equal(MASTERY_NODES.length,9);assert.equal(legacyPoints(funded()),15);});
test('new and old saves invent no investments or sequenced genomes',()=>{
 for(const version of [20,30,31,32]){const s=newSave(now);s.version=version;const before=structuredClone(s),loaded=restore(s,now);assert.equal(loaded.version,CURRENT_FORMAT);assert.equal(loaded.progressionPerks,undefined);assert.ok(loaded.dinos.every(d=>d.recessiveGenome===undefined));assert.deepEqual(money(loaded),money(s));assert.deepEqual(s,before);}
});
test('Legacy points deduplicate sources, include claimed evidence, and exclude fake IDs',()=>{const s=funded();s.journey={earned:[PROGRESSION_GOAL_IDS[0],PROGRESSION_GOAL_IDS[0],'legacy-made-up'],claimed:[PROGRESSION_GOAL_IDS[1]]};assert.equal(legacyPoints(s),2);});
test('Legacy investments are opt-in and preview changes nothing',()=>{
 const s=freeze(funded()),before=JSON.stringify(s),p=reviewProgressionAction(s,{kind:'legacy',key:'ferocity'});assert.equal(p.ok,true,p.reason);assert.equal(p.review.after.legacy[0],1);assert.equal(JSON.stringify(s),before);const next=applyProgressionAction(s,p).save;assert.deepEqual(money(next),money(s));assert.deepEqual(next.dinos,s.dinos);assert.equal(next.progressionPerks.legacy[0],1);
});
test('Legacy caps and overspending cannot be bypassed',()=>{
 let s=funded();for(let i=0;i<5;i++)s=apply(s,{kind:'legacy',key:'ferocity'});assert.equal(reviewProgressionAction(s,{kind:'legacy',key:'ferocity'}).ok,false);
 const poor=newSave(now);assert.equal(reviewProgressionAction(poor,{kind:'legacy',key:'vitality'}).ok,false);
 for(const key of ['fake','__proto__',null])assert.equal(reviewProgressionAction(s,{kind:'legacy',key}).ok,false);
});
test('Legacy respec refunds allocation without paying currency or losing goals',()=>{
 let s=apply(funded(),{kind:'legacy',key:'vitality'}),before=structuredClone(s);s=apply(s,{kind:'legacy-reset'});assert.deepEqual(s.progressionPerks.legacy,[0,0,0]);assert.deepEqual(money(s),money(before));assert.deepEqual(s.journey,before.journey);assert.equal(legacyPoints(s),15);assert.equal(reviewProgressionAction(s,{kind:'legacy-reset'}).ok,false);
});
for(const [wins,expected] of [[0,0],[9,0],[10,1],[24,1],[25,2],[50,3],[100,4],[250,5],[1e6,5]])test('mastery budget at '+wins,()=>assert.equal(masteryPoints(wins),expected));
test('all three mastery branches enforce prerequisite order and shared five-point budget',()=>{
 let s=funded();for(const node of ['pursuit','apex','bulwark','ancient','adapt','balance'])assert.equal(reviewProgressionAction(s,{kind:'mastery',key:'rex',node}).ok,false);
 for(const node of ['fang','pursuit','apex','hide','bulwark'])s=apply(s,{kind:'mastery',key:'rex',node});
 assert.equal(pointsUsed(s.progressionPerks.species.rex),5);assert.equal(reviewProgressionAction(s,{kind:'mastery',key:'rex',node:'instinct'}).ok,false);
 const same=progressionBonuses({id:'bred-rex',speciesId:'rex'},s);assert.deepEqual(same,progressionBonuses({id:'rex'},s));assert.deepEqual(same,{attack:1.09,hp:1.07});
});
test('mastery respec keeps wins, individuals, currency and other species',()=>{
 let s=apply(apply(funded(),{kind:'mastery',key:'rex',node:'fang'}),{kind:'mastery',key:'tri',node:'hide'}),before=structuredClone(s);s=apply(s,{kind:'mastery-reset',key:'rex'});
 assert.equal(s.progressionPerks.species.rex,undefined);assert.equal(s.progressionPerks.species.tri,8);assert.deepEqual(s.speciesMastery,before.speciesMastery);assert.deepEqual(s.dinos,before.dinos);assert.deepEqual(money(s),money(before));
});
test('unowned and hybrid species cannot acquire mastery branches',()=>{
 const s=funded();for(const key of ['stego',species.find(s=>s.group==='Hybrids').id,'fake'])assert.equal(reviewProgressionAction(s,{kind:'mastery',key,node:'fang'}).ok,false);
});
for(const edit of [s=>s.legacy=[6,0,0],s=>s.legacy=[0],s=>s.legacy=['1',0,0],s=>s.species={rex:2},s=>s.species={rex:511},s=>s.species={fake:1},s=>s.habitats=[4,0,0,0,0],s=>s.habitats=null,s=>s.version=2,s=>s.extra=true])test('malformed or overspent investment state is rejected '+String(edit),()=>{
 const s=funded();s.progressionPerks=emptyProgressionPerks();edit(s.progressionPerks);const before=JSON.stringify(s);assert.throws(()=>restore(s,now));assert.ok(validateCloudSave(s));assert.equal(JSON.stringify(s),before);
});
test('purchase review gives exact costs and atomically advances one habitat level',()=>{
 let s=habitatSave();for(let i=0;i<3;i++){const before=structuredClone(s),p=reviewProgressionAction(s,{kind:'habitat',key:'Forest'});assert.equal(p.ok,true,p.reason);assert.deepEqual(p.review.cost,HABITAT_UPGRADE_COSTS[i]);s=applyProgressionAction(s,p).save;assert.equal(s.progressionPerks.habitats[0],i+1);assert.equal(s.bones,before.bones-HABITAT_UPGRADE_COSTS[i].bones);assert.equal(s.idle.stones,before.idle.stones-HABITAT_UPGRADE_COSTS[i].stones);assert.deepEqual(s.dinos,before.dinos);assert.equal(applyProgressionAction(s,p).ok,false);}
 assert.equal(reviewProgressionAction(s,{kind:'habitat',key:'Forest'}).ok,false);
});
for(const key of ['bones','stones'])test('insufficient '+key+' does not spend the other resource',()=>{const s=habitatSave();if(key==='bones')s.bones=1999;else s.idle.stones=9;const before=JSON.stringify(s);assert.equal(reviewProgressionAction(s,{kind:'habitat',key:'Forest'}).ok,false);assert.equal(JSON.stringify(s),before);});
test('habitat care pauses when residents leave but purchased levels persist',()=>{
 let s=apply(habitatSave(),{kind:'habitat',key:'Forest'});assert.equal(sanctuaryCareReduction(s),1);s.active=['tri','rex'];s.formation=[...s.active];assert.equal(sanctuaryCareReduction(s),0);assert.equal(s.progressionPerks.habitats[0],1);s.active=['tri'];s.formation=['tri'];assert.equal(sanctuaryCareReduction(s),1);
});
for(const assignment of ['operations','dungeons','ancientHunts','ancientRift','primeAscent'])test(assignment+' crews are not available habitat residents',()=>{
 const s=habitatSave();s[assignment]=assignment==='operations'||assignment==='dungeons'?{active:{crew:['rex']}}:assignment==='primeAscent'?{active:{battle:{units:[{id:'rex'}]}}}:{active:{snapshot:{crew:['rex']}}};assert.ok(!habitatReserves(s).some(d=>d.id==='rex'));assert.equal(assignHabitat(s,'rex','Alpine').ok,false);
});
test('Legacy and habitat care affect only new eggs and preserve the incubation floor',()=>{
 let s=habitatSave();const base=breedingPlan(s,'rex','raptor',species,now),egg=breedEgg(s,'rex','raptor',species,now,()=>.1);assert.equal(egg.ok,true,egg.reason);
 s=apply(s,{kind:'habitat',key:'Forest'});s=apply(s,{kind:'legacy',key:'nursery'});const plan=breedingPlan(s,'rex','raptor',species,now);assert.equal(plan.carePercent,2);assert.equal(plan.duration,Math.max(900000,Math.ceil(base.duration*.98)));
 const older={...s,hatchery:egg.save.hatchery};assert.equal(restore(older,now).hatchery.eggs[0].readyAt,egg.egg.readyAt);
 s.facilities.levels.nursery=3;s.dinos.filter(d=>d.owned).forEach(d=>d.level=100);s.progressionPerks.legacy[2]=5;s.progressionPerks.habitats=[3,3,3,3,3];assert.ok(breedingPlan(s,'rex','raptor',species,now).duration>=900000);
});
for(const [key,value] of [['offlineJourney',{at:now,key:1}],['operations',{active:{crew:['rex']}}],['dungeons',{active:{crew:['rex']}}],['ancientRift',{active:{id:1}}],['primeAscent',{active:{id:'x'}}],['ancientHunts',{active:{id:'x'}}],['missions',{active:[{members:['rex']}]}]])test('every progression mutation is blocked by '+key,()=>{
 const s=habitatSave();s[key]=value;const before=JSON.stringify(s);for(const action of [{kind:'legacy',key:'ferocity'},{kind:'mastery',key:'rex',node:'fang'},{kind:'habitat',key:'Forest'},{kind:'sequence',key:'rex'}])assert.equal(reviewProgressionAction(s,action).ok,false);assert.equal(JSON.stringify(s),before);
});
for(const context of [{battleActive:true},{battlePreparing:true}])test('battle context is rechecked at confirmation '+JSON.stringify(context),()=>{const s=funded(),p=reviewProgressionAction(s,{kind:'legacy',key:'ferocity'});assert.equal(applyProgressionAction(s,p,context).ok,false);assert.equal(s.progressionPerks,undefined);});
test('stale and forged previews cannot replace unrelated progress or allocate twice',()=>{
 const s=funded(),p=reviewProgressionAction(s,{kind:'legacy',key:'ferocity'});for(const change of [p=>p.review.after.legacy[0]=5,p=>p.review.cost.bones=-10,p=>p.review.token='fake']){const bad=structuredClone(p);change(bad);assert.equal(applyProgressionAction(s,bad).ok,false);}
 const changed=apply(s,{kind:'legacy',key:'vitality'});assert.equal(applyProgressionAction(changed,p).ok,false);s.bones+=321;assert.equal(applyProgressionAction(s,p).save.bones,s.bones);
});
test('habitat preview detects departing residents and current funds',()=>{const s=habitatSave(),p=reviewProgressionAction(s,{kind:'habitat',key:'Forest'});s.active.push('rex');assert.equal(applyProgressionAction(s,p).ok,false);s.active=['tri'];s.bones=1;assert.equal(applyProgressionAction(s,p).ok,false);assert.equal(s.progressionPerks,undefined);});
test('progression changes raise actual innate battle stats but leave equipment and base stats intact',()=>{
 const s=funded(),party=s.active.map(id=>s.dinos.find(d=>d.id===id)),old=createBattle(encounters[0],party,s);let upgraded=apply(s,{kind:'legacy',key:'ferocity'});upgraded=apply(upgraded,{kind:'mastery',key:'rex',node:'fang'});upgraded=apply(upgraded,{kind:'mastery',key:'rex',node:'hide'});const modern=createBattle(encounters[0],party,upgraded);
 assert.ok(modern.units[0].attack>old.units[0].attack);assert.ok(modern.units[0].max>old.units[0].max);assert.deepEqual(upgraded.dinos,s.dinos);assert.deepEqual(upgraded.inventory,s.inventory);assert.ok(combatPower(party,s.idle,s.inventory,s.titans,upgraded)>combatPower(party,s.idle,s.inventory,s.titans,s));assert.deepEqual(progressionBonuses({id:'rex'},upgraded),{attack:1.03,hp:1.03});
});
test('new dungeon, Rift and Ancient Hunt snapshots freeze purchased combat bonuses',()=>{
 let s=apply(funded(),{kind:'mastery',key:'rex',node:'fang'});const snap=dungeonCrewSnapshot(s),first=createBattle(encounters[0],snap.party,snap.save);s.progressionPerks.species.rex=7;
 assert.equal(snap.save.progressionPerks.species.rex,1);assert.deepEqual(createBattle(encounters[0],snap.party,snap.save),first);assert.deepEqual(snapshotProgression({...s,progressionPerks:undefined},s.active),{});
});
test('operation quote invalidates when perk setup changes and freezes exact terms',()=>{
 const s=apply(funded(),{kind:'mastery',key:'rex',node:'fang'}),config={typeId:'survey',biomeId:biomes[0].id,modifierId:'none',supply:'none',crew:s.active},q=operationReview(s,config,{biomes,encounters});assert.equal(q.ok,true,q.reason);
 const started=dispatchOperation(s,q,now);assert.equal(started.ok,true,started.reason);assert.equal(started.save.operations.active.snapshot.save.progressionPerks.species.rex,1);
 const newer=apply(s,{kind:'mastery',key:'rex',node:'pursuit'});assert.equal(dispatchOperation(newer,q,now).ok,false);
});
test('training and prepared Offline Journey fingerprints include progression perks',()=>{
 const s=funded(),before=trainingStateKey(s),changed=apply(s,{kind:'legacy',key:'ferocity'});assert.notEqual(trainingStateKey(changed),before);
 const pending=armOfflineJourney(s,now);assert.equal(pending.ok,true,pending.reason);pending.save.progressionPerks=changed.progressionPerks;assert.equal(settleOfflineJourney(pending.save,now+60000).ok,false);
});
test('free sequencing is deterministic, identity-bound, immutable, and never grants an adult trait bonus',()=>{
 const s=funded();const expected=sequenceGenome(s.dinos[0]);assert.ok(expected.every(n=>n===0||n===1));assert.deepEqual(sequenceGenome(s.dinos[0]),expected);const next=apply(s,{kind:'sequence',key:'rex'});assert.deepEqual(next.dinos[0].recessiveGenome,expected);assert.deepEqual(geneBonuses(next.dinos[0]),geneBonuses(s.dinos[0]));assert.deepEqual(money(next),money(s));assert.equal(reviewProgressionAction(next,{kind:'sequence',key:'rex'}).ok,false);
 const r=restore(next,now);assert.deepEqual(r.dinos[0].recessiveGenome,expected);
});
for(const bad of [null,[],[0],[0,0,0],[-1,0],[3,0],['1',0],[.5,0],{}])test('invalid genome preserves original instead of resetting '+JSON.stringify(bad),()=>{assert.throws(()=>readRecessiveGenome(bad));const s=funded();s.dinos[0].recessiveGenome=bad;const before=JSON.stringify(s);assert.throws(()=>restore(s,now));assert.ok(validateCloudSave(s));assert.equal(JSON.stringify(s),before);});
for(const a of [0,1,2])for(const b of [0,1,2])test('exact Mendelian enumeration for '+a+' x '+b,()=>{
 const first={recessiveGenome:[a,a]},second={recessiveGenome:[b,b]},forecast=recessiveForecast(first,second)[0];
 const counts=[0,0,0];for(const x of [.25,.75])for(const y of [.25,.75]){const rolls=[x,y,.25,.25],g=inheritedRecessives(first,second,()=>rolls.shift()).recessiveGenome;counts[g[0]]++;}
 assert.deepEqual(forecast.outcomes.map(o=>o.chance),counts.map(n=>n/4));assert.equal(forecast.outcomes.reduce((s,o)=>s+o.chance,0),1);
});
test('unsequenced breeding keeps original RNG usage and does not invent genomes',()=>{
 assert.deepEqual(inheritedRecessives({}, {},()=>{throw Error('must not roll');}),{});const s=funded(),r=breedEgg(s,'rex','raptor',species,now,()=>.1);assert.equal(r.ok,true,r.reason);assert.equal(r.egg.recessiveGenome,undefined);
 const f=recessiveForecast({},{});assert.ok(f.every(t=>t.outcomes[0].chance===1));
});
test('offspring inherit carriers/expressed traits, eggs keep them through restore, and hatching never rerolls',()=>{
 const s=funded();s.dinos[0].recessiveGenome=[1,1];s.dinos[2].recessiveGenome=[1,1];const r=breedEgg(s,'rex','raptor',species,now,()=>.1);assert.equal(r.ok,true,r.reason);assert.deepEqual(r.egg.recessiveGenome,[2,2]);const loaded=restore(encodeSave(r.save),now);assert.deepEqual(loaded.hatchery.eggs[0].recessiveGenome,[2,2]);
 const hatch=hatchEgg(loaded,r.egg.id,species,r.egg.readyAt,'bred-completion-test');assert.equal(hatch.ok,true,hatch.reason);assert.deepEqual(hatch.child.recessiveGenome,[2,2]);assert.deepEqual(geneBonuses(hatch.child),hatcheryBonuses(hatch.child));assert.deepEqual(restore(hatch.save,r.egg.readyAt).dinos.find(d=>d.id===hatch.child.id).recessiveGenome,[2,2]);assert.equal(hatchEgg(hatch.save,r.egg.id,species,r.egg.readyAt).ok,false);
});
test('new-trait joint target probabilities use the real forecast and no resources are spent',()=>{
 const s=funded();s.dinos[0].recessiveGenome=[1,1];s.dinos[2].recessiveGenome=[1,1];const before=JSON.stringify(s),p=breedingPlan(s,'rex','raptor',species,now);assert.equal(p.ok,true,p.reason);assert.equal(breedingTargetChance(p,{speciesId:'rex',geneId:'apex',copies:2,recessiveId:'keen'}),.125);assert.equal(breedingTargetChance(p,{speciesId:'rex',recessiveId:'invalid'}),0);assert.equal(JSON.stringify(s),before);
});
test('sequencing or changed care invalidates an old breeding confirmation',()=>{
 const s=funded(),planned=reviewBreeding(s,'rex','raptor',species,{},now);assert.equal(planned.ok,true,planned.reason);const sequenced=apply(s,{kind:'sequence',key:'rex'});
 for(const next of [sequenced,apply(s,{kind:'legacy',key:'nursery'})]){let rolled=0;const r=reviewedBreedingAction({planned,catalog:species,readSave:()=>next,commit:fn=>fn(next),clock:()=>now,random:()=>{rolled++;return .1;}});assert.equal(r.ok,false);assert.equal(rolled,0);}
});
test('full backup, import and compact persistence retain perks, claims, alleles and balances',()=>{
 let s=apply(apply(apply(habitatSave(),{kind:'habitat',key:'Forest'}),{kind:'mastery',key:'rex',node:'fang'}),{kind:'sequence',key:'rex'});s=apply(s,{kind:'legacy',key:'nursery'});s.dinos.filter(d=>d.owned).forEach(d=>d.behaviour='bold');const raw=encodeSave(s);assert.ok(raw.saveEncoding);assert.equal(validateCloudSave(raw),null);
 const restored=restore(raw,now),backup=createDeviceBackup(s),imported=inspectSaveImport(JSON.parse(backup.contents),backup.contents,now).restored;
 for(const copy of [decodeSave(raw),restored,imported]){assert.deepEqual(copy.progressionPerks,s.progressionPerks);assert.deepEqual(copy.journey,s.journey);assert.deepEqual(money(copy),money(s));assert.deepEqual(copy.dinos.find(d=>d.id==='rex').recessiveGenome,s.dinos.find(d=>d.id==='rex').recessiveGenome);}
});
test('ordinary cloud saves cannot erase purchases or reroll/erase genomes; respec remains allowed',()=>{
 const s=apply(apply(habitatSave(),{kind:'habitat',key:'Forest'}),{kind:'sequence',key:'rex'});for(const modify of [s=>delete s.progressionPerks,s=>s.progressionPerks.habitats[0]=0,s=>delete s.dinos[0].recessiveGenome,s=>s.dinos[0].recessiveGenome=[2,2],s=>s.dinos=s.dinos.filter(d=>d.id!=='rex')]){const copy=structuredClone(s);modify(copy);assert.ok(progressionTransitionProblem(s,copy));}
 const withLegacy=apply(s,{kind:'legacy',key:'ferocity'}),respec=apply(withLegacy,{kind:'legacy-reset'});assert.equal(progressionTransitionProblem(withLegacy,respec),null);
});
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
test('maximum upgrades, every species tree and every genome fit dense held-job cloud saves without pruning',()=>{
 for(const [label,s] of Object.entries(heldIdentityCapacityCases())){
  s.progressionPerks=emptyProgressionPerks();s.progressionPerks.legacy=[5,5,5];s.progressionPerks.habitats=[3,3,3,3,3];s.journey.earned=[...new Set([...s.journey.earned,...PROGRESSION_GOAL_IDS])];
  for(const sp of species.filter(s=>s.group!=='Hybrids')){s.speciesMastery??={};s.speciesMastery[sp.id]=250;s.progressionPerks.species[sp.id]=31;}
  for(const d of s.dinos)d.recessiveGenome=[1,1];
  for(const run of [s.operations?.active,s.dungeons?.active,s.ancientHunts?.active])if(run?.snapshot){Object.assign(run.snapshot.save,snapshotProgression(s,run.snapshot.crew));for(const d of run.snapshot.party)d.recessiveGenome=[1,1];}
  const encoded=encodeSave(s);assert.ok(Buffer.byteLength(JSON.stringify(encoded))<=MAX_SAVE_BYTES,label);assert.equal(validateCloudSave(encoded),null,label);const restored=restore(encoded,now);assert.deepEqual(restored.progressionPerks,s.progressionPerks);assert.deepEqual(restored.dinos.map(d=>d.recessiveGenome),s.dinos.map(d=>d.recessiveGenome));
 }
});
