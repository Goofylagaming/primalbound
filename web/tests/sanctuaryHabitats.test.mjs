import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {assignHabitat,habitatReserves} from '../src/sanctuaryHabitats.js';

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
