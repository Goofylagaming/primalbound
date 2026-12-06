import {SAVE_FORMAT_VERSION as EXPECTED_CURRENT_FORMAT} from '../src/saveVersion.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore,species,speciesForDino} from '../src/game.js';
import {breedingPairs,validateBreedingPairs} from '../src/breedingPairState.js';
import {pairToken,pairParentName,planBreedingPairAction,breedingPairAction} from '../src/breedingPairs.js';
import {breedEgg,hatchEgg,breedingPlan} from '../src/breeding.js';
import {reviewBreeding} from '../src/breedingReviews.js';
import {encodeSave,decodeSave,serializeSave} from '../src/saveEncoding.js';
import {validateCloudSave,validateCloudSaveVersionTransition} from '../../server/account-core.mjs';
import {createDeviceSaveGuard} from '../src/deviceSaveGuard.js';
import {loadDeviceSave} from '../src/deviceSaveRecovery.js';
import {heldIdentityCapacityCases} from '../scripts/lib/held-identity-capacity.mjs';
import {MISSION_SCHEDULES} from '../src/missionState.js';
import {SANCTUARY_MISSIONS} from '../src/missionCatalog.js';
const now=1793133000000;
function action(s,type='store',slot=0,extra={}){return {type,slot,expected:pairToken(slot,breedingPairs(s.hatchery.pairs)[slot]),name:'Ragnar and Swift',parents:['rex','raptor'],...extra};}
function store(s,slot=0,extra={}){const r=planBreedingPairAction(s,action(s,'store',slot,extra));assert.equal(r.ok,true,r.reason);return r.save;}
class Storage{m=new Map();getItem(k){return this.m.get(k)??null;}setItem(k,v){this.m.set(k,v);}removeItem(k){this.m.delete(k);}}

test('three named plans change only metadata and select exact ordered parents without costs, eggs or RNG',()=>{
 const s=newSave(now),before=JSON.stringify(s);let next=store(s);next=store(next,1,{name:'Reverse order',parents:['raptor','rex']});next=store(next,2,{name:'Third pair'});const expected=structuredClone(s);expected.hatchery.pairs=[['Ragnar and Swift','rex','raptor'],['Reverse order','raptor','rex'],['Third pair','rex','raptor']];assert.deepEqual(next,expected);assert.equal(JSON.stringify(s),before);assert.deepEqual(planBreedingPairAction(next,action(next,'select',1)),{ok:true,parents:['raptor','rex']});const random=Math.random;try{Math.random=()=>{throw Error('metadata must not roll');};next=store(next,2,{name:'Renamed pair'});assert.equal(planBreedingPairAction(next,action(next,'select',2)).ok,true);assert.equal(planBreedingPairAction(next,action(next,'remove',2)).ok,true);}finally{Math.random=random;}
});

test('planned pairs may rest or be retired and undergrown, but selection never bypasses normal breeding',()=>{
 const s=newSave(now);s.active=['tri'];s.dinos[0].retired=true;s.hatchery.cooldowns.rex=now+3600000;const next=store(s);assert.deepEqual(planBreedingPairAction(next,action(next,'select')).parents,['rex','raptor']);assert.equal(breedingPlan(next,'rex','raptor',species,now).ok,false);assert.equal(reviewBreeding(next,'rex','raptor',species,{},now).ok,false);assert.equal(next.bones,s.bones);assert.equal(next.hatchery.eggs.length,0);assert.equal(planBreedingPairAction(s,action(s,'store',0,{parents:['rex','tri']})).ok,false);
});

test('missing imported parents retain their stable IDs and same-name offspring remain distinct',()=>{
 let s=store(newSave(now));s.hatchery.pairs[1]=['Missing companion','bred-absent','rex'];const restored=restore(encodeSave(s),now);assert.deepEqual(restored.hatchery.pairs,s.hatchery.pairs);assert.deepEqual(planBreedingPairAction(restored,action(restored,'select',1)).parents,['bred-absent','rex']);assert.equal(breedingPlan(restored,'bred-absent','rex',species,now).ok,false);assert.match(pairParentName(restored,'bred-absent'),/Unavailable companion.*bred-absent/);
 s=newSave(now);for(const id of ['bred-one','bred-two'])s.dinos.push({...s.dinos[0],id,speciesId:'rex',name:'Twins',parents:[],generation:1});s=store(s,0,{parents:['bred-one','bred-two']});assert.deepEqual(planBreedingPairAction(s,action(s,'select')).parents,['bred-one','bred-two']);assert.match(pairParentName(s,'bred-one'),/bred-one/);assert.match(pairParentName(s,'bred-two'),/bred-two/);assert.notEqual(pairParentName(s,'bred-one'),pairParentName(s,'bred-two'));
});

test('replacement and removal bind current slot contents and reject stale or duplicate writes',()=>{
 const s=newSave(now),old=action(s),saved=store(s);assert.equal(planBreedingPairAction(saved,old).ok,false);const replacement=action(saved,'store',0,{name:'Replacement'}),replaced=planBreedingPairAction(saved,replacement);assert.equal(replaced.ok,true);assert.equal(planBreedingPairAction(replaced.save,replacement).ok,false);const remove=action(replaced.save,'remove'),removed=planBreedingPairAction(replaced.save,remove);assert.equal(removed.ok,true);assert.deepEqual(removed.save.hatchery.pairs,[null,null,null]);assert.equal(planBreedingPairAction(removed.save,remove).ok,false);assert.equal(removed.save.bones,s.bones);assert.deepEqual(removed.save.dinos,s.dinos);
});

test('latest-state commit rejects slot or ownership changes and preserves unrelated current progress',()=>{
 const s=newSave(now),a=action(s);for(const conflict of ['slot','parent']){let changed=conflict==='slot'?store(s):structuredClone(s);if(conflict==='parent')changed.dinos[0].owned=false;const r=breedingPairAction({action:a,readSave:()=>s,commit:apply=>apply(changed)});assert.equal(r.ok,false,conflict);}
 const current={...s,bones:99999,essence:71},r=breedingPairAction({action:a,readSave:()=>s,commit:apply=>apply(current)});assert.equal(r.ok,true);assert.equal(r.save.bones,99999);assert.equal(r.save.essence,71);assert.deepEqual(r.save.hatchery.eggs,s.hatchery.eggs);const saved=store(s),select=action(saved,'select'),changed=store(saved,0,{name:'Changed'});assert.equal(breedingPairAction({action:select,readSave:()=>saved,commit:apply=>apply(changed)}).ok,false);const selected=breedingPairAction({action:select,readSave:()=>saved,commit:apply=>apply(saved)});assert.equal(selected.save,saved);assert.deepEqual(selected.parents,['rex','raptor']);
});

test('malformed and older-schema pair plans preserve exact original device bytes and cannot replace cloud data',()=>{
 const good=store(newSave(now));for(const alter of [x=>x.version=28,x=>x.hatchery.pairs=[],x=>x.hatchery.pairs=[null,null,null,null],x=>x.hatchery.pairs[0]=['A','rex','raptor'],x=>x.hatchery.pairs[0]=['<>','rex','raptor'],x=>x.hatchery.pairs[0]=['Long'.repeat(7),'rex','raptor'],x=>x.hatchery.pairs[0]=['Same parent','rex','rex'],x=>x.hatchery.pairs[0]=['Number',1,'rex'],x=>x.hatchery.pairs[0].push('extra'),x=>x.hatchery.pairs[1]=['ragnar and swift','raptor','rex']]){const bad=structuredClone(good);alter(bad);const original=JSON.stringify(bad);assert.throws(()=>restore(bad,now));assert.ok(validateCloudSave(bad));const storage=new Storage();storage.setItem('k',original);loadDeviceSave(storage,'k',now);assert.ok([...storage.m.values()].includes(original));}for(const a of [action(good,'store',3),action(good,'store',0,{name:'Duplicate',parents:['rex','rex']}),action(good,'store',0,{parents:['unknown','raptor']}),action(good,'store',1,{name:'RAGNAR AND SWIFT'})])assert.equal(planBreedingPairAction(good,a).ok,false);
});

test('schema-28 originals remain backed up and pair plans survive export and independent clock reloads',async t=>{
 t.mock.timers.enable({apis:['Date'],now});const old=newSave(now);old.version=28;const raw=JSON.stringify(old),storage=new Storage();storage.setItem('k',raw);storage.setItem('k-format-backup','earlier original');const migrated=restore(old,now);assert.equal(migrated.version,EXPECTED_CURRENT_FORMAT);assert.equal(migrated.hatchery.pairs,undefined);const s=store(migrated);assert.equal((await createDeviceSaveGuard(storage,'k').write(s)).ok,true);assert.equal(storage.getItem('k-format-backup'),'earlier original');assert.equal(storage.getItem('k-format-backup-2'),raw);assert.ok(validateCloudSaveVersionTransition(s,old));assert.deepEqual(decodeSave(encodeSave(s)),s);for(const delta of [-31536000000,31536000000]){const code=`import fs from 'node:fs';import {restore} from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};console.log(JSON.stringify(restore(JSON.parse(fs.readFileSync(0,'utf8')),${now+delta}).hatchery.pairs));`;const child=spawnSync(process.execPath,['--input-type=module','-e',code],{input:serializeSave(s),encoding:'utf8'});assert.equal(child.status,0,child.stderr);assert.deepEqual(JSON.parse(child.stdout),s.hatchery.pairs);}
});

test('breeding and hatching keep saved plans without changing inheritance, payments or recovery',()=>{
 let s=newSave(now);s.bones=5000;s.idle.herbs=8;s.dinos[0].level=25;s.dinos[2].level=25;s=store(s);const result=breedEgg(s,'rex','raptor',species,now,()=>.1);assert.equal(result.ok,true);assert.deepEqual(result.save.hatchery.pairs,s.hatchery.pairs);const hatched=hatchEgg(result.save,result.egg.id,species,result.egg.readyAt);assert.equal(hatched.ok,true);assert.deepEqual(hatched.save.hatchery.pairs,s.hatchery.pairs);assert.equal(hatched.save.bones,3600);assert.equal(hatched.save.idle.herbs,5);assert.deepEqual(hatched.save.hatchery.cooldowns,result.save.hatchery.cooldowns);
});

test('three full Unicode plans fit the dense held-job roster without pruning or expanding the cloud cap',()=>{
 let s=heldIdentityCapacityCases().stacked;const members=s.dinos.filter(d=>d.owned).map(d=>d.id);s.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};s.dinos.forEach(d=>d.behaviour='nurturing');for(const run of [s.operations.active,s.dungeons.active,s.ancientHunts.active])run.snapshot.party.forEach(d=>d.behaviour='nurturing');s.hatchery.favorites=members.slice().sort((a,b)=>b.length-a.length).slice(0,12);const protectedCrew=new Set([...s.active,...s.missions.active.flatMap(j=>j.members),...s.operations.active.crew,...s.dungeons.active.crew,...s.ancientHunts.active.snapshot.crew]);s.dinos.forEach(d=>{if(!protectedCrew.has(d.id))d.retired=true;});const parents=s.dinos.filter(d=>d.owned&&speciesForDino(d)?.diet==='Carnivore').sort((a,b)=>b.id.length-a.id.length).slice(0,2).map(d=>d.id);for(let slot=0;slot<3;slot++)s=store(s,slot,{name:'龍'.repeat(23)+(slot+1),parents});const encoded=encodeSave(s);assert.ok(Buffer.byteLength(JSON.stringify(encoded))<250000);assert.equal(validateCloudSave(encoded),null);assert.deepEqual(decodeSave(encoded),s);assert.deepEqual(restore(encoded,now).hatchery.pairs,s.hatchery.pairs);assert.equal(s.dinos.length,192);assert.equal(s.dinos.filter(d=>d.retired).length,183);
});

test('the lightweight immutable mission schedules retain every exact catalog duration and route ID',()=>{assert.deepEqual(MISSION_SCHEDULES,SANCTUARY_MISSIONS.map(m=>[m.id,m.minutes]));const s=newSave(now);assert.equal(s.hatchery.pairs,undefined);validateBreedingPairs(s);});

test('the actual Hatchery distinguishes same-name offspring in both parent selectors',async()=>{const {createServer}=await import('vite'),{fileURLToPath}=await import('node:url'),React=await import('react'),{renderToStaticMarkup}=await import('react-dom/server');const vite=await createServer({root:fileURLToPath(new URL('..',import.meta.url)),logLevel:'silent',server:{middlewareMode:true,hmr:false,watch:null}});try{const {default:Page}=await vite.ssrLoadModule('/src/HatcheryPage.jsx'),s=newSave(now);for(const id of ['bred-one','bred-two'])s.dinos.push({...s.dinos[0],id,speciesId:'rex',name:'Twins',parents:[],generation:1});const html=renderToStaticMarkup(React.createElement(Page,{save:s,now,onBreed:()=>{},onHatch:()=>{},onActivate:()=>{},onRename:()=>{},onFavorite:()=>{}}));for(const field of ['A','B']){const select=html.match(new RegExp('<select[^>]*id="breeding-PARENT-'+field+'"[^>]*>([\\s\\S]*?)<\\/select>'))[1];assert.match(select,/<option value="bred-one">Twins · bred-one/);assert.match(select,/<option value="bred-two">Twins · bred-two/);}}finally{await vite.close();}});
