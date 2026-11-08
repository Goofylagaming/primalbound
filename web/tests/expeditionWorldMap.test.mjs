import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {expeditionMapRegions} from '../src/expeditionWorldMap.js';

test('map progress and frontier follow the saved stage across region and tier boundaries',()=>{
 const save=newSave(0);
 let regions=expeditionMapRegions({...save,stage:51},0);
 assert.equal(regions.length,20);
 assert.equal(regions[0].percent,100);
 assert.equal(regions[1].frontier,true);
 assert.equal(regions[1].cleared,0);
 assert.equal(regions[2].unlocked,false);
 regions=expeditionMapRegions({...save,stage:1001},1);
 assert.equal(regions[0].first,1001);
 assert.equal(regions[0].frontier,true);
 assert.equal(regions[1].unlocked,false);
 assert.ok(expeditionMapRegions({...save,stage:10001},9).every(region=>region.percent===100&&!region.frontier));
});
