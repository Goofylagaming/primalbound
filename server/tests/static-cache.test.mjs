import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {cacheControlFor,entityTag,isUnchanged} from '../static-cache.mjs';

test('only content-hashed build files are kept for a year',()=>{
 for(const file of ['assets/index-Bx3_9-aZ.js','assets/index-D4kQ2mNp.css'])assert.match(cacheControlFor(file),/max-age=31536000, immutable/,file);
 for(const file of ['index.html','about/index.html'])assert.equal(cacheControlFor(file),'no-cache');
 for(const file of ['assets/plain.js','release-info.json','build-manifest.json','migration-export.js','art/floot/manifest.json'])assert.equal(cacheControlFor(file),'public, max-age=3600',file);
 for(const file of ['art/floot/a.webp','art/stone-wild/roster/ark-dodo.webp','portraits/batch4/a.svg']){
  assert.match(cacheControlFor(file),/max-age=604800/,file);
  assert.doesNotMatch(cacheControlFor(file),/immutable/,file);
 }
});

test('a tag follows the file contents and matches weak or listed forms',async t=>{
 const root=await mkdtemp(path.join(tmpdir(),'pb-static-cache-'));
 t.after(()=>rm(root,{recursive:true,force:true}));
 const one=path.join(root,'one.webp'),two=path.join(root,'two.webp');
 await writeFile(one,'same');await writeFile(two,'same');
 const tag=entityTag(one);
 assert.equal(entityTag(two),tag);
 await writeFile(one,'changed contents');
 assert.notEqual(entityTag(one),tag);
 assert.ok(isUnchanged(tag,tag));assert.ok(isUnchanged('W/'+tag,tag));assert.ok(isUnchanged('"other", '+tag,tag));
 assert.equal(isUnchanged('"other"',tag),false);assert.equal(isUnchanged(undefined,tag),false);
});
