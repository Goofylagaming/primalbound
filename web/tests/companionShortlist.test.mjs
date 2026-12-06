import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore,species,encounters} from '../src/game.js';
import {companionFavourites,shortlistCandidates,favouriteCompanionAction} from '../src/companionShortlist.js';
import {sanctuaryView} from '../src/sanctuaryView.js';
import {missionCrewReason,quoteMission,dispatchMission} from '../src/sanctuaryMissions.js';
import {createBattle} from '../src/combatV2.js';
import {createDeviceBackup,inspectSaveImport} from '../src/saveTransfer.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=1793070000000;
const add=(s,id)=>favouriteCompanionAction({id,readSave:()=>s,setSave:()=>{}});

test('shortlist identifies exact natural and bred individuals, searches species/names and leaves roster intact',()=>{
 const s=newSave(now);s.dinos.push({...s.dinos[0],id:'bred-shortlist-one',speciesId:'rex',name:'Moon Biscuit'},{...s.dinos[0],id:'bred-shortlist-two',speciesId:'rex',name:'Moon Biscuit'});s.hatchery.favorites=['tri','bred-shortlist-two'];const before=JSON.stringify(s);
 assert.deepEqual(shortlistCandidates(s,{favouritesOnly:true}).map(d=>d.id),['tri','bred-shortlist-two']);
 assert.deepEqual(shortlistCandidates(s,{favouritesOnly:true,query:'  MOON biscuit '}).map(d=>d.id),['bred-shortlist-two']);
 assert.deepEqual(shortlistCandidates(s,{favouritesOnly:true,query:'tyrannosaurus'}).map(d=>d.id),['bred-shortlist-two']);
 assert.equal(JSON.stringify(s),before);assert.ok(!companionFavourites(s).has('bred-shortlist-one'));
});
test('mission searches and favourite filters never hide selected crew or bypass active/away availability',()=>{
 const s=newSave(now);s.hatchery.favorites=['tri'];s.active=['tri'];const quote=quoteMission(s,'fernwood-foraging',['rex'],species,now);s.missions=dispatchMission(s,'fernwood-foraging',['rex'],quote.token,species,now).save.missions;
 assert.deepEqual(shortlistCandidates(s,{favouritesOnly:true,query:'no-match',selected:['rex','raptor','missing']}).map(d=>d.id),['rex','raptor']);
 assert.ok(missionCrewReason(s,'tri',now));assert.ok(missionCrewReason(s,'rex',now));assert.equal(missionCrewReason(s,'raptor',now),'');
 assert.deepEqual(shortlistCandidates(s,{favouritesOnly:true}).map(d=>d.id),['tri']);s.dinos.find(d=>d.id==='tri').owned=false;assert.equal(shortlistCandidates(s,{favouritesOnly:true,selected:['tri']}).length,0);
});
test('collection favourite filtering, stable sorting and page bounds react to shared Hatchery changes',()=>{
 const s=newSave(now);s.dinos.forEach(d=>d.owned=true);s.hatchery.favorites=s.dinos.slice(25,37).map(d=>d.id);const original=s.dinos.map(d=>d.id);
 const v=sanctuaryView(s,{filter:'Favourites',page:400});assert.equal(v.total,12);assert.equal(v.favourites,12);assert.equal(v.page,1);assert.equal(v.items.length,12);
 const sorted=sanctuaryView(s,{sort:'Favourites first'});assert.equal(sorted.items.length,24);assert.ok(sorted.items.slice(0,12).every(x=>s.hatchery.favorites.includes(x.dino.id)));assert.deepEqual(s.dinos.map(d=>d.id),original);
 s.hatchery.favorites=[];assert.equal(sanctuaryView(s,{filter:'Favourites'}).total,0);assert.equal(sanctuaryView(s,{filter:'Favourites'}).pages,1);
});
test('favourite actions preserve the twelve-member cap and ownership using current state, without double toggling',()=>{
 const s=newSave(now);s.dinos.forEach(d=>d.owned=true);s.hatchery.favorites=s.dinos.slice(0,12).map(d=>d.id);let calls=0;
 assert.equal(favouriteCompanionAction({id:s.dinos[12].id,readSave:()=>s,setSave:()=>calls++}).ok,false);assert.equal(calls,0);
 assert.equal(add(s,'missing').ok,false);const fresh=newSave(now);assert.equal(add(fresh,'spino').ok,false);
 let current=s;const result=favouriteCompanionAction({id:'rex',readSave:()=>current,setSave:fn=>{current=fn(current);const once=current;current=fn(current);assert.equal(current,once);}});assert.equal(result.favorite,false);assert.equal(current.hatchery.favorites.length,11);assert.equal(add(current,s.dinos[12].id).ok,true);
 const eleven={...s,hatchery:{...s.hatchery,favorites:s.hatchery.favorites.slice(0,11)}};let guarded;favouriteCompanionAction({id:s.dinos[12].id,readSave:()=>eleven,setSave:fn=>{guarded=fn(s);}});assert.equal(guarded,s);
 let untouched=fresh;favouriteCompanionAction({id:'rex',readSave:()=>fresh,setSave:fn=>{const removed={...fresh,dinos:fresh.dinos.map(d=>d.id==='rex'?{...d,owned:false}:d)};untouched=fn(removed);assert.equal(untouched,removed);}});
});
test('a favourite changes only the existing list, with identical battle units and mission terms',()=>{
 const s=newSave(now);s.active=['tri','raptor'];const selected=s.dinos.filter(d=>d.owned),before=createBattle(encounters[0],selected,s),quote=quoteMission(s,'fernwood-foraging',['rex'],species,now),r=add(s,'rex');assert.equal(r.ok,true);
 const expected=structuredClone(s);expected.hatchery.favorites=['rex'];assert.deepEqual(r.save,expected);
 assert.deepEqual(createBattle(encounters[0],selected,r.save),before);assert.deepEqual(quoteMission(r.save,'fernwood-foraging',['rex'],species,now),quote);
});
test('old shared favourites survive device download, import, cloud validation and independent clock reloads',()=>{
 const old=newSave(now);old.hatchery.favorites=['tri','rex'];const original=JSON.stringify(old),loaded=restore(old,now);assert.deepEqual(loaded.hatchery.favorites,['tri','rex']);assert.equal(JSON.stringify(old),original);
 const s=add(loaded,'raptor').save,backup=createDeviceBackup(s,new Date(now).toISOString()),result=inspectSaveImport(JSON.parse(backup.contents),backup.contents,now);assert.deepEqual(result.restored.hatchery.favorites,['tri','rex','raptor']);assert.equal(validateCloudSave(s),null);assert.equal(s.version,old.version);
 const module=new URL('../src/game.js',import.meta.url).href;
 for(const offset of [-31536000000,31536000000]){const child=spawnSync(process.execPath,['--input-type=module','-e',`import fs from 'node:fs';import {restore} from ${JSON.stringify(module)};const s=restore(JSON.parse(fs.readFileSync(0,'utf8')),${now+offset});console.log(JSON.stringify(s.hatchery.favorites));`],{input:JSON.stringify(s),encoding:'utf8'});assert.equal(child.status,0,child.stderr);assert.deepEqual(JSON.parse(child.stdout),['tri','rex','raptor']);}
});
