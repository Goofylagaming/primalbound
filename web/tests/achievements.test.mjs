import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {ACHIEVEMENTS,evaluateAchievements} from '../src/platform/achievements.js';
import {JOURNEY_GOALS} from '../src/journey.js';
import {ACCOLADES} from '../src/companionChronicle.js';
import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import {newSave} from '../src/game.js';

const fixture=JSON.parse(fs.readFileSync(new URL('./fixtures/w89-achievement-saves.json',import.meta.url),'utf8'));
const COLLECTION=new Set(['species','hybrids']);
function saveFrom(entry){
 const save=structuredClone(entry.save);
 if(entry.ownedSpecies)save.dinos=Array.from({length:entry.ownedSpecies},(_,index)=>({id:'species-'+index,owned:true}));
 if(entry.ownedIds)save.dinos=entry.ownedIds.map(id=>({id,owned:true}));
 return save;
}

test('catalogue maps every journey goal and chronicle accolade once',()=>{
 assert.equal(SAVE_FORMAT_VERSION,38);
 assert.equal(ACHIEVEMENTS.length,JOURNEY_GOALS.length+ACCOLADES.length);
 assert.equal(new Set(ACHIEVEMENTS.map(entry=>entry.id)).size,ACHIEVEMENTS.length);
 assert.deepEqual(ACHIEVEMENTS.filter(entry=>entry.source!=='chronicle').map(entry=>entry.sourceId),JOURNEY_GOALS.map(goal=>goal.id));
 assert.deepEqual(ACHIEVEMENTS.filter(entry=>entry.source==='chronicle').map(entry=>[entry.sourceId,entry.metric,entry.target]),ACCOLADES.map(accolade=>[accolade.id,accolade.kind,accolade.at]));
 for(const goal of JOURNEY_GOALS){
  const entry=ACHIEVEMENTS.find(item=>item.sourceId===goal.id&&item.source!=='chronicle');
  assert.equal(entry.target,goal.target);
  assert.equal(entry.metric,goal.metric);
  assert.equal(entry.name,goal.name);
  assert.equal(entry.summary,goal.description);
  assert.equal(entry.source,COLLECTION.has(goal.metric)?'collection':'milestone');
  assert.equal(entry.reward,undefined);
 }
});

for(const entry of fixture.cases)test('fixture save: '+entry.name,()=>{
 const save=saveFrom(entry),before=JSON.stringify(save);
 assert.deepEqual(evaluateAchievements(save),entry.unlocks);
 assert.deepEqual(evaluateAchievements(save),entry.unlocks);
 assert.equal(JSON.stringify(save),before);
 assert.equal(save.version??36,36);
});

test('a live starter save unlocks nothing and keeps format 38',()=>{
 const save=newSave(1794220800000),before=JSON.stringify(save);
 assert.equal(save.version,38);
 assert.deepEqual(evaluateAchievements(save),[]);
 assert.equal(JSON.stringify(save),before);
 save.stage=11;
 const once=evaluateAchievements(save),twice=evaluateAchievements(save);
 assert.deepEqual(once,['pb_milestone_first_trail']);
 assert.deepEqual(twice,once);
 assert.equal(save.bones,450);
 assert.equal(save.version,38);
});

test('empty and non-object saves unlock nothing',()=>{
 for(const save of [null,undefined,0,'save',[],{}])assert.deepEqual(evaluateAchievements(save),[]);
});

test('the W89 note names every achievement id',()=>{
 const note=fs.readFileSync(new URL('../../docs/W89-STEAM-INTEGRATION.md',import.meta.url),'utf8');
 for(const entry of ACHIEVEMENTS)assert.equal(note.includes(entry.id),true,entry.id);
 assert.equal(note.includes('SAVE_FORMAT_VERSION'),false);
 assert.match(note,/format 37/);
});
