import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,restore} from '../src/game.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {normalizeEquipmentBuilds} from '../src/equipmentBuildState.js';
import {reviewEquipmentBuild,applyEquipmentBuild,equipmentBuildAction} from '../src/equipmentBuilds.js';
import {makeGear,equipGear,equipmentStats} from '../src/equipment.js';
import {SET_EQUIPMENT} from '../src/equipmentSets.js';
import {createDeviceBackup,inspectSaveImport} from '../src/saveTransfer.js';
import {operationReview,dispatchOperation} from '../src/expeditionOperations.js';
import {biomes,encounters} from '../src/game.js';
const now=1793105000000,crew=['rex','tri','raptor'];
const plan=(s,kind='save',extra={})=>reviewEquipmentBuild(s,{kind,slot:0,name:'Original field gear',crew,...extra});
const perform=(s,kind='save',extra={})=>{const r=applyEquipmentBuild(s,plan(s,kind,extra));assert.equal(r.ok,true,r.reason);return r.save;};
const recorded=()=>perform(newSave(now));

test('five slots preserve exact item identities, empty slots, crew order and independent records',()=>{
 let s=newSave(now);const before=JSON.stringify(s.inventory);
 for(let slot=0;slot<5;slot++)s=perform(s,'save',{slot,name:'Field gear '+slot,crew:slot===4?['raptor']:crew});
 assert.equal(s.equipmentBuilds.builds.length,5);assert.deepEqual(s.equipmentBuilds.builds[0].gear,[{fang:'starter-weapon'},{hide:'starter-armor'},{relic:'starter-relic'}]);
 assert.equal(JSON.stringify(s.inventory),before);assert.equal(plan(s,'save',{slot:5}).ok,false);
 s.equipmentBuilds.builds[0].gear[0].fang='changed';assert.equal(s.equipmentBuilds.builds[1].gear[0].fang,'starter-weapon');assert.equal(s.inventory.equipped.rex.fang,'starter-weapon');
});
test('normalization rejects whole malformed builds without partial crew or duplicated items',()=>{
 const good=recorded().equipmentBuilds.builds[0];
 for(const edit of [b=>b.slot=-1,b=>b.name='<bad>',b=>b.crew.push('rex'),b=>b.crew[0]='__proto__',b=>b.gear.pop(),b=>b.gear[1].hide='starter-weapon',b=>b.gear[0].other='x',b=>b.gear[0].fang='x'.repeat(101)]){const b=structuredClone(good);edit(b);assert.deepEqual(normalizeEquipmentBuilds({version:1,builds:[b]}).builds,[]);}
 const raw={version:1,builds:[good,good,{...good,slot:1}]},before=JSON.stringify(raw),loaded=normalizeEquipmentBuilds(raw);assert.equal(loaded.builds.length,2);loaded.builds[0].crew[0]='x';assert.equal(JSON.stringify(raw),before);assert.deepEqual(normalizeEquipmentBuilds({version:2,builds:[good]}).builds,[]);
});
test('application changes the whole recorded crew atomically, clears empty slots and never changes party or currency',()=>{
 let s=recorded();s.inventory.items.push({...makeGear('flint-fangs',now),uid:'spare-fang'});s.inventory.equipped={rex:{fang:'spare-fang',hide:'starter-armor'},tri:{},raptor:{relic:'starter-relic'}};s.active=['raptor'];s.formation=['raptor'];
 const before=structuredClone(s),r=applyEquipmentBuild(s,plan(s,'apply'));assert.equal(r.ok,true,r.reason);assert.deepEqual(r.save.inventory.equipped,{rex:{fang:'starter-weapon'},tri:{hide:'starter-armor'},raptor:{relic:'starter-relic'}});assert.deepEqual(r.save.inventory.items,before.inventory.items);assert.deepEqual(r.save.active,before.active);assert.deepEqual(r.save.formation,before.formation);assert.equal(r.save.bones,s.bones);assert.equal(r.save.idle.stones,s.idle.stones);assert.deepEqual(s,before);
});
test('items may transfer within the explicitly reviewed crew without temporary duplicate ownership',()=>{
 const s=recorded();s.inventory.equipped={rex:{},tri:{fang:'starter-weapon',hide:'starter-armor'},raptor:{relic:'starter-relic'}};const r=applyEquipmentBuild(s,plan(s,'apply'));assert.equal(r.ok,true,r.reason);assert.equal(r.save.inventory.equipped.rex.fang,'starter-weapon');assert.equal(r.save.inventory.equipped.tri.fang,undefined);assert.equal(Object.values(r.save.inventory.equipped).flatMap(Object.values).filter(uid=>uid==='starter-weapon').length,1);
});
test('outside owners, missing items, missing companions and invalid slots block every gear change',()=>{
 for(const edit of [s=>{s.inventory.equipped={rex:{},tri:{hide:'starter-armor'},raptor:{relic:'starter-relic'},stego:{fang:'starter-weapon'}};},s=>s.inventory.items.shift(),s=>s.dinos.find(d=>d.id==='tri').owned=false,s=>s.inventory.items[0].baseId='bark-plating']){const s=recorded();edit(s);const before=JSON.stringify(s);assert.equal(plan(s,'apply').ok,false);assert.equal(JSON.stringify(s),before);}
});
test('battle preparation and every frozen assignment block applying; metadata still saves safely',()=>{
 for(const change of [s=>s.missions.active=[{members:['rex']}],s=>s.operations.active={crew:['tri']},s=>s.dungeons.active={crew:['raptor']},s=>s.ancientHunts.active={snapshot:{crew:['rex']}}]){const s=recorded();change(s);assert.equal(plan(s,'apply').ok,false);assert.equal(plan(s,'save').ok,true);assert.equal(plan(s,'remove').ok,true);}
 for(const context of [{battleActive:true},{battlePreparing:true}])assert.equal(reviewEquipmentBuild(recorded(),{kind:'apply',slot:0},context).ok,false);
});
test('canonical review rejects altered content, stale item upgrades, slot replacements and crew naming changes',()=>{
 const original=recorded(),p=plan(original,'apply');
 for(const edit of [r=>r.review.build.gear[0].fang='invented',r=>r.review.rows[0].after.attack=999999,r=>r.review.token='forged']){const changed=structuredClone(p);edit(changed);assert.equal(applyEquipmentBuild(original,changed).ok,false);}
 for(const edit of [s=>s.inventory.items[0].level++,s=>s.equipmentBuilds.builds[0].name='Replaced',s=>s.dinos[0].name='New name',s=>s.inventory.equipped.rex={}]){const s=structuredClone(original);edit(s);const before=JSON.stringify(s);assert.equal(applyEquipmentBuild(s,p).ok,false);assert.equal(JSON.stringify(s),before);}
});
test('wallet ticks and locking do not expire a gear review; upgrades follow the same identity after fresh review',()=>{
 const s=recorded(),p=plan(s,'apply');s.bones+=10;s.idle.last+=10000;s.inventory.items[0].locked=true;assert.equal(applyEquipmentBuild(s,p).ok,true);
 const before=s.equipmentBuilds.builds[0].gear[0].fang;s.inventory.items[0].level=10;const fresh=plan(s,'apply');assert.equal(fresh.review.rows[0].slots[0].after.level,10);assert.equal(fresh.review.build.gear[0].fang,before);assert.equal(applyEquipmentBuild(s,fresh).save.inventory.items[0].locked,true);
});
test('saving, replacing and removing require the exact reviewed slot; removal never deletes equipment',()=>{
 let s=recorded();const replacement=plan(s,'save',{name:'Replacement'}),removal=plan(s,'remove');s=perform(s,'save',{name:'Other replacement'});assert.equal(applyEquipmentBuild(s,replacement).ok,false);assert.equal(applyEquipmentBuild(s,removal).ok,false);
 const worn=structuredClone(s.inventory);s=perform(s,'remove');assert.deepEqual(s.equipmentBuilds.builds,[]);assert.deepEqual(s.inventory,worn);
});
test('missing gear and missing recorded companions can still be forgotten without partial recovery',()=>{
 const s=recorded();s.inventory.items=[];s.dinos=s.dinos.filter(d=>d.id!=='rex');const before=structuredClone(s.inventory);assert.equal(plan(s,'apply').ok,false);const r=applyEquipmentBuild(s,plan(s,'remove'));assert.equal(r.ok,true,r.reason);assert.deepEqual(r.save.inventory,before);assert.equal(r.save.equipmentBuilds.builds.length,0);
});
test('schema 20 migration is pure and preserves active jobs and worn equipment without inventing presets',()=>{
 const old=newSave(now);old.version=20;delete old.equipmentBuilds;const q=operationReview(old,{typeId:'survey',biomeId:biomes[0].id,modifierId:'none',supply:'none',crew},{biomes,encounters});const held=dispatchOperation(old,q,now).save;const before=JSON.stringify(held),loaded=restore(held,now);assert.equal(loaded.version,SAVE_FORMAT_VERSION);assert.deepEqual(loaded.equipmentBuilds,{version:1,builds:[]});assert.deepEqual(loaded.operations.active,held.operations.active);assert.deepEqual(loaded.inventory,held.inventory);assert.equal(JSON.stringify(held),before);
});
test('backup/import and fresh separate processes preserve saved item identities across clock changes',()=>{
 const s=recorded(),backup=createDeviceBackup(s),raw=JSON.parse(backup.contents),loaded=inspectSaveImport(raw,backup.contents,now).restored;assert.deepEqual(loaded.equipmentBuilds,s.equipmentBuilds);
 for(const offset of [-31536000000,31536000000]){const script=`import {readFileSync} from 'node:fs';import {restore} from ${JSON.stringify(new URL('../src/game.js',import.meta.url).href)};const s=restore(JSON.parse(readFileSync(0,'utf8')),${now+offset});process.stdout.write(JSON.stringify({builds:s.equipmentBuilds,gear:s.inventory}));`;const p=spawnSync(process.execPath,['--input-type=module','-e',script],{input:JSON.stringify(s),encoding:'utf8'});assert.equal(p.status,0,p.stderr);assert.deepEqual(JSON.parse(p.stdout),{builds:s.equipmentBuilds,gear:s.inventory});}
});
test('sets and exact stats in a reviewed loadout use the live equipment calculator',()=>{
 let s=newSave(now);const defs=SET_EQUIPMENT.filter(d=>d.setId===SET_EQUIPMENT[0].setId&&d.expeditionTier===SET_EQUIPMENT[0].expeditionTier).slice(0,3);s.inventory.items.push(...defs.map((d,i)=>({...makeGear(d.id,now),uid:'set-'+i})));s.inventory.equipped.rex=Object.fromEntries(defs.map((d,i)=>[d.slot,'set-'+i]));s=perform(s);s.inventory.equipped.rex={};const p=plan(s,'apply');assert.ok(p.review.rows[0].afterSets.length>=2);const result=applyEquipmentBuild(s,p);assert.equal(result.ok,true,result.reason);assert.deepEqual(p.review.rows[0].after,equipmentStats('rex',result.save.inventory));
});
test('controller rereads save and battle context after lazy loading and before React commits',()=>{
 const s=recorded(),p=plan(s,'apply');let updates=0;const changed=structuredClone(s);changed.inventory.items[0].level=2;assert.equal(equipmentBuildAction({planned:p,readSave:()=>changed,setSave:()=>updates++}).ok,false);assert.equal(updates,0);
 let committed;equipmentBuildAction({planned:p,readSave:()=>s,setSave:fn=>{committed=fn(changed);}});assert.equal(committed,changed);
 let context={};equipmentBuildAction({planned:p,readSave:()=>s,readContext:()=>context,setSave:fn=>{context={battleActive:true};committed=fn(s);}});assert.equal(committed,s);
});
