import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {build} from 'esbuild';
import {newSave,restore} from '../src/game.js';
import {freshExploration} from '../src/explorationState.js';
import {SEASON_REWARDS,SEASON_DURATION,discoverySlot,explorationCalendar} from '../src/explorationCatalog.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {encodeSave} from '../src/saveEncoding.js';
import {normalizeOperations} from '../src/operationState.js';
import {inspectSaveImport} from '../src/saveTransfer.js';
import {archivePreviousFormat} from '../src/saveFormatArchive.js';
import {reviewExploration,applyExploration} from '../src/explorationActions.js';
import {SEASON_TITLE_IDS,seasonTitleName,titlesForClaims,seasonTitleRecord,readSeasonRewards,migrateSeasonRewards} from '../src/seasonTitleState.js';
import {reviewSeasonTitle,applySeasonTitle} from '../src/seasonTitleActions.js';
import {combatPower} from '../src/endgame.js';
import {packShareCode} from '../src/packShare.js';
import {formationOrder} from '../src/packPresets.js';

const START=Date.parse('2026-06-07T12:01:00.000Z');
const clone=value=>structuredClone(value);
const rewards=[{bones:200,essence:0,shards:1},{bones:600,essence:2,shards:2},{bones:1500,essence:5,shards:3}];
function enrolled(claims=0,points=0){
 const save=newSave(START);
 save.stage=1001;save.bones=5000;save.essence=20;save.shards=8;save.idle.herbs=100;save.idle.stones=100;
 const exploration=freshExploration();
 exploration.total=points;exploration.seen=points?discoverySlot(START):-1;
 if(points)exploration.last[0]=exploration.seen;
 exploration.season={start:START,enrolled:START,points,claims};
 save.operations={...save.operations,exploration};
 return save;
}
function legacy(claims,points){const save=enrolled(claims,points);save.version=34;return save;}
const power=save=>combatPower(formationOrder(save).map(id=>save.dinos.find(dino=>dino.id===id)),save.idle,save.inventory,save.titans,save);
const memory=()=>{const data=new Map();return {getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,String(value))};};
function unchanged(save,run){const before=JSON.stringify(save);assert.throws(run);assert.equal(JSON.stringify(save),before);}

test('catalog keeps the three milestone titles and the existing resource amounts',()=>{
 assert.deepEqual(SEASON_REWARDS.map(reward=>reward.id),[...SEASON_TITLE_IDS]);
 assert.deepEqual(SEASON_REWARDS.map(reward=>seasonTitleName(reward.id)),['Trail Seeker','Discovery Keeper','Season Zero Pathfinder']);
 assert.deepEqual(SEASON_REWARDS.map(reward=>reward.target),[3,9,18]);
 assert.deepEqual(SEASON_REWARDS.map(reward=>reward.reward),rewards);
 assert.equal(titlesForClaims(0).includes('pathfinder'),false);
 assert.deepEqual(titlesForClaims(1),['trail-seeker']);
 assert.deepEqual(titlesForClaims(3),['trail-seeker','discovery-keeper']);
 assert.deepEqual(titlesForClaims(7),['trail-seeker','discovery-keeper','season-zero-pathfinder']);
});

test('fresh saves and unenrolled saves do not invent a title record',()=>{
 const fresh=newSave(START);
 assert.equal(fresh.version,SAVE_FORMAT_VERSION);
 assert.equal(fresh.operations.seasonRewards,undefined);
 assert.equal(restore(fresh,START).operations.seasonRewards,undefined);
});

for(const [label,claims,points,earned] of [
 ['none',0,18,null],
 ['partial',1,18,['trail-seeker']],
 ['two',3,18,['trail-seeker','discovery-keeper']],
 ['all',7,18,['trail-seeker','discovery-keeper','season-zero-pathfinder']],
])test('format 34 backfill follows claim bits only: '+label,()=>{
 const old=legacy(claims,points),before=JSON.stringify(old),bones=old.bones,essence=old.essence,shards=old.shards;
 const loaded=restore(clone(old),START);
 assert.equal(JSON.stringify(old),before);
 assert.equal(loaded.version,SAVE_FORMAT_VERSION);
 assert.equal(loaded.bones,bones);assert.equal(loaded.essence,essence);assert.equal(loaded.shards,shards);
 if(!earned)assert.equal(loaded.operations.seasonRewards,undefined);
 else{
  assert.deepEqual(loaded.operations.seasonRewards,{version:1,start:START,earned,equipped:null});
  assert.equal(loaded.operations.seasonRewards.equipped,null);
 }
 const again=restore(clone(loaded),START+1);
 assert.deepEqual(again.operations.seasonRewards??null,loaded.operations.seasonRewards??null);
 assert.equal(again.bones,bones);assert.equal(again.essence,essence);assert.equal(again.shards,shards);
});

test('points alone never grant a title, including a compact format-34 save',()=>{
 for(const compact of [false,true]){
  const old=legacy(0,18),before=JSON.stringify(old);
  const loaded=restore(compact?encodeSave(old):old,START);
  assert.equal(JSON.stringify(old),before);
  assert.equal(loaded.operations.seasonRewards,undefined);
  assert.equal(loaded.operations.exploration.season.points,18);
  assert.equal(loaded.operations.exploration.season.claims,0);
  assert.equal(loaded.bones,old.bones);
 }
});

test('a season claim pays the existing reward once and records the title unequipped',()=>{
 const save=enrolled(0,3),preview=reviewExploration(save,{kind:'season',index:0});
 assert.equal(preview.ok,true,preview.reason);
 assert.equal(JSON.stringify(save),JSON.stringify(save));
 const claimed=applyExploration(save,preview);
 assert.equal(claimed.ok,true,claimed.reason);
 assert.equal(claimed.save.bones,save.bones+200);
 assert.equal(claimed.save.essence,save.essence);
 assert.equal(claimed.save.shards,save.shards+1);
 assert.deepEqual(claimed.save.operations.seasonRewards,{version:1,start:START,earned:['trail-seeker'],equipped:null});
 assert.equal(applyExploration(claimed.save,preview).ok,false);
 assert.equal(claimed.save.bones,save.bones+200);
 const reloaded=restore(encodeSave(claimed.save),START+SEASON_DURATION+1);
 assert.deepEqual(reloaded.operations.seasonRewards,claimed.save.operations.seasonRewards);
 assert.equal(reloaded.bones,claimed.save.bones);
 assert.equal(reviewExploration(reloaded,{kind:'season',index:0}).ok,false);
});

test('an overflowing balance claims nothing and writes no title',()=>{
 const save=enrolled(0,3);save.shards=Number.MAX_SAFE_INTEGER;
 const before=JSON.stringify(save),result=applyExploration(save,reviewExploration(save,{kind:'season',index:0}));
 assert.equal(result.ok,false);
 assert.equal(JSON.stringify(save),before);
});

test('malformed and disguised title records fail closed without changing the save',()=>{
 const current=enrolled(7,18);current.operations.seasonRewards=seasonTitleRecord(current.operations.exploration.season,'discovery-keeper');
 const valid=clone(current.operations.seasonRewards);
 for(const edit of [
  record=>{record.extra=true;},
  record=>{record.version=2;},
  record=>{record.start++;},
  record=>{record.earned=['pathfinder'];},
  record=>{record.earned=['trail-seeker'];},
  record=>{record.earned.push('trail-seeker');},
  record=>{record.earned.reverse();},
  record=>{record.equipped='pathfinder';},
  record=>{record.equipped='missing';},
  record=>{delete record.equipped;},
 ]){
  const save=clone(current);edit(save.operations.seasonRewards);
  unchanged(save,()=>restore(save,START));
  unchanged(save,()=>normalizeOperations(save.operations));
 }
 const disguised=legacy(1,3);disguised.operations.seasonRewards=seasonTitleRecord(disguised.operations.exploration.season);
 unchanged(disguised,()=>restore(disguised,START));
 unchanged(disguised,()=>inspectSaveImport(disguised));
 const versionless=enrolled(1,3);delete versionless.version;versionless.operations.seasonRewards=valid;
 unchanged(versionless,()=>restore(versionless,START));
 const erased=clone(current);erased.operations.seasonRewards=null;
 unchanged(erased,()=>restore(erased,START));
 assert.deepEqual(readSeasonRewards(valid,current.operations.exploration).equipped,'discovery-keeper');
});

test('equip and unequip one title, and a stale review changes nothing',()=>{
 const save=enrolled(7,18);
 save.operations.seasonRewards=seasonTitleRecord(save.operations.exploration.season);
 const beforePower=power(save),beforeCode=packShareCode(save),beforeResources=[save.bones,save.essence,save.shards];
 const equip=reviewSeasonTitle(save,{equip:'season-zero-pathfinder'});
 assert.equal(equip.ok,true,equip.reason);
 assert.equal(JSON.stringify(save.operations.seasonRewards.equipped),JSON.stringify(null));
 const equipped=applySeasonTitle(save,equip);
 assert.equal(equipped.ok,true,equipped.reason);
 assert.equal(equipped.save.operations.seasonRewards.equipped,'season-zero-pathfinder');
 assert.deepEqual(equipped.save.operations.seasonRewards.earned,save.operations.seasonRewards.earned);
 assert.deepEqual([equipped.save.bones,equipped.save.essence,equipped.save.shards],beforeResources);
 assert.equal(power(equipped.save),beforePower);
 assert.equal(packShareCode(equipped.save),beforeCode);
 assert.equal(applySeasonTitle(equipped.save,equip).ok,false);
 const remove=reviewSeasonTitle(equipped.save,{equip:null});
 const cleared=applySeasonTitle(equipped.save,remove);
 assert.equal(cleared.ok,true,cleared.reason);
 assert.equal(cleared.save.operations.seasonRewards.equipped,null);
 assert.equal(power(cleared.save),beforePower);
 assert.equal(packShareCode(cleared.save),beforeCode);
 const stale=reviewSeasonTitle(cleared.save,{equip:'trail-seeker'});
 const moved=applySeasonTitle(equipped.save,stale);
 assert.equal(moved.ok,false);
 assert.match(moved.reason,/Review them again/);
 assert.equal(equipped.save.operations.seasonRewards.equipped,'season-zero-pathfinder');
 assert.equal(reviewSeasonTitle(save,{equip:'pathfinder'}).ok,false);
 assert.equal(migrateSeasonRewards(save.operations,35).seasonRewards.equipped,null);
});

test('pause and close keep earned and equipped titles',()=>{
 const save=enrolled(1,9);
 save.operations.seasonRewards=seasonTitleRecord(save.operations.exploration.season,'trail-seeker');
 const paused={...explorationCalendar(START+1000,START),version:2,control:{revision:4,enrollmentOpen:false,enrollmentPaused:true}};
 const closed=explorationCalendar(START+SEASON_DURATION,START);
 assert.equal(reviewExploration(save,{kind:'enroll'},paused).ok,false);
 assert.equal(reviewExploration(save,{kind:'enroll'},closed).ok,false);
 for(const calendar of [paused,closed]){
  const preview=reviewExploration(save,{kind:'season',index:1},calendar);
  const claimed=applyExploration(save,preview,calendar);
  assert.equal(claimed.ok,true,claimed.reason);
  assert.equal(claimed.save.operations.seasonRewards.equipped,'trail-seeker');
  assert.deepEqual(claimed.save.operations.seasonRewards.earned,['trail-seeker','discovery-keeper']);
  assert.equal(claimed.save.bones,save.bones+600);
 }
 const kept=restore(clone(save),START+SEASON_DURATION+5);
 assert.equal(kept.operations.seasonRewards.equipped,'trail-seeker');
 assert.deepEqual(kept.operations.seasonRewards.earned,['trail-seeker']);
 assert.equal(kept.bones,save.bones);
});

test('format 34 is archived before the upgraded title record is written',()=>{
 const old=legacy(7,18),raw=JSON.stringify(old),storage=memory();
 storage.setItem('k',raw);
 const loaded=restore(clone(old),START);
 archivePreviousFormat(storage,'k',raw,loaded);
 assert.equal(storage.getItem('k-format-backup'),raw);
 assert.equal(JSON.parse(storage.getItem('k-format-backup')).operations.seasonRewards,undefined);
 assert.deepEqual(loaded.operations.seasonRewards.earned,titlesForClaims(7));
});

test('normalizing operations keeps a valid record and rejects a bad one untouched',()=>{
 const save=enrolled(1,3);save.operations.seasonRewards=seasonTitleRecord(save.operations.exploration.season);
 assert.deepEqual(normalizeOperations(save.operations).seasonRewards,save.operations.seasonRewards);
 const bad=clone(save);bad.operations.seasonRewards.earned=['pathfinder'];
 unchanged(bad.operations,()=>normalizeOperations(bad.operations));
});

const built=await build({entryPoints:[fileURLToPath(new URL('../src/ExpeditionProfile.jsx',import.meta.url))],
 bundle:true,platform:'node',format:'cjs',write:false,external:['react'],loader: {'.css': 'empty', '.webp': 'dataurl'}});
const module={exports:{}};
new Function('require','module','exports',built.outputFiles[0].text)(createRequire(import.meta.url),module,module.exports);
const Profile=module.exports.default;

test('Expedition Profile offers the earned title and does not put it in the pack share code',()=>{
 const save=enrolled(1,3);save.operations.seasonRewards=seasonTitleRecord(save.operations.exploration.season,'trail-seeker');
 const html=renderToStaticMarkup(React.createElement(Profile,{save,blocked:false,onApplyFormation(){},onApplyTitle(){}}));
 assert.match(html,/aria-label="Season titles"/);
 assert.match(html,/Equipped title: Trail Seeker/);
 assert.match(html,/does not change pack power, share codes or community profiles/);
 assert.doesNotMatch(html,/Discovery Keeper|Season Zero Pathfinder/);
 assert.match(html,new RegExp(packShareCode(save).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')));
 assert.equal((html.match(/Trail Seeker/g)||[]).length,2);
});
