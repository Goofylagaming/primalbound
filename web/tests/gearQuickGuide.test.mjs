import test from 'node:test';
import assert from 'node:assert/strict';
import {GEAR_QUICK_GUIDE} from '../src/gearQuickGuide.js';
import {GEAR_MAX_LEVEL,GEAR_STAT_PER_LEVEL,REGULAR_ENCOUNTER_GEAR_CHANCE,GEAR_UPGRADE_BONES_PER_LEVEL,GEAR_UPGRADE_STONE_PER_LEVEL,gearUpgradeCost,itemNumbers,gearDefinition} from '../src/equipment.js';

test('quick gear guide accurately describes drops, guardian sets and upgrades',()=>{
 const text=GEAR_QUICK_GUIDE.map(step=>step.text).join(' ');
 assert.match(text,new RegExp(`${Math.round(REGULAR_ENCOUNTER_GEAR_CHANCE*100)}%`));
 assert.match(text,/bosses always drop gear/i);
 assert.match(text,/stage you beat/i);
 assert.match(text,/mutant guardian bosses drop pieces from their linked sets/i);
 assert.match(text,new RegExp(`${Math.round(GEAR_STAT_PER_LEVEL*100)}% of the item’s base stats`));
 assert.match(text,new RegExp(`${GEAR_UPGRADE_BONES_PER_LEVEL} Bones`));
 assert.match(text,new RegExp(`${GEAR_UPGRADE_STONE_PER_LEVEL} Stone`));
 assert.match(text,new RegExp(`level ${GEAR_MAX_LEVEL}`));
});

test('guide upgrade costs and displayed stats use the same capped live rules',()=>{
 assert.deepEqual(gearUpgradeCost(1),{bones:120,stones:3});
 assert.deepEqual(gearUpgradeCost(9),{bones:1080,stones:27});
 assert.equal(gearUpgradeCost(GEAR_MAX_LEVEL),null);
 assert.equal(gearUpgradeCost(0),null);
 const definition=gearDefinition('flint-fangs');
 const upgraded=itemNumbers({baseId:definition.id,level:GEAR_MAX_LEVEL});
 assert.equal(upgraded.attack,Math.round(definition.attack*(1+(GEAR_MAX_LEVEL-1)*GEAR_STAT_PER_LEVEL)));
});
