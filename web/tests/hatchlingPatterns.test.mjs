import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,species} from '../src/game.js';
import {hatchEgg} from '../src/breeding.js';
import {hatchlingPattern,inheritedPattern} from '../src/hatchlingPatterns.js';

test('cosmetic patterns are fixed by the egg and survive reload without changing stats',()=>{
 const ids=Array.from({length:500},(_,i)=>'egg-c1-fixture-'+i);
 const id=ids.find(id=>hatchlingPattern({id}));
 assert.ok(id);
 assert.equal(hatchlingPattern({id:'egg-legacy'}),null);
 const inherited=ids.find(id=>inheritedPattern(id,[{pattern:'frost'}]));
 assert.ok(inherited);
 assert.equal(hatchlingPattern({id:inherited,pattern:'frost'}),'frost');
 const save=newSave(0);
 save.hatchery.eggs=[{id,parentA:'rex',parentB:'raptor',speciesId:'rex',startedAt:0,readyAt:1,genes:['apex','apex'],generation:1}];
 const loaded=restore(JSON.parse(JSON.stringify(save)),1);
 const result=hatchEgg(loaded,id,species,1,'bred-fixture');
 assert.ok(result.ok);
 assert.equal(result.child.pattern,hatchlingPattern({id}));
 const reloaded=restore(JSON.parse(JSON.stringify(result.save)),1).dinos.find(dino=>dino.id==='bred-fixture');
 assert.equal(reloaded.pattern,result.child.pattern);
 assert.equal(reloaded.atk,species.find(dino=>dino.id==='rex').atk);
 assert.deepEqual(reloaded.genes,['apex','apex']);
});
