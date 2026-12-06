import {operationReview,dispatchOperation,startOperationNode} from '../src/expeditionOperations.js';
import {biomes} from '../src/game.js';
import {prepareTraining,trainingStateKey} from '../src/trainingGrounds.js';
import {breedEgg,hatchEgg} from '../src/breeding.js';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {spawnSync} from 'node:child_process';
import {serializeSave} from '../src/saveEncoding.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species,encounters,speciesForDino} from '../src/game.js';
import {reviewBehaviour,applyBehaviour,behaviourIncomingMultiplier,behaviourOutgoingMultiplier,behaviourHealingMultiplier} from '../src/companionBehaviours.js';
import {SPECIALISATION_ROLES} from '../src/specialisationState.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {ancientEncounter} from '../src/ancientHunts.js';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
import {companionCardStats} from '../src/sanctuaryView.js';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
const now=1793070000000;
const change=(s,id,choice,c={})=>applyBehaviour(s,reviewBehaviour(s,id,choice,c),c);
test('role specialisations are free mutually exclusive individual approaches requiring 25% natural Growth',()=>{
 const s=newSave(now);s.dinos=s.dinos.map(d=>({...d,owned:true,level:25}));const before=JSON.stringify(s);
 for(const [choice,roles] of Object.entries(SPECIALISATION_ROLES))for(const role of roles){const d=s.dinos.find(d=>speciesForDino(d).role===role);assert.ok(d,role);const r=change(s,d.id,choice);assert.equal(r.ok,true,r.reason);assert.deepEqual(companionCardStats(r.save.dinos.find(x=>x.id===d.id),s.inventory),companionCardStats(d,s.inventory));const expected=structuredClone(s);expected.dinos.find(x=>x.id===d.id).behaviour=choice;assert.deepEqual(r.save,expected);assert.equal(change(r.save,d.id,'bold').save.dinos.find(x=>x.id===d.id).behaviour,'bold');}
 assert.equal(JSON.stringify(s),before);assert.equal(change(newSave(now),'tri','sentinel').ok,false);assert.equal(change(s,'rex','sentinel').ok,false);assert.equal(change({...s,version:26},'tri','sentinel').ok,false);
});
test('all advanced approaches retain battle/preparation, held-crew and stale-review guards',()=>{
 let s=newSave(now);s.dinos=s.dinos.map(d=>({...d,level:25}));const q=reviewBehaviour(s,'tri','sentinel');assert.equal(q.ok,true);
 for(const c of [{battleActive:true},{battlePreparing:true}])assert.equal(applyBehaviour(s,q,c).ok,false);
 for(const field of [{missions:{active:[{members:['tri']}]}},{operations:{active:{crew:['tri']}}},{dungeons:{active:{crew:['tri']}}},{ancientHunts:{active:{snapshot:{crew:['tri']}}}}])assert.equal(applyBehaviour({...s,...field},q).ok,false);
 assert.equal(applyBehaviour(change(s,'tri','watchful').save,q).ok,false);assert.equal(applyBehaviour({...s,dinos:s.dinos.map(d=>d.id==='tri'?{...d,level:24}:d)},q).ok,false);
});
test('conditional thresholds are exact and do not stack with ordinary behaviours',()=>{
 assert.equal(behaviourIncomingMultiplier({behaviour:'sentinel',position:'frontline'}),.9);assert.equal(behaviourIncomingMultiplier({behaviour:'sentinel',position:'rear'}),1);assert.equal(behaviourOutgoingMultiplier({behaviour:'sentinel'},1),.95);
 assert.equal(behaviourOutgoingMultiplier({behaviour:'finisher'},.35),1.12);assert.equal(behaviourOutgoingMultiplier({behaviour:'finisher'},.35001),.95);assert.equal(behaviourIncomingMultiplier({behaviour:'finisher'}),1);
 assert.equal(behaviourHealingMultiplier({behaviour:'triage'},{hp:49,max:100}),1.15);assert.equal(behaviourHealingMultiplier({behaviour:'triage'},{hp:50,max:100}),.9);assert.equal(behaviourOutgoingMultiplier({behaviour:'triage'},.2),1);
});
function durable(e){const s=newSave(now),b=createBattle(e,[s.dinos[1]],s);return {...b,enemyHP:1e8,enemyMax:1e8,units:b.units.map(u=>({...u,hp:1e12,max:1e12,attack:100,skill:'',setBonus:{}})),heroHP:1e12,heroMax:1e12};}
const step=(b,e,trait)=>advanceBattle({...b,units:b.units.map(u=>({...u,...(trait?{behaviour:trait}:{})}))},e,()=>.5);
test('Sentinel affects real normal, guardian, Ancient-signature, mutant and hazard damage paths',()=>{
 for(const e of [encounters[0],encounters[49],...['moss-crowned-colossus','ashmaw','drowned-monarch','pale-thunderer','riftback-sovereign'].map(ancientEncounter)]){
  for(let turn=0;turn<8;turn++){let b=durable(e);b.turn=turn;const normal=step(b,e),guard=step(b,e,'sentinel');assert.ok(guard.last.reply<=normal.last.reply);if(normal.last.reply>100)assert.ok(guard.last.reply/normal.last.reply<.92);assert.ok(guard.last.damage<normal.last.damage);}
 }
 const seen=new Set(),checked=new Set();for(const e of encounters.filter(e=>e.mutation)){if(seen.has(e.mutation.special))continue;seen.add(e.mutation.special);for(let turn=0;turn<4;turn++){const b=durable(e);b.turn=turn;const ordinary={...e,mutation:undefined},base=step(b,e).last.reply-step(b,ordinary).last.reply;if(base<=100)continue;const mitigated=step(b,e,'sentinel').last.reply-step(b,ordinary,'sentinel').last.reply;assert.ok(Math.abs(mitigated/base-.9)<.02,e.mutation.special);checked.add(e.mutation.special);}}assert.deepEqual([...checked].sort(),['twin-jaws','venom-flood','iron-carapace','predator-frenzy','frost-howl'].sort());
 const e=encounters[0],b=durable(e),hazard={...b,groundHazardTurns:1},base=step(hazard,e).last.reply-step(b,e).last.reply,guard=step(hazard,e,'sentinel').last.reply-step(b,e,'sentinel').last.reply;assert.ok(base>0);assert.ok(Math.abs(guard/base-.9)<.02);
});
test('Finisher changes actual outgoing damage on opposite sides of the 35% boundary',()=>{
 const e=encounters[0],b=durable(e);for(const fraction of [1,.35]){b.enemyHP=b.enemyMax*fraction;const normal=step(b,e),special=step(b,e,'finisher');assert.ok(fraction===1?special.last.damage<normal.last.damage:special.last.damage>normal.last.damage);assert.equal(special.last.reply,normal.last.reply);}
});
test('Triage changes real existing healing, without granting heals or reviving downed members',()=>{
 const s=newSave(now),e=encounters[0];let b=createBattle(e,s.dinos.filter(d=>d.owned),s);b.enemyHP=b.enemyMax=1e8;b.units=b.units.map((u,i)=>({...u,attack:1,skill:i===0?'heal':'',hp:i===1?30:100,max:100}));b.heroHP=230;b.heroMax=300;b.turn=2;
 const normal=step(b,e),special=advanceBattle({...b,units:b.units.map((u,i)=>({...u,...(!i?{behaviour:'triage'}:{})}))},e,()=>.5);assert.equal(special.last.heal,Math.round(normal.last.heal*1.15));
 b.units=b.units.map(u=>({...u,hp:70}));const above=step(b,e),less=advanceBattle({...b,units:b.units.map((u,i)=>({...u,...(!i?{behaviour:'triage'}:{})}))},e,()=>.5);assert.equal(less.last.heal,Math.round(above.last.heal*.9));
 const no=durable(e);assert.equal(step(no,e,'triage').last.heal,0);b.units[1].hp=0;assert.equal(advanceBattle({...b,units:b.units.map((u,i)=>({...u,...(!i?{behaviour:'triage'}:{})}))},e,()=>.5).units[1].hp,0);
});
test('schema 27 keeps fixed legacy codes and appends 4/5/6 with eligibility checked on load and cloud',()=>{
 let s=newSave(now);s.dinos=s.dinos.map(d=>({...d,owned:true,level:25}));const ids=['tri','rex',s.dinos.find(d=>speciesForDino(d).role==='Support').id];['sentinel','finisher','triage'].forEach((choice,i)=>s=change(s,ids[i],choice).save);const encoded=encodeSave(s);assert.equal(encoded.saveEncoding,4);assert.deepEqual(ids.map(id=>encoded.dinos.find(d=>d.id===id).behaviour),[4,5,6]);assert.deepEqual(decodeSave(encoded),s);assert.equal(validateCloudSave(encoded),null);assert.equal(restore(encoded,now).dinos.find(d=>d.id==='tri').behaviour,'sentinel');
 for(const alter of [x=>x.version=26,x=>x.dinos.find(d=>d.id==='tri').level=24,x=>x.dinos.find(d=>d.id==='tri').behaviour='finisher']){const bad=structuredClone(s);alter(bad);assert.throws(()=>restore(bad,now));assert.ok(validateCloudSave(bad));}const old=structuredClone(encoded);old.version=26;assert.throws(()=>decodeSave(old));
});
test('every catalog role has a valid optional specialisation while all generic behaviours remain available',()=>{
 const s=newSave(now);s.dinos=s.dinos.map(d=>({...d,owned:true,level:25}));for(const d of s.dinos){const allowed=Object.entries(SPECIALISATION_ROLES).filter(([key,roles])=>['sentinel','finisher','triage'].includes(key)&&roles.includes(speciesForDino(d).role));assert.equal(allowed.length,1,d.id);assert.equal(reviewBehaviour(s,d.id,allowed[0][0]).ok,true);for(const generic of ['bold','watchful','nurturing'])assert.equal(reviewBehaviour(s,d.id,generic).ok,true);}
});

test('real practice and frozen operations preserve valid roles and choices without retroactively adding specialisations',()=>{
 let s=newSave(now);s.dinos=s.dinos.map(d=>({...d,owned:true,level:25}));s.stage=10001;s.active=['tri','rex','spino'];s.formation=[...s.active];const key=trainingStateKey(s);for(const [id,value] of [['tri','sentinel'],['rex','finisher'],['spino','triage']])s=change(s,id,value).save;assert.notEqual(trainingStateKey(s),key);const practice=prepareTraining(s,1);assert.equal(practice.ok,true);assert.deepEqual(practice.packs[0].initial.units.map(u=>u.behaviour),['sentinel','finisher','triage']);
 const q=operationReview(s,{typeId:'survey',modifierId:'none',supply:'none',crew:s.active,biomeId:biomes[0].id},{biomes,encounters}),sent=dispatchOperation(s,q,now);assert.equal(sent.ok,true,sent.reason);assert.equal(change(sent.save,'tri','bold').ok,false);const started=startOperationNode(sent.save,sent.save.operations.active.id);assert.equal(started.ok,true);const b=createBattle(started.encounter,started.snapshot.party,started.snapshot.save);assert.deepEqual(b.units.map(u=>u.behaviour),['sentinel','finisher','triage']);
 const old=structuredClone(sent.save);old.version=26;old.dinos.forEach(d=>delete d.behaviour);old.operations.active.snapshot.party.forEach(d=>delete d.behaviour);assert.ok(restore(old,now).operations.active.snapshot.party.every(d=>!d.behaviour));
});
test('schema-26 originals, independent clock reloads and new hatchlings retain their intended identities',async t=>{
 t.mock.timers.enable({apis:['Date'],now});let s=newSave(now);s.dinos=s.dinos.map(d=>({...d,level:25}));s.bones=10000;s.idle.herbs=10;s=change(s,'rex','finisher').save;const old={...s,version:26,dinos:s.dinos.map(d=>{const {behaviour,...rest}=d;return rest;})},key='primalbound-web-save',raw=JSON.stringify(old),data=new Map([[key,raw]]),storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)};assert.equal((await createDeviceSaveGuard(storage,key).write(s)).ok,true);assert.equal(storage.getItem(key+'-format-backup'),raw);assert.equal(loadDeviceSave(storage,key,now).save.dinos.find(d=>d.id==='rex').behaviour,'finisher');
 for(const offset of [-31536000000,31536000000]){const code=`import fs from 'node:fs';import{restore}from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};console.log(restore(JSON.parse(fs.readFileSync(0,'utf8')),${now+offset}).dinos.find(d=>d.id==='rex').behaviour);`;const p=spawnSync(process.execPath,['--input-type=module','-e',code],{input:serializeSave(s),encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'finisher');}
 const bred=breedEgg(s,'rex','raptor',species,now,()=>.3);assert.equal(bred.ok,true);const e=bred.save.hatchery.eggs[0],h=hatchEgg(bred.save,e.id,species,e.readyAt);assert.equal(h.ok,true);assert.equal(h.save.dinos.find(d=>d.id.startsWith('bred-')).behaviour,undefined);
});
