import {SANCTUARY_MISSIONS} from '../src/missionCatalog.js';
import {missionView} from '../src/missionView.js';
import {fieldMissionReward} from '../src/missionFieldRewards.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore,species,speciesForDino,encounters} from '../src/game.js';
import {reviewBehaviour,applyBehaviour} from '../src/companionBehaviours.js';
import {FIELD_SPECIALISATIONS} from '../src/fieldSpecialisationState.js';
import {SPECIALISATION_ROLES} from '../src/specialisationState.js';
import {missionSummary,normalizeMissions} from '../src/missionState.js';
import {quoteMission,dispatchMission,collectMissions,recallMission,missionJobToken,missionAction} from '../src/sanctuaryMissionActions.js';
import {requestMissionAction} from '../src/missionController.js';
import {encodeSave,decodeSave,serializeSave} from '../src/saveEncoding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {breedEgg,hatchEgg} from '../src/breeding.js';
const now=1793133000000;
function prepared(){const s=newSave(now);s.stage=10001;s.dinos=s.dinos.map(d=>({...d,owned:true,level:25}));s.active=['raptor'];s.formation=['raptor'];s.missions.completed=50;return s;}
const eligible=(s,choice)=>s.dinos.filter(d=>!s.active.includes(d.id)&&SPECIALISATION_ROLES[choice].includes(speciesForDino(d).role));
function train(s,id,choice){const r=applyBehaviour(s,reviewBehaviour(s,id,choice));assert.equal(r.ok,true,r.reason);return r.save;}
function send(s,ids,route='fernwood-foraging'){const q=quoteMission(s,route,ids,species,now);assert.equal(q.ok,true,q.reason);const r=dispatchMission(s,route,ids,q.token,species,now);assert.equal(r.ok,true,r.reason);return {...r,q};}

test('all species have one optional field family; choices replace combat approaches freely and require natural Growth',()=>{
 const s=prepared();for(const d of s.dinos){const choices=FIELD_SPECIALISATIONS.filter(c=>SPECIALISATION_ROLES[c].includes(speciesForDino(d).role));assert.equal(choices.length,1,d.id);const choice=choices[0],changed=train(s,d.id,choice),expected=structuredClone(s);expected.dinos.find(x=>x.id===d.id).behaviour=choice;assert.deepEqual(changed,expected);assert.equal(train(changed,d.id,'bold').dinos.find(x=>x.id===d.id).behaviour,'bold');const young=structuredClone(s);young.dinos.find(x=>x.id===d.id).level=24;young.dinos.find(x=>x.id===d.id).primeGrowth=100;assert.equal(reviewBehaviour(young,d.id,choice).ok,false);}
});

test('all eight routes quote exact cargo tradeoffs after the unchanged crew bonus; duplicate focuses count once',()=>{
 const multipliers={herbalist:{bones:1,herbs:1.1,stones:.9},excavator:{bones:.9,herbs:1,stones:1.1},quartermaster:{bones:1.1,herbs:.9,stones:1}};
 for(const m of SANCTUARY_MISSIONS)for(const choice of FIELD_SPECIALISATIONS){let s=prepared();const ids=eligible(s,choice).slice(0,2).map(d=>d.id);for(const members of [ids.slice(0,1),ids]){const base=quoteMission(s,m.id,members,species,now);let trained=s;for(const id of members)trained=train(trained,id,choice);const q=quoteMission(trained,m.id,members,species,now);assert.equal(q.ok,true);assert.equal(q.bonus,base.bonus);assert.equal(q.durationMs,base.durationMs);for(const key of ['bones','herbs','stones'])assert.equal(q.reward[key],Math.floor(base.reward[key]*multipliers[choice][key]),m.id+choice+key);assert.deepEqual(q.fieldRoles,members.slice().sort().map(()=>choice));assert.deepEqual(Object.keys(q.reward),['bones','herbs','stones']);}}
 assert.deepEqual(fieldMissionReward({bones:100,herbs:100,stones:100},['herbalist','excavator']),{bones:90,herbs:110,stones:100});
});

test('edition-one missions never gain a later focus; edition-two terms survive changed crew state and pay exactly once',()=>{
 let s=prepared();const id=eligible(s,'quartermaster')[0].id,old=send(s,[id]);assert.equal(old.job.edition,1);const oldAltered=structuredClone(old.save);oldAltered.dinos.find(d=>d.id===id).behaviour='quartermaster';assert.deepEqual(missionView(oldAltered,old.job.readyAt).jobs[0].reward,old.q.reward);
 s=train(s,id,'quartermaster');const sent=send(s,[id]);assert.equal(sent.job.edition,2);assert.deepEqual(sent.job.fieldRoles,['quartermaster']);assert.equal(reviewBehaviour(sent.save,id,'bold').ok,false);const altered=structuredClone(sent.save);altered.dinos.find(d=>d.id===id).behaviour='bold';altered.dinos.find(d=>d.id===id).level=100;altered.missions.routes[sent.job.missionId]=30;const reloaded=restore(encodeSave(altered),now);assert.deepEqual(missionView(reloaded,sent.job.readyAt).jobs[0].reward,sent.q.reward);const paid=collectMissions(reloaded,sent.job.id,sent.job.readyAt);assert.equal(paid.ok,true,paid.reason);assert.equal(paid.save.bones,reloaded.bones+sent.q.reward.bones);assert.equal(paid.save.idle.herbs,reloaded.idle.herbs+sent.q.reward.herbs);assert.equal(paid.save.missions.completed,51);assert.equal(collectMissions(paid.save,sent.job.id,sent.job.readyAt).ok,false);assert.deepEqual(paid.save.active,s.active);
});

test('field snapshots bind recalls and malformed or old-schema terms preserve original bytes',()=>{
 let s=prepared();const id=eligible(s,'herbalist')[0].id;s=train(s,id,'herbalist');const sent=send(s,[id]),token=missionJobToken(sent.job);const changed=structuredClone(sent.save);changed.missions.active[0].fieldRoles=['quartermaster'];assert.equal(recallMission(changed,sent.job.id,token,now+1).ok,false);const recalled=recallMission(sent.save,sent.job.id,token,now+1);assert.equal(recalled.ok,true);assert.equal(recalled.save.bones,s.bones);assert.equal(recalled.save.missions.completed,50);assert.equal(collectMissions(sent.save,sent.job.id,sent.job.readyAt-1).ok,false);
 for(const alter of [x=>x.version=27,x=>x.missions.active[0].fieldRoles=['unknown'],x=>x.missions.active[0].fieldRoles=[],x=>x.missions.active[0].fieldRoles=[null],x=>x.missions.active[0].fieldRoles=[true],x=>x.missions.active[0].edition=1,x=>x.missions.active[0].readyAt++,x=>x.missions.active.push({...x.missions.active[0],members:['tri']}),x=>x.missions.active.push({...x.missions.active[0]})]){const bad=structuredClone(sent.save);alter(bad);const original=JSON.stringify(bad);assert.throws(()=>restore(bad,now));assert.ok(validateCloudSave(bad));const storage={m:new Map([['k',original]]),getItem(k){return this.m.get(k)??null;},setItem(k,v){this.m.set(k,v);},removeItem(k){this.m.delete(k);}};loadDeviceSave(storage,'k',now);assert.ok([...storage.m.values()].includes(original));}
 assert.deepEqual(normalizeMissions(sent.save.missions).active,[sent.job]);
});

test('schema 28 appends codes 7/8/9 without reinterpreting older codes or inventing legacy focuses',()=>{
 let s=prepared();const ids=FIELD_SPECIALISATIONS.map(c=>eligible(s,c)[0].id);FIELD_SPECIALISATIONS.forEach((c,i)=>s=train(s,ids[i],c));const encoded=encodeSave(s);assert.deepEqual(ids.map(id=>encoded.dinos.find(d=>d.id===id).behaviour),[7,8,9]);assert.deepEqual(decodeSave(encoded),s);assert.equal(validateCloudSave(encoded),null);const old=structuredClone(encoded);old.version=27;assert.throws(()=>decodeSave(old));const combat=prepared();combat.version=27;combat.dinos.find(d=>d.id==='rex').behaviour='finisher';assert.equal(validateCloudSave(encodeSave(combat)),null);assert.equal(restore(encodeSave(combat),now).dinos.find(d=>d.id==='rex').behaviour,'finisher');for(const version of [26,27]){const legacy=prepared();legacy.version=version;assert.ok(restore(legacy,now).dinos.every(d=>!d.behaviour));}
});

test('optional loading and final state checks reject changed field terms, active crew and combat preparation atomically',async()=>{
 for(const conflict of ['focus','growth','active','battle']){let s=prepared();const id=eligible(s,'quartermaster')[0].id;s=train(s,id,'quartermaster');const q=quoteMission(s,'fernwood-foraging',[id],species,now),action={type:'dispatch',missionId:q.mission.id,members:[id],expected:q.token,species};let current=s,context={},writes=0;const ok=await requestMissionAction({action,readSave:()=>current,readContext:()=>context,setSave:()=>writes++,showMessage:()=>{},loadApi:async()=>{current=structuredClone(s);if(conflict==='focus')current.dinos.find(d=>d.id===id).behaviour='finisher';if(conflict==='growth')current.dinos.find(d=>d.id===id).level=24;if(conflict==='active')current.active=[id];if(conflict==='battle')context.battlePreparing=true;return await import('../src/sanctuaryMissionActions.js');}});assert.equal(ok,false,conflict);assert.equal(writes,0);}
 let s=prepared();const id=eligible(s,'quartermaster')[0].id;s=train(s,id,'quartermaster');const sent=send(s,[id]);let current=sent.save;missionAction({action:{type:'collect',ids:[sent.job.id]},readSave:()=>current,now:sent.job.readyAt,setSave:fn=>{current={...current,bones:NaN};const before=current;current=fn(current);assert.equal(current,before);}});assert.equal(current.missions.active.length,1);assert.equal(current.missions.completed,50);
});

test('all three field approaches retain ordinary combat outcomes and RNG draws',()=>{
 const s=prepared(),ids=['rex','tri',eligible(s,'herbalist')[0].id],party=ids.map(id=>s.dinos.find(d=>d.id===id)),e=encounters[25];const strip=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='behaviour'?undefined:v));let plain=createBattle(e,party,s),focused=createBattle(e,party.map(d=>({...d,behaviour:FIELD_SPECIALISATIONS.find(c=>SPECIALISATION_ROLES[c].includes(speciesForDino(d).role))})),s);assert.deepEqual(strip(plain),strip(focused));let a=0,b=0;for(let turn=0;!plain.ended&&turn<100;turn++){plain=advanceBattle(plain,e,()=>{a++;return .5;});focused=advanceBattle(focused,e,()=>{b++;return .5;});assert.deepEqual(strip(plain),strip(focused));assert.equal(a,b);}assert.equal(plain.ended,true);assert.ok(a>0);
});

test('legacy backup, separate-process clock reload and offspring retain exact field identities and frozen jobs',async t=>{
 t.mock.timers.enable({apis:['Date'],now});let s=prepared();const id=eligible(s,'quartermaster')[0].id;s=train(s,id,'quartermaster');const sent=send(s,[id]);for(const delta of [-31536000000,31536000000]){const code=`import fs from 'node:fs';import {restore} from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};import {missionView} from ${JSON.stringify(new URL('../src/missionView.js',import.meta.url).href)};const s=restore(JSON.parse(fs.readFileSync(0,'utf8')),${now+delta});console.log(JSON.stringify({jobs:s.missions.active,ready:missionView(s,${now+delta}).jobs[0].ready}));`;const p=spawnSync(process.execPath,['--input-type=module','-e',code],{input:serializeSave(sent.save),encoding:'utf8'});assert.equal(p.status,0,p.stderr);const out=JSON.parse(p.stdout);assert.deepEqual(out.jobs,[sent.job]);assert.equal(out.ready,delta>0);}
 const old=prepared();old.version=27;const raw=JSON.stringify(old),storage={m:new Map([['k',raw],['k-format-backup','earlier original']]),getItem(k){return this.m.get(k)??null;},setItem(k,v){this.m.set(k,v);}};assert.equal((await createDeviceSaveGuard(storage,'k').write(s)).ok,true);assert.equal(storage.getItem('k-format-backup'),'earlier original');assert.equal(storage.getItem('k-format-backup-2'),raw);
 const bred=breedEgg({...s,bones:2000,idle:{...s.idle,herbs:3}},'rex','raptor',species,now,()=>.3);assert.equal(bred.ok,true,bred.reason);const egg=bred.save.hatchery.eggs[0],h=hatchEgg(bred.save,egg.id,species,egg.readyAt);assert.equal(h.ok,true);assert.equal(h.save.dinos.find(d=>d.id.startsWith('bred-')).behaviour,undefined);
});

 test('startup mission summaries match the full lazy view across all assignment editions and clocks',()=>{let s=prepared();const id=eligible(s,'quartermaster')[0].id;for(const focus of [false,true]){if(focus)s=train(s,id,'quartermaster');const sent=send(s,[id]);for(const time of [now-1,now,now+1,sent.job.readyAt-1,sent.job.readyAt,sent.job.readyAt+1,NaN]){const summary=missionSummary(sent.save,time),view=missionView(sent.save,time);assert.deepEqual(summary.jobs.map(j=>j.id),view.jobs.map(j=>j.id));assert.deepEqual(summary.ready.map(j=>j.id),view.ready.map(j=>j.id));}}});
