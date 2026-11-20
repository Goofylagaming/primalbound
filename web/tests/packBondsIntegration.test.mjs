import {packBondPairs,sharedVentures} from '../src/packBonds.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore,encounters,biomes,species} from '../src/game.js';
import {creditPackBonds,normalizePackBonds} from '../src/packBondState.js';
import {operationReview,dispatchOperation,startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {reviewDungeonRun,beginDungeonRun,startDungeonFloor,createDungeonBattle,resolveDungeonFloor,collectDungeonRun} from '../src/dungeonRuns.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
import {reviewAncientHunt,beginAncientHunt,startAncientBattle,resolveAncientBattle,collectAncientHunt} from '../src/ancientHunts.js';
import {quoteMission,dispatchMission,collectMissions} from '../src/sanctuaryMissions.js';
import {repeatStage} from '../src/progression.js';
import {breedEgg,hatchEgg} from '../src/breeding.js';
import {encodeSave,serializeSave} from '../src/saveEncoding.js';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {startOperationEncounter} from '../src/operationsController.js';
import {inventoryCapacity} from '../src/facilityState.js';
const now=1793070000000;
function trained(){let s=newSave(now);s.stage=10001;s.bones=100000;s.idle.herbs=10000;s.idle.stones=10000;s.dinos=s.dinos.map(d=>({...d,owned:d.owned||d.id==='spino',level:100,prime:true}));s.researchArchive={insight:100,projects:{biology:3,logistics:3,'guardian-studies':3,'ancient-studies':3}};return s;}
function credit(s,n=3,crew=s.active){for(let i=0;i<n;i++)s=creditPackBonds(s,crew);return s;}
const plan=(s,extra={})=>operationReview(s,{typeId:'survey',modifierId:'none',biomeId:biomes[0].id,supply:'none',crew:['rex','tri','raptor'],...extra},{biomes,encounters});
function send(s,extra={}){const r=dispatchOperation(s,plan(s,extra),now);assert.equal(r.ok,true,r.reason);return r.save;}
function win(b,e){for(let i=0;i<300&&!b.ended;i++)b=advanceBattle(b,e,()=>.1);assert.equal(b.victory,true);return b;}
function finish(s){const id=s.operations.active.id;while(s.operations.active.status!=='ready'){const started=startOperationNode(s,id);assert.equal(started.ok,true,started.reason);const b=win(createBattle(started.encounter,started.snapshot.party,started.snapshot.save),started.encounter);s=resolveOperationNode(started.save,id,b.victory).save;}return s;}
test('ordinary operation bonus is strongest-only, capped and absent from Challenges/Prime Territory',()=>{
 let s=trained(),plain=plan(s);assert.equal(plain.ok,true);assert.equal(plain.review.packBond,undefined);
 for(const [ventures,bonus] of [[3,.01],[10,.02],[25,.03]]){const bonded=credit(s,ventures),r=plan(bonded);assert.equal(r.review.packBond.rareBonus,bonus);assert.ok(Math.abs(r.review.rareChance-plain.review.rareChance-bonus)<1e-12);assert.equal(r.review.packBond.pair.length,2);assert.equal(plan(bonded,{typeId:'recover',supply:'survey'}).review.rareChance,.42);assert.equal(plan(bonded,{modifierId:'prime-territory'}).review.packBond,undefined);assert.equal(plan(bonded,{challengeId:'prime-less-pursuit',crew:['rex','tri']}).ok,false);const noPrime={...bonded,dinos:bonded.dinos.map(d=>({...d,prime:false}))};assert.equal(plan(noPrime,{challengeId:'prime-less-pursuit',crew:['rex','tri']}).review.packBond,undefined);}
 const unselected=credit(s,25,['rex','spino']);assert.deepEqual(plan(unselected),plain);
});
test('dispatch rejects stale or forged bond quotes and held terms survive later bonding/research/pack changes',()=>{
 const s=credit(trained()),quote=plan(s),changed=credit(s,7);assert.equal(dispatchOperation(changed,quote,now).ok,false);
 const forged=structuredClone(quote);forged.review.packBond.rareBonus=.99;assert.equal(dispatchOperation(s,forged,now).ok,false);
 let held=send(s),original=structuredClone(held.operations.active);held=credit(held,30);held.active=['spino'];held.formation=['spino'];held.researchArchive.projects.biology=0;
 assert.deepEqual(held.operations.active,original);assert.equal(startOperationNode(held,original.id).ok,true);
 for(const mutate of [op=>delete op.packBond,op=>op.packBond.ventures++,op=>op.rareChance=.42,op=>op.nodes[0].bones++,op=>op.nodes[0]=null,op=>op.crew={},op=>op.cargo=[{bones:99999}],op=>op.snapshot.crew.reverse()]){const bad=structuredClone(held);mutate(bad.operations.active);const before=JSON.stringify(bad);assert.equal(startOperationNode(bad,original.id).ok,false);assert.equal(extractOperation(bad,original.id).ok,false);assert.equal(JSON.stringify(bad),before);}
 const old=send(trained());old.version=23;const oldTerms=structuredClone(old.operations.active),loaded=restore(old,now);assert.equal(loaded.operations.active.packBond,undefined);assert.deepEqual(credit(loaded,25).operations.active,oldTerms);
});
test('real full field battles credit the dispatched crew only in a successful atomic extraction',()=>{
 const prepared=trained();prepared.stage=10;let s=send(prepared),id=s.operations.active.id;const starting=structuredClone(s.packBonds);
 const partial=resolveOperationNode(startOperationNode(s,id).save,id,true).save;assert.deepEqual(extractOperation(partial,id).save.packBonds,starting);assert.deepEqual(extractOperation(s,id).save.packBonds,starting);
 s=finish(s);assert.deepEqual(s.packBonds,starting);const full={...s,bones:Number.MAX_SAFE_INTEGER},raw=JSON.stringify(full);assert.equal(extractOperation(full,id).ok,false);assert.equal(JSON.stringify(full),raw);
 s.active=['spino'];s.formation=['spino'];const result=extractOperation(s,id);assert.equal(result.ok,true,result.reason);assert.ok(packBondPairs(result.save,['rex','tri','raptor']).every(p=>p.ventures===1));assert.equal(sharedVentures(result.save.packBonds,'rex','spino'),0);assert.equal(extractOperation(result.save,id).ok,false);
 const failed=resolveOperationNode(startOperationNode(send(prepared),id).save,id,false).save;assert.deepEqual(extractOperation(failed,id).save.packBonds,starting);
});
test('dungeon and Ancient credits include downed original crew and wait behind reward capacity checks',()=>{
 let s=trained(),r=beginDungeonRun(s,reviewDungeonRun(s,DUNGEONS[0].id,now,()=>.3),now);assert.equal(r.ok,true,r.reason);s=r.save;const id=r.run.id;
 for(let i=0;i<5;i++){const run=s.dungeons.active,started=startDungeonFloor(s,id);const b=win(createDungeonBattle(run),run.encounters[i]);b.units[0].hp=0;s=resolveDungeonFloor(started.save,id,i,b).save;}
 assert.equal(s.packBonds.pairs,'');const blocked={...s,inventory:{...s.inventory,items:Array.from({length:inventoryCapacity(s)},(_,i)=>({uid:'full-'+i,baseId:'bark-plating',level:1}))}};assert.equal(collectDungeonRun(blocked,id,now).ok,false);assert.equal(blocked.packBonds.pairs,'');const collected=collectDungeonRun({...s,active:['spino'],formation:['spino']},id,now);assert.equal(collected.ok,true,collected.reason);assert.equal(sharedVentures(collected.save.packBonds,'rex','tri'),1);assert.equal(collectDungeonRun(collected.save,id,now).ok,false);
 s=trained();const target='moss-crowned-colossus';s.ancientHunts.records[target]={surveyed:true,trails:1,analyzed:true,attempts:0,clears:0};s.researchArchive.fossils=Object.fromEntries(species.slice(0,15).map(d=>[d.id,{skull:1,vertebra:1,limb:1,'rare-specimen':1}]));r=beginAncientHunt(s,reviewAncientHunt(s,target,now),now);assert.equal(r.ok,true,r.reason);const started=startAncientBattle(r.save,r.run.id),battle=win(started.battle,r.run.encounter);battle.units[0].hp=0;s=resolveAncientBattle(started.save,r.run.id,battle).save;assert.equal(s.packBonds.pairs,'');const overflow={...s,bones:Number.MAX_SAFE_INTEGER};assert.equal(collectAncientHunt(overflow,r.run.id,now).ok,false);assert.equal(overflow.packBonds.pairs,'');const won=collectAncientHunt({...s,active:['spino'],formation:['spino']},r.run.id,now);assert.equal(won.ok,true,won.reason);assert.equal(sharedVentures(won.save.packBonds,'rex','tri'),1);assert.equal(collectAncientHunt(won.save,r.run.id,now).ok,false);
});
test('idle missions and sweeps grant no bonds; distinct hatchlings append without inheriting parent relationships',()=>{
 let s=credit(trained(),10),parent=structuredClone(s.packBonds),quote=quoteMission({...s,active:['rex'],formation:['rex']},'fernwood-foraging',['tri','raptor'],species,now),sent=dispatchMission({...s,active:['rex'],formation:['rex']},'fernwood-foraging',['tri','raptor'],quote.token,species,now);assert.equal(sent.ok,true,sent.reason);const done=collectMissions(sent.save,[sent.job.id],sent.job.readyAt);assert.equal(done.ok,true);assert.deepEqual(done.save.packBonds,parent);assert.deepEqual(repeatStage(s,encounters[0],5,now).save.packBonds,parent);
 const bred=breedEgg(s,'rex','raptor',species,now,()=>.3),egg=bred.save.hatchery.eggs[0],hatched=hatchEgg(bred.save,egg.id,species,egg.readyAt);assert.equal(hatched.ok,true);const child=hatched.save.dinos.find(d=>d.id.startsWith('bred-'));assert.deepEqual(hatched.save.packBonds,parent);s=creditPackBonds(hatched.save,[child.id,'rex']);assert.equal(sharedVentures(s.packBonds,child.id,'rex'),1);assert.equal(sharedVentures(s.packBonds,child.id,'raptor'),0);assert.equal(sharedVentures(s.packBonds,'rex','raptor'),10);assert.deepEqual(s.packBonds.members.slice(0,parent.members.length),parent.members);
});
test('bond metadata changed while combat loads cannot launch a stale battle',async()=>{
 let s=send(credit(trained())),resolve,engineReady=new Promise(r=>resolve=r),shown=false,message='';
 const pending=startOperationEncounter({id:s.operations.active.id,save:s,readSave:()=>s,combat:null,battleStartLock:{current:false},setBattlePreparing:()=>{},setSave:fn=>{s=fn(s);},setCombat:()=>{shown=true;},setPaused:()=>{},loadCombatEngine:()=>engineReady,showMessage:m=>{message=m;}});
 s=structuredClone(s);s.operations.active.packBond.rank=3;resolve({createBattle});await pending;assert.equal(shown,false);assert.match(message,/changed/);assert.equal(s.operations.active.nodeStarted,false);
});
test('dense 192-member relationships and simultaneous held jobs fit cloud cap and survive separate-process clock reloads',()=>{
 let s=heldIdentityCapacityCases().stacked,members=s.dinos.filter(d=>d.owned).map(d=>d.id);assert.equal(members.length,192);s.packBonds={version:1,members,pairs:'_'.repeat(18336)};s.operations.active=null;s=send(s,{typeId:'deep-route'});const encoded=encodeSave(s),bytes=Buffer.byteLength(JSON.stringify(encoded));assert.ok(bytes<MAX_SAVE_BYTES,bytes+' exceeds cap');assert.equal(validateCloudSave(encoded),null);assert.equal(restore(encoded,now).packBonds.pairs.length,18336);const bad=structuredClone(encoded);bad.packBonds.pairs+='A';assert.ok(validateCloudSave(bad));
 for(const offset of [-31536000000,31536000000]){const code=`import{readFileSync}from'node:fs';import{restore}from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};const s=restore(JSON.parse(readFileSync(0,'utf8')),${now+offset});process.stdout.write(JSON.stringify({bonds:s.packBonds,op:s.operations.active,missions:s.missions,dungeons:s.dungeons,ancients:s.ancientHunts,workshop:s.workshop}));`;const p=spawnSync(process.execPath,['--input-type=module','-e',code],{input:serializeSave(s),encoding:'utf8'});assert.equal(p.status,0,p.stderr);const loaded=restore(s,now+offset);assert.deepEqual(JSON.parse(p.stdout),{bonds:loaded.packBonds,op:loaded.operations.active,missions:loaded.missions,dungeons:loaded.dungeons,ancients:loaded.ancientHunts,workshop:loaded.workshop});assert.equal(startOperationNode(loaded,loaded.operations.active.id).ok,true);}
});

test('JSONB-style object-key reordering preserves a frozen bonded dig and its collection',()=>{
 const reorder=v=>Array.isArray(v)?v.map(reorder):v&&typeof v==='object'?Object.fromEntries(Object.keys(v).sort().reverse().map(k=>[k,reorder(v[k])])):v;
 const s=credit(trained()),held=send(s,{typeId:'recover',modifierId:'fossil-recovery',fossilSpeciesId:'rex'}),loaded=restore(reorder(JSON.parse(serializeSave(held))),now);
 assert.equal(startOperationNode(loaded,loaded.operations.active.id).ok,true);
 let complete=loaded;for(let i=0;i<3;i++)complete=resolveOperationNode(startOperationNode(complete,complete.operations.active.id).save,complete.operations.active.id,true).save;
 const result=extractOperation(complete,complete.operations.active.id);assert.equal(result.ok,true,result.reason);assert.equal(sharedVentures(result.save.packBonds,'rex','tri'),4);
});
