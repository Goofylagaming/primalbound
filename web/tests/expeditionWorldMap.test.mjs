import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {expeditionMapRegions,expeditionLandmarks} from '../src/expeditionWorldMap.js';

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

test('landmark clues unlock per tier and resolve to exact fossil and Hunt records',()=>{
 const save=newSave(0), hunts=[{id:'local-hunt',name:'Local Hunt'}];
 const sites=(stage,tier=0,fossils=['local-fossil'])=>expeditionLandmarks(expeditionMapRegions({...save,stage},tier)[0],hunts,fossils);
 assert.deepEqual(sites(10).map(site=>site.discovered),[false,false,false]);
 assert.deepEqual(sites(11).map(site=>site.discovered),[true,false,false]);
 assert.deepEqual(sites(26).map(site=>site.discovered),[true,true,false]);
 assert.deepEqual(sites(51,0,[]).map(site=>site.discovered),[true,false,true]);
 assert.deepEqual(sites(51).map(site=>site.target),[{operationType:'camp-expedition'},{speciesId:'local-fossil'},{huntId:'local-hunt'}]);
 assert.deepEqual(sites(51,1),[]);
 assert.deepEqual(sites(1001,1).map(site=>site.discovered),[false,false,false]);
});
