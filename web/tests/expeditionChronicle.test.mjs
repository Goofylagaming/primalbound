import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import {expeditionChronicle,expeditionCard} from '../src/expeditionChronicle.js';

test('Chronicle reflects earned records and shares only chosen achievements',()=>{
 const save=newSave(0);
 save.stage=11;
 save.ancientRift={bestDepth:15};
 save.dinos.find(dino=>dino.id==='rex').name='Private Nickname';
 save.companionChronicle={records:{rex:{guardians:4}},recent:[]};
 const records=expeditionChronicle(save);
 assert.match(records.find(record=>record.id==='landmarks').text,/1 discovered.*Survey Camp/);
 assert.match(records.find(record=>record.id==='guardians').text,/1 cleared/);
 assert.match(records.find(record=>record.id==='companion').text,/Private Nickname.*4 Guardian battles/);
 assert.equal(expeditionCard(records,[]),'');
 const card=expeditionCard(records,['rift','unknown']);
 assert.match(card,/Best settled depth 15/);
 assert.doesNotMatch(card,/Private Nickname|rex|Survey Camp|unknown/);
});
