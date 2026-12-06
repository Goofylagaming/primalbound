import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {ACTIVITIES,OFFLINE_CAP_MS,MASTERY} from '../src/campSkills.js';
import {OUTPOST_NAV} from '../src/outpostView.js';
import {RESOURCE_GUIDE} from '../src/resourceGuide.js';

const navIds=new Set(OUTPOST_NAV.flatMap(group=>group.items.map(([id])=>id)));

test('resource guide covers the live supplies and all guide links open real activities',()=>{
 assert.deepEqual(RESOURCE_GUIDE.map(resource=>resource.id),['bones','essence','shards','herbs','stones','stamina']);
 for(const resource of RESOURCE_GUIDE){
  assert.ok(resource.summary.length>0);
  for(const source of resource.sources)for(const [tab] of source.actions)assert.ok(navIds.has(tab),`${resource.id} source action ${tab} must be navigable`);
  for(const use of resource.uses)assert.ok(navIds.has(use.tab),`${resource.id} use ${use.tab} must be navigable`);
 }
});

test('guide balances always reflect the current save without changing it',()=>{
 const save=newSave(1);
 save.bones=1234;save.essence=8;save.shards=6;save.idle.herbs=11;save.idle.stones=12;save.stamina.value=42;
 const before=JSON.stringify(save);
 const expected={bones:1234,essence:8,shards:6,herbs:11,stones:12,stamina:42};
 for(const resource of RESOURCE_GUIDE)assert.equal(resource.balance(save),expected[resource.id]);
 assert.equal(JSON.stringify(save),before);
});

test('Bones guide rates, offline cap and mastery ceiling match gathering rules',()=>{
 const bones=RESOURCE_GUIDE.find(resource=>resource.id==='bones');
 const quarry=bones.sources.find(source=>source.title==='Fossil Quarry').text;
 const rates=ACTIVITIES.filter(activity=>activity.skill==='fossils').map(activity=>`${activity.amount} Bones / ${activity.ms/60000} min`);
 for(const rate of rates)assert.ok(quarry.includes(rate),`guide should include ${rate}`);
 assert.ok(quarry.includes(`${OFFLINE_CAP_MS/3600000} hours`));
 assert.ok(quarry.includes(`${MASTERY.at(-1).gatherPercent}%`));
 assert.ok(bones.sources.some(source=>source.title==='Campaign victories'));
 assert.ok(bones.sources.some(source=>source.title==='Contracts and rewards'));
});
