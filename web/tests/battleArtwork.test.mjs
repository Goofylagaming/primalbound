import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hasPaintedBackground,groundOffset,facesLeft} from '../src/battleArtwork.js';

const {portraits}=JSON.parse(readFileSync(new URL('../public/art/stone-wild/roster-manifest.json',import.meta.url),'utf8'));

test('painted scenes and cut-outs are told apart for the whole roster',()=>{
 for(const row of portraits)assert.equal(hasPaintedBackground(row.src),!row.alpha,row.id);
 assert.equal(hasPaintedBackground('./art/floot/a.webp?v=123'),true);
});

test('every cut-out has a measured ground line',()=>{
 for(const row of portraits.filter(entry=>entry.alpha)){
  const offset=groundOffset(row.src);
  assert.ok(offset>0&&offset<40,row.id+' needs a ground offset in battleArtwork.js');
 }
 assert.equal(groundOffset('./art/stone-wild/unknown.webp'),0);
 assert.equal(groundOffset(undefined),0);
});

test('left-facing pictures are turned towards the other side in battle',()=>{
 const left=portraits.filter(row=>facesLeft(row.id)).map(row=>row.id);
 // Every listed id is a real creature with one picture of its own.
 assert.equal(left.length,95);
 for(const id of ['styraco','alberto','carno','giga','ark-dodo','ark-megalodon'])assert.ok(facesLeft(id),id);
 for(const id of ['rex','tri','raptor','anky','spino','ark-direwolf','ark-dreadnoughtus','ark-rhamphorhynchus','hybrid-twin-rex'])assert.ok(!facesLeft(id),id);
 const view=readFileSync(new URL('../src/BattlePresentation.jsx',import.meta.url),'utf8'),css=readFileSync(new URL('../src/battlePresentation.css',import.meta.url),'utf8');
 assert.match(view,/picture\|\|single&&facesLeft\(id\)\?"faces-left"/);
 assert.match(css,/\.pb-actor\.faces-left \.pb-actor-model>img\{transform:scaleX\(-1\)\}/);
});
