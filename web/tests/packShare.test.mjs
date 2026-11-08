import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {packShareCode,packShareSnapshot,readPackShareCode,reviewSharedFormation,applySharedFormation} from '../src/packShare.js';

test('reviewed formation maps owned companions and leaves all gear and talents in place',()=>{
 const source=newSave(0),target=newSave(0);
 source.formation=['tri','raptor','rex'];
 const code=packShareCode(source),review=reviewSharedFormation(target,code);
 assert.ok(review.ok);
 assert.deepEqual(review.members,source.formation);
 const result=applySharedFormation(target,code,review.token);
 assert.deepEqual(result.save.formation,source.formation);
 assert.equal(result.save.inventory,target.inventory);
 assert.equal(result.save.dinos,target.dinos);
 assert.equal(applySharedFormation({...target,active:['rex']},code,review.token).ok,false);
 const unavailable={...target,dinos:target.dinos.map(dino=>dino.id==='tri'?{...dino,retired:true}:dino)};
 assert.equal(reviewSharedFormation(unavailable,code).ok,false);
});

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
