import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {STONE_WILD_PORTRAITS,applySpeciesPortraits} from '../src/speciesPortraits.js';
import {creatureArtworkSources} from '../src/creatureArtwork.js';
import {art,species} from '../src/game.js';

const approved={
 raptor:['raptor.webp','Velociraptor'],tri:['trike.webp','Triceratops'],anky:['anky.webp','Ankylosaurus'],
 'hybrid-apex-chimera':['veilstalker.webp','Rex–Raptor Chimera'],
 'hybrid-abyss-splicer':['tidefang.webp','Abyss Splicer'],
 'hybrid-ironjaw':['ironhide.webp','Ironjaw Abomination'],
 'hybrid-twin-rex':['bicephalon.webp','Two-Headed Tyrant']
};

test('the seven approved portraits match canonical species without replacing other artwork',()=>{
 const catalog={creature:{...art.creature}},before={...catalog.creature};
 applySpeciesPortraits(catalog);
 assert.deepEqual(Object.keys(STONE_WILD_PORTRAITS).sort(),Object.keys(approved).sort());
 for(const [id,[filename,speciesName]] of Object.entries(approved)){
  assert.equal(species.find(entry=>entry.id===id)?.species,speciesName);
  assert.equal(STONE_WILD_PORTRAITS[id],'./art/stone-wild/'+filename);
  assert.deepEqual(creatureArtworkSources(id,catalog),['./art/stone-wild/'+filename]);
 }
 for(const [id,url] of Object.entries(before))if(!approved[id])assert.equal(catalog.creature[id],url,id);
 for(const id of ['hybrid-void-stalker','hybrid-frosthowl']){
  assert.match(catalog.creature[id],new RegExp('^\\./art/stone-wild/roster/'+id+'\\.webp\\?v='));
  assert.deepEqual(creatureArtworkSources(id,catalog),[catalog.creature[id]]);
 }
 assert.equal(species.find(entry=>entry.id==='hybrid-twin-rex').role,'Apex');
});

test('approved WebP files are served locally with complete matching byte receipts',()=>{
 const directory=new URL('../public/art/stone-wild/',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',directory),'utf8'));
 assert.deepEqual(manifest.map(row=>row.name).sort(),Object.values(approved).map(([filename])=>filename).sort());
 let total=0;
 for(const row of manifest){
  const bytes=readFileSync(new URL(row.name,directory));
  assert.equal(bytes.length,row.bytes,row.name);
  assert.equal(createHash('sha256').update(bytes).digest('hex'),row.sha256,row.name);
  assert.equal(bytes.toString('ascii',0,4),'RIFF',row.name);
  assert.equal(bytes.toString('ascii',8,12),'WEBP',row.name);
  assert.equal(bytes.readUInt32LE(4)+8,bytes.length,row.name);
  assert.ok(bytes.length<70000,row.name+' must remain optimized');
  total+=bytes.length;
 }
 assert.equal(total,437246);
});
