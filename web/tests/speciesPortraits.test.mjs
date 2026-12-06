import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SPECIES_PORTRAITS,PORTRAIT_BATCHES,STONE_WILD_PORTRAITS,applySpeciesPortraits} from '../src/speciesPortraits.js';
import {ROSTER_PORTRAITS,ROSTER_ART_REVISION} from '../src/rosterPortraits.generated.js';
import {species,art,newSave,restore} from '../src/game.js';
import {speciesIdOf} from '../src/breeding.js';
import {creatureArtworkSources} from '../src/creatureArtwork.js';
import {PORTRAIT_MANIFEST_URL,PORTRAIT_MODULE_URL,RETAINED_PORTRAITS,requireCompletePortraitAssets,renderPortraitModule} from '../scripts/lib/portrait-catalog.mjs';
import {inspectPortraitImage,sha256} from '../scripts/lib/portrait-image.mjs';

test('every canonical creature resolves one distinct local raster portrait',()=>{
 const catalog={creature:{...art.creature}},roster=new Set(species.map(row=>row.id));
 applySpeciesPortraits(catalog);
 assert.equal(roster.size,172);
 for(const id of Object.keys(SPECIES_PORTRAITS))assert.ok(roster.has(id),'Unknown portrait species: '+id);
 const urls=species.map(creature=>{
  const sources=creatureArtworkSources(creature.id,catalog);
  assert.deepEqual(sources,[catalog.creature[creature.id]],creature.id+' must have its own portrait');
  assert.match(sources[0],/^\.\/art\/[a-zA-Z0-9/_-]+\.(?:png|webp)(?:\?v=[a-f0-9]{64})?$/,creature.id);
  return sources[0];
 });
 assert.equal(new Set(urls).size,species.length,'A species cannot borrow another creature\'s portrait');
 for(const retained of RETAINED_PORTRAITS)assert.equal(catalog.creature[retained.id],retained.src,'Retained artwork changed: '+retained.id);
});

test('actual image bytes cover the whole roster and match the public receipts and startup revision',()=>{
 const manifest=requireCompletePortraitAssets();
 assert.equal(manifest.catalogSize,172);assert.equal(manifest.retainedCount,53);assert.equal(manifest.completedCount,119);
 assert.equal(readFileSync(PORTRAIT_MANIFEST_URL,'utf8'),JSON.stringify(manifest,null,2)+'\n','Regenerate the complete, reviewed portrait manifest');
 assert.equal(readFileSync(PORTRAIT_MODULE_URL,'utf8'),renderPortraitModule(manifest),'Startup mapping/revision must describe the exact image bytes');
 assert.equal(ROSTER_ART_REVISION,manifest.revision);
 const catalog={creature:{...art.creature}};applySpeciesPortraits(catalog);
 for(const row of manifest.portraits){
  assert.equal(catalog.creature[row.id],row.src+(row.batch==='roster-completion'?'?v='+manifest.revision:''),row.id);
 }
});

test('the active generation ledger has no duplicated or unknown species',()=>{
 const ledger=Object.values(PORTRAIT_BATCHES).flat();
 assert.equal(new Set(ledger).size,ledger.length);
 assert.deepEqual([...ledger].sort(),Object.keys(SPECIES_PORTRAITS).sort());
 assert.equal(PORTRAIT_BATCHES.rosterCompletion.length,119);
 assert.ok(!Object.values(SPECIES_PORTRAITS).some(url=>url.includes('.svg')),'Field-guide drawings must not remain on healthy portrait paths');
});

test('installation overrides retired drawings, is idempotent, and preserves approved art and saves',()=>{
 const catalog={creature:{...art.creature,bary:'already-approved-bary.png',comps:'./portraits/batch4/comps.svg'}},
  save=newSave(1000),before=JSON.stringify(save),oldCatalog={...catalog.creature};
 const authoritative={...STONE_WILD_PORTRAITS,...ROSTER_PORTRAITS};
 assert.ok(applySpeciesPortraits(catalog)>0);assert.equal(applySpeciesPortraits(catalog),0);
 assert.equal(catalog.creature.bary,'already-approved-bary.png');assert.equal(catalog.creature.rex,oldCatalog.rex);
 for(const [id,url] of Object.entries(authoritative))assert.equal(catalog.creature[id],url);
 assert.equal(JSON.stringify(save),before);assert.equal(restore(save).dinos.length,save.dinos.length);
 assert.throws(()=>applySpeciesPortraits(null),TypeError);
});

test('same-name offspring keep their individual IDs while sharing their canonical species portrait',()=>{
 const save=newSave(1000),parent=save.dinos.find(dino=>dino.id==='ark-direwolf');
 assert.ok(parent,'The fixture must be a real formerly missing creature');
 const twins=['bred-roster-one','bred-roster-two'].map((id,index)=>({...parent,id,speciesId:parent.id,name:'Moss Twin',owned:true,level:14+index}));
 const before=JSON.stringify(twins),catalog={creature:{...art.creature}};applySpeciesPortraits(catalog);
 assert.notEqual(twins[0].id,twins[1].id);assert.equal(twins[0].name,twins[1].name);
 for(const twin of twins)assert.deepEqual(creatureArtworkSources(speciesIdOf(twin),catalog),[catalog.creature[parent.id]]);
 const restored=restore({...save,dinos:[...save.dinos,...twins]}).dinos.filter(dino=>twins.some(twin=>twin.id===dino.id));
 assert.equal(restored.length,2);assert.deepEqual(restored.map(dino=>dino.id),twins.map(dino=>dino.id));
 for(const twin of restored)assert.deepEqual(creatureArtworkSources(speciesIdOf(twin),catalog),[catalog.creature[parent.id]]);
 assert.equal(JSON.stringify(twins),before,'Portrait lookup must not normalize or replace individual IDs');
});

test('image inspection rejects HTML/SVG impostors, truncation, and modified receipts',()=>{
 const file=new URL('../public/art/stone-wild/raptor.webp',import.meta.url),bytes=readFileSync(file);
 assert.throws(()=>inspectPortraitImage(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><path/></svg>'),'impostor'));
 assert.throws(()=>inspectPortraitImage(Buffer.from('<!doctype html><html>not an image</html>'),'fallback'));
 assert.throws(()=>inspectPortraitImage(bytes.subarray(0,bytes.length-2),'truncated'));
 const changed=Buffer.from(bytes);changed[changed.length-2]^=1;
 assert.notEqual(sha256(changed),sha256(bytes),'Receipt must detect a byte change even with a valid filename/header');
});
