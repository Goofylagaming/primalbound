import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {newSave,restore,encounters,biomes,species} from '../src/game.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {reviewBehaviour,applyBehaviour} from '../src/companionBehaviours.js';
import {operationReview,dispatchOperation,startOperationNode} from '../src/expeditionOperations.js';
import {reviewDungeonRun,beginDungeonRun,createDungeonBattle} from '../src/dungeonRuns.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
import {reviewAncientHunt,beginAncientHunt,startAncientBattle,ancientEncounter} from '../src/ancientHunts.js';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {encodeSave,serializeSave} from '../src/saveEncoding.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
const now=1793070000000;
test('Instinctive matches twelve independent previous-engine traces across early, middle and late campaign encounters',()=>{
 const fixture=JSON.parse(readFileSync(new URL('./fixtures/instinctive-combat-goldens.json',import.meta.url),'utf8'));assert.equal(fixture.sourceCommit,'9069666685a89ba678ab0dc84437f70bcef34436');assert.equal(fixture.cases.length,12);
 for(const {stage,seed,trace} of fixture.cases){const s=newSave(fixture.now);s.stage=stage;s.dinos=s.dinos.map(d=>({...d,level:100,prime:true,behaviour:'instinctive'}));let value=seed>>>0;const random=()=>{value=(Math.imul(value,1664525)+1013904223)>>>0;return value/4294967296;};let b=createBattle(encounters[stage-1],s.dinos.filter(d=>d.owned),s);assert.deepEqual(b,trace[0]);for(const expected of trace.slice(1)){b=advanceBattle(b,encounters[stage-1],random);const comparable=structuredClone(b),event=comparable.last?.mechanicEvent;
 if(expected.last.mechanicAbility){assert.ok(event);assert.equal(event.name,expected.last.mechanicAbility);assert.equal(event.round,expected.turn);assert.ok(event.hits.length>0);for(const hit of event.hits){assert.ok(expected.units.some(u=>u.id===hit.targetId&&u.position===hit.position));assert.ok(Number.isSafeInteger(hit.damage)&&hit.damage>0);}assert.ok(event.hits.reduce((sum,h)=>sum+h.damage,0)<=expected.last.reply);}else assert.equal(event,undefined);
 const previous=trace[expected.turn-1];
 const forecast=expected.telegraph?{label:expected.telegraphLabel,rounds:expected.telegraphLead}:
  previous?.telegraphLead===2?{label:previous.telegraphLabel,rounds:1}:null;
 assert.deepEqual(comparable.signatureForecast,forecast);
 delete comparable.signatureForecast;
 delete comparable.last.mechanicEvent;assert.deepEqual(comparable,expected);}}
});
function durable(e){const s=newSave(now),b=createBattle(e,s.dinos.filter(d=>d.owned),s);return {...b,enemyHP:1e8,enemyMax:1e8,heroHP:3000000000000,heroMax:3000000000000,units:b.units.map(u=>({...u,hp:1000000000000,max:1000000000000,attack:100,skill:'',setBonus:{}}))};}
function step(b,e,trait){return advanceBattle({...b,units:b.units.map(u=>({...u,...(trait?{behaviour:trait}:{})}))},e,()=>.5);}
const ratio=(actual,base,factor)=>assert.ok(Math.abs(actual/base-factor)<.02,`${actual}/${base} should reflect ${factor}`);
test('normal, guardian and all Ancient signature hit paths apply both sides of the damage tradeoff',()=>{
 for(const e of [encounters[49],...['moss-crowned-colossus','ashmaw','drowned-monarch','pale-thunderer','riftback-sovereign'].map(ancientEncounter)]){
  let checked=false;for(let turn=0;turn<8;turn++){const b=durable(e);b.turn=turn;const normal=step(b,e);if(!normal.last.mechanicAbility)continue;const bold=step(b,e,'bold'),watchful=step(b,e,'watchful');ratio(bold.last.reply,normal.last.reply,1.05);ratio(watchful.last.reply,normal.last.reply,.95);checked=true;break;}assert.ok(checked,e.enemy+' signature was not exercised');
 }
});
test('mutant-only retaliation and arena hazard components retain the full incoming tradeoff',()=>{
 const seen=new Set(),checked=new Set();
 for(const e of encounters.filter(e=>e.mutation&&!seen.has(e.mutation.special)&&(seen.add(e.mutation.special),true))){for(let turn=0;turn<4;turn++){
  const b=durable(e);b.turn=turn;const ordinary={...e,mutation:undefined};const base=step(b,e).last.reply-step(b,ordinary).last.reply;if(base<=0)continue;const bold=step(b,e,'bold').last.reply-step(b,ordinary,'bold').last.reply,watchful=step(b,e,'watchful').last.reply-step(b,ordinary,'watchful').last.reply;ratio(bold,base,1.05);ratio(watchful,base,.95);checked.add(e.mutation.special);
 }}assert.deepEqual([...checked].sort(),['twin-jaws','venom-flood','iron-carapace','predator-frenzy','frost-howl'].sort());
 const e=encounters[0],b=durable(e),hazard={...b,groundHazardTurns:1},base=step(hazard,e).last.reply-step(b,e).last.reply;assert.ok(base>0);ratio(step(hazard,e,'bold').last.reply-step(b,e,'bold').last.reply,base,1.05);ratio(step(hazard,e,'watchful').last.reply-step(b,e,'watchful').last.reply,base,.95);
});
function prepared(){let s=newSave(now);s.stage=10001;s.bones=100000;s.idle.herbs=10000;s.idle.stones=10000;s.dinos=s.dinos.map(d=>({...d,level:100,prime:true}));s.researchArchive={projects:{biology:3,logistics:3,'ancient-studies':3},insight:100,fossils:Object.fromEntries(species.slice(0,15).map(d=>[d.id,{skull:1,vertebra:1,limb:1,'rare-specimen':1}]))};return applyBehaviour(s,reviewBehaviour(s,'rex','watchful')).save;}
test('operations, dungeons and Ancients freeze the selected behaviour and reject stale operation quotes',()=>{
 const s=prepared(),q=operationReview(s,{typeId:'survey',modifierId:'none',supply:'none',biomeId:biomes[0].id,crew:s.active},{biomes,encounters}),changed=applyBehaviour(s,reviewBehaviour(s,'rex','bold')).save;assert.equal(dispatchOperation(changed,q,now).ok,false);
 const op=dispatchOperation(s,q,now);assert.equal(op.ok,true,op.reason);const started=startOperationNode({...op.save,dinos:changed.dinos},op.save.operations.active.id);assert.equal(createBattle(started.encounter,started.snapshot.party,started.snapshot.save).units[0].behaviour,'watchful');
 const dungeon=beginDungeonRun(s,reviewDungeonRun(s,DUNGEONS[0].id,now,()=>.4),now);assert.equal(dungeon.ok,true,dungeon.reason);assert.equal(createDungeonBattle(dungeon.run).units[0].behaviour,'watchful');
 s.ancientHunts.records['moss-crowned-colossus']={surveyed:true,trails:1,analyzed:true,attempts:0,clears:0};const ancient=beginAncientHunt(s,reviewAncientHunt(s,'moss-crowned-colossus',now),now);assert.equal(ancient.ok,true,ancient.reason);assert.equal(startAncientBattle({...ancient.save,dinos:changed.dinos},ancient.run.id).battle.units[0].behaviour,'watchful');
 for(const held of [op.save,dungeon.save,ancient.save])assert.equal(reviewBehaviour(held,'rex','bold').ok,false);
});
test('chosen behaviours survive separate-process forward/backward clock reloads with original frozen jobs',()=>{
 const s=prepared(),q=operationReview(s,{typeId:'survey',modifierId:'none',supply:'none',biomeId:biomes[0].id,crew:s.active},{biomes,encounters}),held=dispatchOperation(s,q,now).save;
 for(const offset of [-31536000000,31536000000]){const code=`import{readFileSync}from'node:fs';import{restore}from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};const s=restore(JSON.parse(readFileSync(0,'utf8')),${now+offset});process.stdout.write(JSON.stringify({dinos:s.dinos,op:s.operations.active,bonds:s.packBonds}));`;const r=spawnSync(process.execPath,['--input-type=module','-e',code],{encoding:'utf8',input:serializeSave(held)});assert.equal(r.status,0,r.stderr);const loaded=restore(held,now+offset);assert.deepEqual(JSON.parse(r.stdout),{dinos:loaded.dinos,op:held.operations.active,bonds:held.packBonds});}
});
test('maximum individual traits plus dense Bonds and all held jobs retain cloud headroom without dropping data',()=>{
 const s=heldIdentityCapacityCases().stacked;s.dinos=s.dinos.map(d=>({...d,behaviour:'nurturing'}));for(const run of [s.operations.active,s.dungeons.active,s.ancientHunts.active])run.snapshot.party=run.snapshot.party.map(d=>({...d,behaviour:'nurturing'}));const members=s.dinos.filter(d=>d.owned).map(d=>d.id);s.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};const encoded=encodeSave(s),bytes=Buffer.byteLength(JSON.stringify(encoded));assert.ok(bytes<MAX_SAVE_BYTES,bytes);assert.equal(validateCloudSave(encoded),null);assert.ok(restore(encoded,now).dinos.every(d=>d.behaviour==='nurturing'));assert.deepEqual(restore(encoded,now).operations.active,s.operations.active);
});
