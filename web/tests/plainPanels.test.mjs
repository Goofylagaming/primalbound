import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {plainMechanic,bossTacticsView} from '../src/bossTactics.js';
import {encounters} from '../src/game.js';
import {PRIME_FRONTIER_HUNTS} from '../src/primeFrontier.js';
import {ASCENT_RANKS} from '../src/primeAscentRecords.js';
import {primeAscentEncounter} from '../src/primeAscentCatalog.js';

const hard=/server-resolved|unresolved round|elapsed rounds|frozen|atomically|provenance|mitigation|telegraph|affinit|recovery point|serialized|not confirmed|reviewed|request ID|dissol|audit log|committed (?:companion|run)/i;
// Text a player can read: words between tags, and quoted sentences. Code between them is skipped.
const words=source=>[...source.matchAll(/>([^<>{}]*[a-z] [^<>{}]*)<|'([A-Z][^'\n]* [^'\n]*)'|"([A-Z][^"\n]* [^"\n]*)"/g)].map(m=>m[1]||m[2]||m[3]);
for(const file of ['BossTacticsPanel','PrimeAscentBoard','PackBondsPanel','SharedDungeonPage','AccountPanel','SaveConflictChooser','DeviceSaveOptions','DeviceRecoveryCopies'])test(file+' keeps to plain words',()=>{
 const found=words(readFileSync(new URL('../src/'+file+'.jsx',import.meta.url),'utf8'));
 assert.ok(found.length>3,file);
 assert.deepEqual(found.filter(text=>hard.test(text)),[]);
});
test('every boss move has a plain description',()=>{
 for(const stage of [10,50,100,500,1000]){const view=bossTacticsView(encounters[stage-1]);assert.ok(view.description.length<90);assert.doesNotMatch(view.description,hard);}
 assert.equal(plainMechanic({pattern:'unknown',description:'As written'}),'As written');
});
test('plain wording leaves the stored Prime Ascent mechanic untouched, so fights in progress still load',()=>{
 for(const hunt of PRIME_FRONTIER_HUNTS)for(const rank of ASCENT_RANKS){
  const mechanic=primeAscentEncounter(hunt.id,rank,encounters).primeAscent.mechanic;
  assert.equal(mechanic.description,hunt.mechanic.description);
  assert.notEqual(plainMechanic(mechanic),mechanic.description);
 }
});
