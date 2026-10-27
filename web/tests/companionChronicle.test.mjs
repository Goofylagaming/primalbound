import {FOSSIL_RECOVERY_SPECIES} from '../src/fossilRecovery.js';
import {EQUIPMENT} from '../src/equipmentCatalog.js';
import {REGIONAL_IDS,REGIONAL_STEP_CAP} from '../src/regionalConditionState.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species,biomes,encounters} from '../src/game.js';
import {freshChronicle,normalizeChronicle,recordCompanionDeed,renameCompanion,chooseCompanionTitle,earnedAccolades,CHRONICLE_LIMIT,DEED_CAP} from '../src/companionChronicle.js';
import {dispatchMission,quoteMission,collectMissions,recallMission,missionJobToken} from '../src/sanctuaryMissions.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {reviewDungeonRun,beginDungeonRun,startDungeonFloor,createDungeonBattle,resolveDungeonFloor,collectDungeonRun} from '../src/dungeonRuns.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
import {reviewAncientHunt,beginAncientHunt,startAncientBattle,resolveAncientBattle,collectAncientHunt} from '../src/ancientHunts.js';
import {createDeviceBackup,inspectSaveImport} from '../src/saveTransfer.js';
import {PRIME_FRONTIER_HUNTS,finishPrimeFrontierBattle} from '../src/primeFrontier.js';
import {repeatStage} from '../src/progression.js';
import {completePrimeTrial,PRIME_TRIALS} from '../src/primeTrials.js';
import {challengeTitan} from '../src/legacySystems.js';
import {breedEgg,hatchEgg,lineageRecord} from '../src/breeding.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
const now=1793070000000;
function trained(){const s=newSave(now);s.stage=10001;s.bones=100000;s.idle.herbs=10000;s.idle.stones=10000;s.dinos=s.dinos.map(d=>({...d,owned:d.owned||d.id==='spino',level:100,prime:true}));return s;}
const deed=(save,extra={})=>recordCompanionDeed(save,{kind:'campaign',sourceId:'battle-1',target:'Grove Guardian',crew:['rex','tri'],guardian:true,at:now,...extra});
const economic=s=>JSON.stringify({...s,companionChronicle:undefined});
const freeze=x=>{if(x&&typeof x==='object'&&!Object.isFrozen(x)){Object.freeze(x);Object.values(x).forEach(freeze);}return x;};
test('legacy campaigns gain no invented individual history, even with completed endgame trophies',()=>{
 const old=trained();delete old.companionChronicle;old.version=16;old.wins=100000;old.primeFrontier=31;const before=JSON.stringify(old),loaded=restore(old,now);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.deepEqual(loaded.companionChronicle,freshChronicle());assert.equal(loaded.stage,10001);assert.equal(loaded.wins,100000);assert.equal(JSON.stringify(old),before);assert.equal(validateCloudSave(loaded),null);
});
test('deeds are pure, bounded, deduplicated and cosmetic, with explicit participating identities',()=>{
 const s=freeze(newSave(now)),next=deed(s);assert.equal(economic(next),economic(s));assert.equal(next.companionChronicle.records.rex.campaign,1);assert.equal(next.companionChronicle.records.tri.guardians,1);assert.equal(next.companionChronicle.records.raptor,undefined);assert.equal(deed(next),next);
 for(const change of [{crew:['rex','rex']},{crew:['rex','spino']},{crew:[]},{amount:11},{amount:NaN},{kind:'guardians'},{sourceId:''},{target:'<bad>'},{at:Infinity}])assert.equal(deed(s,change),s);
});
test('history stays in insertion order through backwards clocks and prunes at forty while totals remain',()=>{
 let s=newSave(now);for(let i=0;i<100;i++)s=deed(s,{sourceId:'battle-'+i,at:now-i});
 assert.equal(s.companionChronicle.recent.length,CHRONICLE_LIMIT);assert.equal(s.companionChronicle.records.rex.campaign,100);assert.ok(s.companionChronicle.recent.every(e=>e.at===now));assert.equal(s.companionChronicle.recent[0].id,'campaign:battle-60');
 const loaded=restore(JSON.parse(JSON.stringify(s)),now);assert.deepEqual(loaded.companionChronicle,s.companionChronicle);assert.equal(validateCloudSave(loaded),null);
});
test('normalization drops unknown owners and malformed metadata without fabricating honours',()=>{
 const s=newSave(now),state=normalizeChronicle({records:{rex:{campaign:DEED_CAP+1,guardians:-1,sweeps:'100',since:NaN,title:'ancient-witness'},spino:{ancients:3},ghost:{campaign:4}},recent:[{id:'x',kind:'campaign',target:'Bad',crew:['ghost'],at:now,amount:1}]},s.dinos);
 assert.equal(state.records.rex.campaign,DEED_CAP);assert.equal(state.records.rex.guardians,undefined);assert.equal(state.records.rex.sweeps,undefined);assert.equal(state.records.rex.title,undefined);assert.equal(state.records.spino,undefined);assert.deepEqual(state.recent,[]);
 assert.equal(deed({...s,companionChronicle:state}).companionChronicle.records.rex.campaign,DEED_CAP);
});
test('names and titles belong to individuals and never change stats, currency, species or parent identities',()=>{
 let s=trained();const renamed=renameCompanion(s,'rex','  Amber   King  ');assert.equal(renamed.ok,true);s=renamed.save;assert.equal(s.dinos.find(d=>d.id==='rex').name,'Amber King');assert.equal(restore(s,now).dinos.find(d=>d.id==='rex').name,'Amber King');
 for(const name of ['', 'x', 'a'.repeat(25),'<rex>',null,'rex\u0000bad'])assert.equal(renameCompanion(s,'rex',name).ok,false);assert.equal(renameCompanion(newSave(now),'spino','New name').ok,false);
 assert.equal(chooseCompanionTitle(s,'rex','ancient-witness').ok,false);s=deed(s);const selected=chooseCompanionTitle(s,'rex','trail-companion');assert.equal(selected.ok,true);assert.equal(economic(selected.save),economic(s));assert.equal(selected.save.companionChronicle.records.tri.title,undefined);assert.equal(chooseCompanionTitle(selected.save,'rex',null).save.companionChronicle.records.rex.title,undefined);
 const bred=breedEgg(s,'rex','raptor',species,now,()=>.3);assert.equal(bred.ok,true,bred.reason);const egg=bred.save.hatchery.eggs[0],hatched=hatchEgg(bred.save,egg.id,species,egg.readyAt);assert.equal(hatched.ok,true);const child=hatched.save.dinos.find(d=>d.id.startsWith('bred-'));assert.deepEqual(lineageRecord(hatched.save,child.id).parents.map(d=>d.id),['rex','raptor']);assert.equal(hatched.save.companionChronicle.records[child.id],undefined);
});
test('returned missions credit their dispatched crew only at collection, never on recall',()=>{
 let s=trained();s.active=['rex','tri'];s.formation=['rex','tri'];const quote=quoteMission(s,'fernwood-foraging',['raptor'],species,now),sent=dispatchMission(s,'fernwood-foraging',['raptor'],quote.token,species,now);assert.equal(sent.ok,true,sent.reason);assert.deepEqual(sent.save.companionChronicle,freshChronicle());
 const recalled=recallMission(sent.save,sent.job.id,missionJobToken(sent.job),now+1);assert.equal(recalled.ok,true);assert.deepEqual(recalled.save.companionChronicle,freshChronicle());
 const collected=collectMissions(sent.save,[sent.job.id],sent.job.readyAt);assert.equal(collected.ok,true);assert.equal(collected.save.companionChronicle.records.raptor.missions,1);assert.equal(collected.save.companionChronicle.records.rex,undefined);assert.equal(collectMissions(collected.save,[sent.job.id],sent.job.readyAt).ok,false);
});
test('routes credit the frozen crew only after full extraction; partial and interrupted returns earn no completion',()=>{
 let s=trained();const plan=operationReview(s,{typeId:'survey',biomeId:biomes[0].id,modifierId:'none',supply:'none',crew:['rex','tri']},{biomes,encounters});s=dispatchOperation(s,plan,now).save;const id=s.operations.active.id;
 s=startOperationNode(s,id).save;s=resolveOperationNode(s,id,true).save;assert.deepEqual(extractOperation(s,id).save.companionChronicle,freshChronicle());
 while(s.operations.active.status!=='ready'){s=startOperationNode(s,id).save;s=resolveOperationNode(s,id,true).save;}
 assert.deepEqual(s.companionChronicle,freshChronicle());s={...s,active:['raptor'],formation:['raptor']};const result=extractOperation(s,id);assert.equal(result.ok,true);assert.equal(result.save.companionChronicle.records.rex.routes,1);assert.equal(result.save.companionChronicle.records.raptor,undefined);assert.equal(extractOperation(result.save,id).ok,false);
});
function dungeonReady(){let s=trained(),planned=reviewDungeonRun(s,DUNGEONS[0].id,now,()=>.5);s=beginDungeonRun(s,planned,now).save;for(let i=0;i<5;i++){const run=s.dungeons.active,started=startDungeonFloor(s,run.id);s=resolveDungeonFloor(started.save,run.id,i,{...createDungeonBattle(run),ended:true,victory:true,enemyHP:0}).save;}return s;}
test('dungeon honours wait behind the original inventory gate and follow the original crew',()=>{
 let s=dungeonReady();const id=s.dungeons.active.id;assert.deepEqual(s.companionChronicle,freshChronicle());const full={...s,inventory:{...s.inventory,items:Array.from({length:120},(_,i)=>({uid:'test-'+i,baseId:'bark-plating',level:1}))}};assert.equal(collectDungeonRun(full,id,now).ok,false);assert.deepEqual(full.companionChronicle,freshChronicle());
 s={...s,active:['spino'],formation:['spino']};const result=collectDungeonRun(s,id,now);assert.equal(result.ok,true,result.reason);assert.equal(result.save.companionChronicle.records.rex.dungeons,1);assert.equal(result.save.companionChronicle.records.spino,undefined);assert.equal(collectDungeonRun(result.save,id,now).ok,false);
});
test('sweeps, Prime Trials and Titans distinguish real battle types and use the supplied battle crew',()=>{
 const s=trained(),swept=repeatStage(s,encounters[9],5,now);assert.equal(swept.ok,true);assert.equal(swept.save.companionChronicle.records.rex.sweeps,5);assert.equal(swept.save.companionChronicle.records.rex.guardians,undefined);assert.equal(repeatStage(s,encounters[9],99,now).ok,false);
 const trial=completePrimeTrial(s,PRIME_TRIALS[0].id,now,['rex','spino']);assert.equal(trial.ok,true,trial.reason);assert.equal(trial.save.companionChronicle.records.spino.trials,1);assert.equal(trial.save.companionChronicle.records.tri,undefined);
 const titan=challengeTitan(s,0,Number.MAX_SAFE_INTEGER,biomes,encounters,now);assert.equal(titan.ok,true);assert.equal(titan.save.companionChronicle.records.rex.titans,1);assert.equal(challengeTitan(titan.save,0,Number.MAX_SAFE_INTEGER,biomes,encounters,now).ok,false);
});
test('Ancient honours wait for collection and keep downed participants from the actual frozen pack',()=>{
 let s=trained(),id='moss-crowned-colossus';s.ancientHunts.records[id]={surveyed:true,trails:1,analyzed:true,attempts:0,clears:0};s.researchArchive={insight:100,projects:{'ancient-studies':3},fossils:Object.fromEntries(species.slice(0,15).map(d=>[d.id,{skull:1,vertebra:1,limb:1,'rare-specimen':1}]))};const planned=reviewAncientHunt(s,id,now);assert.equal(planned.ok,true,planned.reason);s=beginAncientHunt(s,planned,now).save;const run=s.ancientHunts.active,started=startAncientBattle(s,run.id);const battle={...started.battle,units:started.battle.units.map((u,i)=>({...u,hp:i===0?0:u.hp})),ended:true,victory:true,enemyHP:0};s=resolveAncientBattle(started.save,run.id,battle).save;assert.deepEqual(s.companionChronicle,freshChronicle());
 s={...s,active:['spino'],formation:['spino']};const result=collectAncientHunt(s,run.id,now);assert.equal(result.ok,true);assert.equal(result.save.companionChronicle.records.rex.ancients,1);assert.equal(result.save.companionChronicle.records.spino,undefined);assert.ok(earnedAccolades(result.save.companionChronicle.records.tri).some(a=>a.id==='ancient-witness'));assert.equal(collectAncientHunt(result.save,run.id,now).ok,false);
});

test('a fully populated individual ledger fits the unchanged cloud budget and retains distinct offspring',t=>{
 let s=trained();s.dinos=s.dinos.map(d=>({...d,owned:true}));const bred=breedEgg(s,'rex','raptor',species,now,()=>.3),egg=bred.save.hatchery.eggs[0],hatched=hatchEgg(bred.save,egg.id,species,egg.readyAt);assert.equal(hatched.ok,true);s=hatched.save;const template=s.dinos.find(d=>d.id.startsWith('bred-'));s.dinos=s.dinos.filter(d=>!d.id.startsWith('bred-'));
 for(let i=0;i<20;i++)s.dinos.push({...template,id:'bred-'+i.toString(16).padStart(32,'0'),name:'Distinct Companion '+i});
 for(const d of s.dinos){for(const kind of ['campaign','sweeps','missions','routes','dungeons','ancients','trials','frontier','titans'])s=recordCompanionDeed(s,{kind,sourceId:d.id+'-'+kind,target:'A'.repeat(100),crew:[d.id],amount:10,at:now});}
 s.companionChronicle.records=Object.fromEntries(s.dinos.map(d=>[d.id,{since:now,campaign:DEED_CAP,guardians:DEED_CAP,sweeps:DEED_CAP,missions:DEED_CAP,routes:DEED_CAP,dungeons:DEED_CAP,ancients:DEED_CAP,trials:DEED_CAP,frontier:DEED_CAP,titans:DEED_CAP,title:'guardian-veteran',builds:Array.from({length:3},(_,slot)=>({slot,name:'龍'.repeat(24),ranks:[5,5,0]}))}]));
 s.regionalConditions={version:1,steps:Object.fromEntries(REGIONAL_IDS.map(id=>[id,REGIONAL_STEP_CAP]))};
 s.regionalResearch={version:1,records:Object.fromEntries(REGIONAL_IDS.map(id=>[id,{points:1000000,returns:1000000,survey:true,recover:true,outlooks:15,projects:3,lastOperation:999999999}]))};
 s.fieldOpportunities={version:1,steps:Object.fromEntries(REGIONAL_IDS.map(id=>[id,1000000]))};
 s.trophyHall={display:Array.from({length:6},(_,i)=>'unknown:'+String(i)+'x'.repeat(91))};
 s.equipmentBuilds={version:1,builds:Array.from({length:5},(_,slot)=>({slot,name:'龍'.repeat(24),crew:['rex','tri','raptor'],gear:Array.from({length:3},(_,i)=>Object.fromEntries(['fang','hide','relic'].map((key,j)=>[key,'龍'.repeat(98)+String(i*3+j).padStart(2,'0')])))}))};
 const largest=EQUIPMENT.reduce((a,b)=>a.id.length>b.id.length?a:b);s.facilities={version:1,levels:{storehouse:3,workbench:3,nursery:3}};
 s.inventory={items:Array.from({length:180},(_,i)=>({uid:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),baseId:largest.id,level:10,obtainedAt:now,locked:true})),equipped:{}};s.inventory.equipped=Object.fromEntries(s.dinos.slice(0,180).map((d,i)=>[d.id,{[largest.slot]:s.inventory.items[i].uid}]));
 s.researchArchive={insight:999999,fossilCount:FOSSIL_RECOVERY_SPECIES.length*4,projects:{biology:3,logistics:3,craftsmanship:3,'guardian-studies':3,'ancient-studies':3},fossils:Object.fromEntries(FOSSIL_RECOVERY_SPECIES.map(d=>[d.id,{skull:999999,vertebra:999999,limb:999999,'rare-specimen':999999}]))};
 const loaded=restore(JSON.parse(JSON.stringify(s)),now);assert.equal(Object.keys(loaded.companionChronicle.records).length,s.dinos.length);assert.equal(loaded.inventory.items.length,180);assert.equal(Object.keys(loaded.researchArchive.fossils).length,166);assert.equal(loaded.equipmentBuilds.builds.length,5);assert.deepEqual(loaded.equipmentBuilds,s.equipmentBuilds);assert.equal(loaded.companionChronicle.recent.length,40);assert.ok(Object.values(loaded.companionChronicle.records).every(record=>record.builds.length===3&&record.builds.every(build=>build.name==='龍'.repeat(24))));assert.equal(validateCloudSave(loaded),null);assert.ok(Buffer.byteLength(JSON.stringify(loaded))<MAX_SAVE_BYTES);
 t.diagnostic(JSON.stringify({capacityBytes:Buffer.byteLength(JSON.stringify(loaded)),limit:MAX_SAVE_BYTES,individuals:loaded.dinos.length,items:loaded.inventory.items.length,fossilSpecies:Object.keys(loaded.researchArchive.fossils).length}));
});

test('the Frontier controller credits its battle crew after the selected pack changes',()=>{
 const s=trained();s.primeTrials.clears=Object.fromEntries(PRIME_TRIALS.map(t=>[t.id,1]));s.dinos.find(d=>d.id==='stego').owned=true;s.active=['rex','stego','raptor'];s.formation=[...s.active];let saved=s,shown;
 const result=finishPrimeFrontierBattle({save:s,combat:{primeFrontierId:PRIME_FRONTIER_HUNTS[0].id},progressed:{units:['rex','tri','raptor'].map(id=>({id})),feed:[]},encounters,setSave:fn=>{saved=fn(saved)},setCombat:value=>{shown=value},showMessage:()=>{}});
 assert.equal(result,true);assert.equal(saved.companionChronicle.records.tri.frontier,1);assert.equal(saved.companionChronicle.records.stego,undefined);assert.equal(shown.frontierFirstClear,true);
});
test('device backup/import preserves earned personal titles and names without adding deeds',()=>{
 let s=deed(newSave(now));s=renameCompanion(s,'rex','Amber King').save;s=chooseCompanionTitle(s,'rex','trail-companion').save;const backup=createDeviceBackup(s,new Date(now).toISOString()),raw=JSON.parse(backup.contents);
 const imported=inspectSaveImport(raw,backup.contents,now);assert.ok(imported.restored);assert.deepEqual(imported.restored.companionChronicle,s.companionChronicle);assert.equal(imported.restored.dinos.find(d=>d.id==='rex').name,'Amber King');assert.equal(imported.restored.bones,s.bones);assert.equal(validateCloudSave(imported.restored),null);
});
