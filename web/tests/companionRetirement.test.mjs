import {recordCompanionDeed} from '../src/companionChronicle.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore,species,encounters,biomes} from '../src/game.js';
import {reviewRetirement,applyRetirement} from '../src/companionRetirement.js';
import {companionRecordAction} from '../src/companionRecordActions.js';
import {togglePackMember,storePackPreset,applyPackPreset,presetToken,packPresetsView} from '../src/packPresets.js';
import {quoteMission,dispatchMission} from '../src/sanctuaryMissions.js';
import {operationReview,dispatchOperation} from '../src/expeditionOperations.js';
import {reviewDungeonRun,beginDungeonRun,dungeonCrewSnapshot} from '../src/dungeonRuns.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
import {reviewAncientHunt,beginAncientHunt,ANCIENT_HUNTS} from '../src/ancientHunts.js';
import {breedingPlan,breedEgg,hatchEgg} from '../src/breeding.js';
import {autoEquipBest} from '../src/equipment.js';
import {createBattle} from '../src/combatV2.js';
import {repeatStage} from '../src/progression.js';
import {challengeTitan} from '../src/legacySystems.js';
import {preparePrimeTrial} from '../src/primeTrials.js';
import {preparePrimeFrontier} from '../src/primeFrontier.js';
import {prepareTraining,trainingPacks,trainingStateKey} from '../src/trainingGrounds.js';
import {sanctuaryView,companionCardStats} from '../src/sanctuaryView.js';
import {serializeSave} from '../src/saveEncoding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=1793070000000;
const retire=(s,id='rex',target=true,context={},time=now)=>applyRetirement(s,reviewRetirement(s,id,target,context,time),context,time);
function ready(){const s=newSave(now);s.active=['tri','raptor'];s.formation=[...s.active];s.stage=10001;s.bones=1000000;s.idle.herbs=s.idle.stones=1000;s.dinos=s.dinos.map(d=>({...d,level:100}));s.researchArchive.projects={'ancient-studies':3,craftsmanship:1};s.researchArchive.fossils=Object.fromEntries(species.slice(0,30).map(x=>[x.id,{skull:1}]));const id=ANCIENT_HUNTS[0].id;s.ancientHunts.records[id]={...s.ancientHunts.records[id],surveyed:true,trails:1,analyzed:true};return s;}
const operation=s=>operationReview(s,{typeId:'survey',modifierId:'none',supply:'field',crew:['rex'],biomeId:biomes[0].id},{biomes,encounters});
test('retirement and return are free, exact and non-deleting across investment, history, gear and favourite records',()=>{
 let s=ready();s.hatchery.favorites=['rex'];s.dinos[0]={...s.dinos[0],name:'Keepsake',behaviour:'bold',prime:true,primeGrowth:25,talents:{ferocity:5,fortitude:5,instinct:0}};s.primeTrials.clears['prime-trial-1']=1;s=recordCompanionDeed(s,{kind:'campaign',sourceId:'retirement-history',target:'Wild Compys',crew:['rex','tri'],amount:10,bonded:true,at:now});s.companionChronicle.records.rex.builds=[{slot:0,name:'Kept build',ranks:[5,5,0]}];s=storePackPreset(s,'Original team',['rex','tri','raptor']).save;const before=JSON.stringify(s),stats=companionCardStats(s.dinos[0],s.inventory),r=retire(s);assert.equal(r.ok,true,r.reason);const expected=structuredClone(s);expected.dinos.find(d=>d.id==='rex').retired=true;assert.deepEqual(r.save,expected);assert.equal(JSON.stringify(s),before);assert.deepEqual(companionCardStats(r.save.dinos[0],r.save.inventory),stats);assert.equal(r.save.dinos.filter(d=>d.owned).length,s.dinos.filter(d=>d.owned).length);assert.deepEqual(retire(r.save,'rex',false).save,s);for(let i=0;i<100;i++)s=retire(retire(s).save,'rex',false).save;assert.equal(JSON.stringify(s),before);
 const gear=autoEquipBest(r.save,['tri']);assert.equal(gear.ok,false);assert.equal(r.save.inventory.equipped.rex.fang,'starter-weapon');assert.deepEqual((gear.save||r.save).inventory.equipped.rex,r.save.inventory.equipped.rex);assert.equal(sanctuaryView(r.save,{filter:'Retired'}).items[0].dino.id,'rex');assert.ok(!sanctuaryView(r.save,{filter:'Reserve'}).items.some(x=>x.dino.id==='rex'));
});
test('active, battle, preparation, resting parents and every held-assignment kind block review and application',()=>{
 const s=ready(),q=reviewRetirement(s,'rex',true);assert.equal(q.ok,true);assert.equal(reviewRetirement(s,'rex',true,{},NaN).ok,false);const scenarios=[{...s,active:['rex']},{...s,hatchery:{...s.hatchery,cooldowns:{rex:now+10000}}},{...s,missions:{active:[{members:['rex']}]}},{...s,operations:{active:{crew:['rex']}}},{...s,dungeons:{active:{crew:['rex']}}},{...s,ancientHunts:{active:{snapshot:{crew:['rex']}}}}];for(const current of scenarios){assert.equal(reviewRetirement(current,'rex',true,{},now).ok,false);assert.equal(applyRetirement(current,q,{},now).ok,false);}
 for(const c of [{battleActive:true},{battlePreparing:true}]){assert.equal(reviewRetirement(s,'rex',true,c).ok,false);assert.equal(applyRetirement(s,q,c).ok,false);}
 const mq=quoteMission(s,'fernwood-foraging',['rex'],species,now),sent=dispatchMission(s,'fernwood-foraging',['rex'],mq.token,species,now);assert.equal(sent.ok,true);assert.equal(reviewRetirement(sent.save,'rex',true,{},now+31536000000).ok,false);
});
test('real operation, dungeon and Ancient frozen crews cannot be retired after changing the live pack',()=>{
 const s=ready(),oq=operation(s),op=dispatchOperation(s,oq,now);assert.equal(op.ok,true,op.reason);const battlePack={...s,active:['rex'],formation:['rex']},dq=reviewDungeonRun(battlePack,DUNGEONS[0].id,now,()=>.3),d=beginDungeonRun(battlePack,dq,now);assert.equal(d.ok,true,d.reason);const aq=reviewAncientHunt(battlePack,ANCIENT_HUNTS[0].id,now),a=beginAncientHunt(battlePack,aq,now);assert.equal(a.ok,true,a.reason);for(const held of [op.save,d.save,a.save]){const changed={...held,active:['tri','raptor'],formation:['tri','raptor']};assert.match(reviewRetirement(changed,'rex',true,{},now).reason,/held assignment/);}
});
test('stale, duplicate, mismatched and final-context changes never update the wrong individual',()=>{
 const s=ready(),q=reviewRetirement(s,'rex',true);assert.equal(reviewRetirement(s,'missing',true).ok,false);assert.equal(reviewRetirement(s,'rex','true').ok,false);assert.equal(reviewRetirement({...s,dinos:[...s.dinos,s.dinos[0]]},'rex',true).ok,false);assert.equal(applyRetirement(retire(s).save,q).ok,false);assert.equal(applyRetirement({...s,dinos:s.dinos.map(d=>d.id==='rex'?{...d,name:'Changed'}:d)},q).ok,false);
 let writes=0;assert.equal(companionRecordAction({action:{type:'retirement',id:'tri',planned:q},readSave:()=>s,setSave:()=>writes++}).ok,false);assert.equal(writes,0);let current=s,c={};companionRecordAction({action:{type:'retirement',id:'rex',planned:q},readSave:()=>current,readContext:()=>c,setSave:fn=>{c={battlePreparing:true};current=fn(current);}});assert.equal(current,s);
});
test('retired individuals cannot deploy, dispatch, breed, fight, practise or spend entry stamina',()=>{
 const s=ready(),stored=storePackPreset(s,'Kept team',['rex','tri','raptor']).save,retired=retire(stored).save,before=JSON.stringify(retired),slot=retired.packPresets.slots[0];assert.equal(operation(s).ok,true);assert.equal(breedingPlan(s,'rex','raptor',species,now).ok,true);
 assert.equal(togglePackMember(retired,'rex').ok,false);assert.equal(applyPackPreset(retired,slot.id,presetToken(slot)).ok,false);assert.deepEqual(packPresetsView(retired).slots[0].retired,['rex']);assert.equal(quoteMission(retired,'fernwood-foraging',['rex'],species,now).ok,false);assert.equal(operation(retired).ok,false);assert.equal(breedingPlan(retired,'rex','raptor',species,now).ok,false);assert.equal(breedEgg(retired,'rex','raptor',species,now).ok,false);assert.throws(()=>createBattle(encounters[0],[retired.dinos[0]],retired),/retired/);
 const forged={...retired,active:['rex'],formation:['rex']};assert.equal(dungeonCrewSnapshot(forged),null);assert.equal(reviewDungeonRun(forged,DUNGEONS[0].id,now).ok,false);assert.equal(reviewAncientHunt(forged,ANCIENT_HUNTS[0].id,now).ok,false);assert.equal(prepareTraining(forged,1).ok,false);assert.ok(trainingPacks(retired).find(p=>p.id===slot.id).reason.includes('retired'));assert.notEqual(trainingStateKey(retired),trainingStateKey(stored));
 assert.match(repeatStage(forged,encounters[0],1,now).reason,/retired/);assert.match(challengeTitan(forged,0,1e9,biomes,encounters,now).reason,/retired/);assert.match(preparePrimeTrial(forged,'prime-trial-1',encounters,now).reason,/retired/);assert.match(preparePrimeFrontier(forged,'anything',encounters,now).reason,/retired/);assert.equal(JSON.stringify(retired),before);
});
test('a retired parent keeps existing eggs and lineage while a new hatchling starts available',()=>{
 let s=ready();const bred=breedEgg(s,'rex','raptor',species,now,()=>.3);assert.equal(bred.ok,true,bred.reason);const egg=bred.save.hatchery.eggs[0],afterRest=now+6*3600000+1;s=retire(bred.save,'rex',true,{},afterRest).save;const hatched=hatchEgg(s,egg.id,species,afterRest);assert.equal(hatched.ok,true);const child=hatched.save.dinos.find(d=>d.id.startsWith('bred-'));assert.ok(child);assert.equal(child.retired,undefined);assert.ok(child.parents.includes('rex'));assert.equal(hatched.save.dinos.find(d=>d.id==='rex').retired,true);const returned=retire(hatched.save,'rex',false,{},afterRest).save;returned.dinos=returned.dinos.filter(d=>!d.id.startsWith('bred-')).concat(Array.from({length:20},(_,i)=>({...child,id:'bred-retirement-cap-'+i,retired:true})));assert.match(breedingPlan(returned,'rex','raptor',species,afterRest).reason,/Nursery is full/);
});
test('natural/bred status and held terms survive separate-process clock changes and free return after rollback',()=>{
 let s=ready();s.hatchery.cooldowns.rex=now-1;s=retire(s).save;s.dinos.push({...s.dinos[0],id:'bred-retired-one',speciesId:'rex',name:'Twin',parentA:'rex',parentB:'raptor',generation:1},{...s.dinos[0],id:'bred-active-two',speciesId:'rex',name:'Twin',retired:false});const raw=serializeSave(s),url=new URL('../src/game.js',import.meta.url).href;
 for(const offset of [-31536000000,31536000000]){const p=spawnSync(process.execPath,['--input-type=module','-e',`import fs from 'node:fs';import{restore}from ${JSON.stringify(url)};const s=restore(JSON.parse(fs.readFileSync(0,'utf8')),${now+offset});process.stdout.write(JSON.stringify(s.dinos.filter(d=>d.retired).map(d=>d.id)));`],{input:raw,encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.deepEqual(JSON.parse(p.stdout),['rex','bred-retired-one']);}
 const loaded=restore(JSON.parse(raw),now-31536000000);assert.equal(retire(loaded,'rex',false,{},now-31536000000).ok,true);assert.equal(validateCloudSave(s),null);
});
test('malformed, ambiguous, old-version or active/held retirement imports reject without repairing progress',()=>{
 const s=retire(ready()).save;for(const alter of [x=>x.dinos[0].retired='yes',x=>x.dinos[0].retired=null,x=>x.active=['rex'],x=>x.missions.active=[{members:['rex']}],x=>x.dinos.push({...x.dinos[0]}),x=>x.version=25,x=>x.operations={active:{snapshot:{party:[{retired:true}]}}}]){const bad=structuredClone(s);alter(bad);const raw=JSON.stringify(bad);assert.throws(()=>restore(bad,now));assert.equal(JSON.stringify(bad),raw);assert.ok(validateCloudSave(bad));}
 const unknown=structuredClone(s);unknown.dinos.push({id:'unknown-owned',owned:true,retired:true});assert.throws(()=>restore(unknown,now));
 const old={...newSave(now),version:25};assert.ok(restore(old,now).dinos.every(d=>!d.retired));
});
