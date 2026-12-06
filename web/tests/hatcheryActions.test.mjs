import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,species,restore} from '../src/game.js';
import {hatchEgg} from '../src/breeding.js';
import {eggToken,hatchlingNameToken,hatcheryAction} from '../src/hatcheryReviews.js';
import {requestHatcheryAction} from '../src/hatcheryController.js';
import {encodeSave,decodeSave} from '../src/saveEncoding.js';
import {readFileSync} from 'node:fs';
import {hatchingParitySummary} from './helpers/hatchingParity.mjs';
const now=1793175000000;
function prepared(){const s=newSave(now);s.hatchery.pairs=[['Founders','rex','raptor'],null,null];s.hatchery.eggs=[{id:'egg-reviewed',parentA:'rex',parentB:'raptor',speciesId:'rex',startedAt:now-3600000,readyAt:now,genes:['apex','adapt'],inheritedMutation:'predator-instinct',generation:1}];return s;}
const hatch=s=>({type:'hatch',id:s.hatchery.eggs[0].id,expected:eggToken(s.hatchery.eggs[0])});
function harness(s){let current=s;const messages=[];return {readSave:()=>current,commit:apply=>{const r=apply(current);if(r.ok)current=r.save;return r;},showMessage:m=>messages.push(m),messages,get current(){return current;},set current(s){current=s;}};}
function offspring(){const r=hatchEgg(prepared(),'egg-reviewed',species,now);assert.equal(r.ok,true);return r.save;}
const rename=s=>{const d=s.dinos.at(-1);return {type:'rename',id:d.id,name:'River Guardian',expected:hatchlingNameToken(d)};};

test('egg tokens bind every frozen outcome and timing field, not wallet or unrelated progress',()=>{
 const s=prepared(),token=eggToken(s.hatchery.eggs[0]);for(const change of [e=>e.id+='x',e=>e.parentA='tri',e=>e.parentB='tri',e=>e.speciesId='raptor',e=>e.startedAt--,e=>e.readyAt++,e=>e.genes.reverse(),e=>e.inheritedMutation=null,e=>e.generation++]){const e=structuredClone(s.hatchery.eggs[0]);change(e);assert.notEqual(eggToken(e),token);}assert.equal(eggToken({...s.hatchery.eggs[0]}),token);assert.equal(eggToken(null),null);
});

test('deferred tools reject missing, changed and already-hatched eggs without success or mutation',async()=>{
 for(const kind of ['missing','genes','timing','species','already-hatched']){const s=prepared(),action=hatch(s),h=harness(s);const result=await requestHatcheryAction({...h,action,catalog:species,clock:()=>now,loadApi:async()=>{const next=structuredClone(s);if(kind==='missing')next.hatchery.eggs=[];if(kind==='genes')next.hatchery.eggs[0].genes.reverse();if(kind==='timing')next.hatchery.eggs[0].readyAt++;if(kind==='species')next.hatchery.eggs[0].speciesId='raptor';h.current=kind==='already-hatched'?hatchEgg(next,action.id,species,now).save:next;return import('../src/hatcheryReviews.js');}});assert.equal(result.ok,false,kind);assert.equal(h.messages.length,1);assert.doesNotMatch(h.messages[0],/hatched!|successfully/);assert.equal(h.current.hatchery.totalHatched,kind==='already-hatched'?1:0);}
});

test('final hatching commit rechecks target, capacity and clock after the initial read',()=>{
 for(const kind of ['missing','genes','capacity','clock','invalid-clock']){const s=prepared(),before=JSON.stringify(s);const r=hatcheryAction({action:hatch(s),catalog:species,readSave:()=>s,clock:()=>kind==='invalid-clock'?NaN:kind==='clock'?now-1:now,commit:apply=>{const latest=structuredClone(s);if(kind==='missing')latest.hatchery.eggs=[];if(kind==='genes')latest.hatchery.eggs[0].genes.reverse();if(kind==='capacity')for(let i=0;i<20;i++)latest.dinos.push({...latest.dinos[0],id:'bred-'+i,speciesId:'rex'});const snapshot=JSON.stringify(latest),result=apply(latest);assert.equal(result.ok,false,kind);assert.equal(JSON.stringify(latest),snapshot);return result;}});assert.equal(r.ok,false);assert.equal(JSON.stringify(s),before);}
});

test('updater replay keeps one birth identity/time and credits only the final latest state once',()=>{
 const s=prepared();let t=now,first,final;const r=hatcheryAction({action:hatch(s),catalog:species,readSave:()=>s,clock:()=>t++,commit:apply=>{first=apply(s);const latest={...s,bones:s.bones+57,essence:23,hatchery:{...s.hatchery,totalHatched:4},weekly:{...s.weekly,counters:{...s.weekly.counters,hatches:4}}};final=apply(latest);assert.deepEqual(first.child,final.child);assert.equal(final.child.hatchedAt,now);assert.equal(t,now+1);return final;}});assert.equal(r.ok,true);assert.equal(final.save.bones,s.bones+57);assert.equal(final.save.essence,23);assert.equal(final.save.weekly.counters.hatches,5);assert.equal(final.save.hatchery.totalHatched,5);assert.equal(final.save.hatchery.eggs.length,0);assert.deepEqual(final.save.hatchery.pairs,s.hatchery.pairs);assert.deepEqual(final.save.active,s.active);assert.equal(hatcheryAction({action:hatch(s),catalog:species,...harness(final.save),clock:()=>now}).ok,false);assert.deepEqual(s.hatchery.eggs,prepared().hatchery.eggs);
});

test('hatching uses confirmation time after loading and never reports a rejected final update as success',async()=>{
 const s=prepared(),h=harness(s);let t=now;const result=await requestHatcheryAction({...h,action:hatch(s),catalog:species,clock:()=>t,loadApi:async()=>{t+=5000;h.current={...s,bones:9876};return import('../src/hatcheryReviews.js');}});assert.equal(result.ok,true);assert.equal(result.child.hatchedAt,now+5000);assert.equal(h.current.bones,9876);assert.equal(h.messages.length,1);assert.match(h.messages[0],/hatched!/);
 const rejected=harness(s),r=await requestHatcheryAction({...rejected,action:hatch(s),catalog:species,commit:()=>({ok:false,reason:'Current save rejected.'})});assert.equal(r.ok,false);assert.deepEqual(rejected.messages,['Current save rejected.']);assert.equal(rejected.current,s);
});

test('renaming binds the original individual and name while preserving current training and wallet',async()=>{
 const s=offspring(),action=rename(s),h=harness(s);const result=await requestHatcheryAction({...h,action,catalog:species,clock:()=>{throw Error('metadata needs no clock');},loadApi:async()=>{h.current=structuredClone(s);h.current.bones=9876;h.current.dinos.at(-1).level=50;return import('../src/hatcheryReviews.js');}});assert.equal(result.ok,true);assert.equal(h.current.dinos.at(-1).name,'River Guardian');assert.equal(h.current.dinos.at(-1).level,50);assert.equal(h.current.bones,9876);assert.deepEqual(h.current.hatchery,s.hatchery);assert.equal(h.current.weekly.counters.hatches,0);assert.equal(hatcheryAction({action,catalog:species,...harness(h.current)}).ok,false);assert.match(h.messages[0],/renamed successfully/);
});

test('changed names, ownership and birth identity reject stale drafts at loading and final commit',async()=>{
 for(const stage of ['load','commit'])for(const kind of ['name','missing','owned','species','parents','generation','birth']){const s=offspring(),action=rename(s),h=harness(s);const alter=()=>{const next=structuredClone(s),d=next.dinos.at(-1);if(kind==='name')d.name='Another name';if(kind==='missing')next.dinos.pop();if(kind==='owned')d.owned=false;if(kind==='species')d.speciesId='raptor';if(kind==='parents')d.parents.reverse();if(kind==='generation')d.generation++;if(kind==='birth')d.hatchedAt++;return next;};const result=await requestHatcheryAction({...h,action,catalog:species,loadApi:async()=>{if(stage==='load')h.current=alter();return import('../src/hatcheryReviews.js');},commit:apply=>{h.current=stage==='commit'?alter():h.current;const before=JSON.stringify(h.current),r=apply(h.current);assert.equal(JSON.stringify(h.current),before);return r;}});assert.equal(result.ok,false,stage+kind);assert.doesNotMatch(h.messages.join(''),/successfully/);}
});

test('invalid names and tool failures leave progress unchanged and permit an explicit retry',async()=>{
 const s=offspring(),h=harness(s);for(const name of ['X','<script>','A'.repeat(25)]){const r=await requestHatcheryAction({...h,action:{...rename(s),name},catalog:species});assert.equal(r.ok,false);assert.equal(h.current,s);}const r=await requestHatcheryAction({...h,action:rename(s),catalog:species,loadApi:async()=>{throw Error('offline');}});assert.equal(r.ok,false);assert.equal(h.current,s);assert.equal((await requestHatcheryAction({...h,action:rename(s),catalog:species})).ok,true);
});

test('reserved replay identities cannot collide with an existing offspring and accepted names/eggs survive encoding',()=>{
 const s=offspring();s.hatchery.eggs=prepared().hatchery.eggs;const before=JSON.stringify(s),r=hatchEgg(s,'egg-reviewed',species,now,s.dinos.at(-1).id);assert.equal(r.ok,false);assert.equal(JSON.stringify(s),before);const h=harness(s);assert.equal(hatcheryAction({...h,action:rename(s),catalog:species}).ok,true);const reloaded=restore(encodeSave(h.current),now);assert.equal(reloaded.dinos.at(-1).name,'River Guardian');assert.deepEqual(reloaded.hatchery.pairs,s.hatchery.pairs);assert.deepEqual(decodeSave(encodeSave(h.current)),h.current);
});

test('hatching retains 48 complete frozen outcomes captured from verified W41.8',()=>{
 const fixture=JSON.parse(readFileSync(new URL('./fixtures/w41-8-hatching-parity.json',import.meta.url),'utf8'));assert.equal(fixture.parent,'71bc1eefe2d40d3af07994d1a3b265499600cef3');assert.match(fixture.sourceSha256,/^[a-f0-9]{64}$/);assert.equal(fixture.cases.length,48);assert.deepEqual(hatchingParitySummary(hatchEgg),fixture.cases);
});

test('a hatch confirmed after weekly rollover credits the current week exactly once',async()=>{
 const s=prepared(),h=harness(s),nextWeek=s.weekly.week+7*24*60*60*1000;let t=now;s.weekly.counters.hatches=1;const result=await requestHatcheryAction({...h,action:hatch(s),catalog:species,clock:()=>t,loadApi:async()=>{t=nextWeek+1000;return import('../src/hatcheryReviews.js');}});assert.equal(result.ok,true);assert.equal(h.current.weekly.week,nextWeek);assert.equal(h.current.weekly.counters.hatches,1);assert.equal(result.child.hatchedAt,nextWeek+1000);
});
