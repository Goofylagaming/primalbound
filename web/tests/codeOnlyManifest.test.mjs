import test from 'node:test';
import assert from 'node:assert/strict';
import {codeOnlyManifest} from '../scripts/lib/code-only-manifest.mjs';

test('pictures are left out of the build list but stay listed on the code that uses them',()=>{
 const main={file:'assets/index-a.js',isEntry:true,css:['assets/index-b.css'],assets:['assets/hub-c.webp']};
 const result=codeOnlyManifest({'index.html':main,'src/assets/hub.webp':{file:'assets/hub-c.webp',src:'src/assets/hub.webp'},'src/x.css':{file:'assets/x-d.css'}});
 assert.deepEqual(result,{'index.html':main,'src/x.css':{file:'assets/x-d.css'}});
});
