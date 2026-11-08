import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {packShareCode,packShareSnapshot,readPackShareCode} from '../src/packShare.js';

test('share cards retain formation and portable configuration without save identities',()=>{
 const save=newSave(0);
 save.formation=['raptor','rex','tri'];
 save.dinos.find(dino=>dino.id==='rex').name='Private name';
 const code=packShareCode(save),decoded=atob(code.slice(5));
 assert.deepEqual(readPackShareCode(code),packShareSnapshot(save));
 assert.deepEqual(readPackShareCode(code).members.map(member=>member.species),save.formation);
 assert.ok(!decoded.includes('Private name'));
 assert.ok(!decoded.includes('obtainedAt'));
 const malformed=JSON.parse(decoded);
 malformed.members[0].talents=[5,5,5];
 assert.equal(readPackShareCode('PB49.'+btoa(JSON.stringify(malformed))),null);
 assert.equal(readPackShareCode('PB49.'+'A'.repeat(2501)),null);
});
