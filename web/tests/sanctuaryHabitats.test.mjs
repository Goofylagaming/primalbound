import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {assignHabitat,habitatReserves} from '../src/sanctuaryHabitats.js';
import {habitatFamilies} from '../src/habitatFamilies.js';

test('resident parents and siblings share a family even when a shared parent is absent',()=>{
 const residents=[{id:'young',parents:['parent','away']},{id:'unrelated'},{id:'parent'},{id:'sibling',parents:['away']}];
 assert.deepEqual(habitatFamilies(residents).map(group=>group.map(dino=>dino.id)),[['young','parent','sibling'],['unrelated']]);
});

test('three available residents permanently unlock a habitat decoration',()=>{
 let save=newSave(0);
 save.active=['raptor'];
 save.dinos.find(dino=>dino.id==='dilo').owned=true;
 for(const id of ['rex','tri','dilo'])save=assignHabitat(save,id,'Wetlands').save;
 assert.deepEqual(save.habitatDecorations,['Wetlands']);
 save=assignHabitat(save,'rex','').save;
 const loaded=restore(JSON.parse(JSON.stringify(save)),0);
 assert.deepEqual(loaded.habitatDecorations,['Wetlands']);
 assert.equal(loaded.sanctuaryHabitats.rex,undefined);
});

test('habitats keep reserve assignments on reload and hide deployed or retired residents',()=>{
 const save=newSave(0);
 save.active=['tri'];
 const assigned=assignHabitat(save,'rex','Forest');
 assert.ok(assigned.ok);
 assert.equal(assignHabitat(save,'tri','Forest').ok,false);
 assert.equal(assignHabitat(save,'rex','Unknown').ok,false);
 const loaded=restore(JSON.parse(JSON.stringify(assigned.save)),0);
 assert.equal(loaded.sanctuaryHabitats.rex,'Forest');
 assert.ok(habitatReserves(loaded).some(dino=>dino.id==='rex'));
 const deployed={...loaded,active:['rex']};
 assert.equal(habitatReserves(deployed).some(dino=>dino.id==='rex'),false);
 assert.equal(deployed.sanctuaryHabitats.rex,'Forest');
 const retired={...loaded,dinos:loaded.dinos.map(dino=>dino.id==='rex'?{...dino,retired:true}:dino)};
 assert.equal(assignHabitat(retired,'rex','Wetlands').ok,false);
 const cleared=assignHabitat(loaded,'rex','');
 assert.ok(cleared.ok);
 assert.equal(cleared.save.sanctuaryHabitats,undefined);
});
