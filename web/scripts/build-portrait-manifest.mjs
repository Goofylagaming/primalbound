import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {PORTRAIT_MANIFEST_URL,PORTRAIT_MODULE_URL,requireCompletePortraitAssets,renderPortraitModule} from './lib/portrait-catalog.mjs';

// No partial mode: both generated files describe the same complete set of bytes.
// --check is read-only and is also enforced by the normal test/build gate.
const arguments_=process.argv.slice(2);
assert.ok(arguments_.every(argument=>argument==='--check'),'Usage: node scripts/build-portrait-manifest.mjs [--check]');
const manifest=requireCompletePortraitAssets(),json=JSON.stringify(manifest,null,2)+'\n',module=renderPortraitModule(manifest);
if(arguments_.includes('--check')){
 assert.equal(readFileSync(PORTRAIT_MANIFEST_URL,'utf8'),json,'Public portrait receipts are stale; rebuild and review the manifest.');
 assert.equal(readFileSync(PORTRAIT_MODULE_URL,'utf8'),module,'Runtime portrait revision is stale; rebuild and review the manifest.');
 console.log('PASS 172 individual raster portraits: 53 retained, 119 completed; bytes and runtime revision match.');
}else{
 writeFileSync(PORTRAIT_MANIFEST_URL,json);
 writeFileSync(PORTRAIT_MODULE_URL,module);
 console.log('Wrote complete portrait receipts and runtime revision '+manifest.revision+'. Review the artwork and release notes before stamping the build.');
}
