import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {hasPaintedBackground,groundOffset} from '../src/battleArtwork.js';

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
