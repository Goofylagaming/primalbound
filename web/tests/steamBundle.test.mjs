import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {browserEntryGraph} from '../scripts/browser-entry-graph.mjs';
import {findSteamMarkers,STEAM_BUNDLE_MARKERS} from '../scripts/assert-no-steam-bundle.mjs';

const webRoot=fileURLToPath(new URL('..',import.meta.url));

test('the browser entry graph never reaches the platform adapter',()=>{
 const files=browserEntryGraph(webRoot);
 assert.ok(files.includes('src/main.jsx'));
 assert.equal(files.some(file=>file.includes('platform/')),false);
 assert.equal(files.some(file=>file.toLowerCase().includes('steam')),false);
});

test('the browser build config does not select the desktop adapter',()=>{
 const vite=fs.readFileSync(path.join(webRoot,'vite.config.js'),'utf8');
 // Search data (JSON-LD) is never executed and legitimately names the gamePlatform field.
 const html=fs.readFileSync(path.join(webRoot,'index.html'),'utf8').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'');
 const pkg=JSON.parse(fs.readFileSync(path.join(webRoot,'package.json'),'utf8'));
 assert.equal(/steam|platform/i.test(vite),false);
 assert.equal(/steam|platform/i.test(html),false);
 const raw=fs.readFileSync(path.join(webRoot,'package.json'),'utf8');
 assert.equal(raw.match(/"build":/g).length,1);
 assert.match(pkg.scripts.build,/bundle-budget\.mjs && node scripts\/assert-no-steam-bundle\.mjs && node scripts\/release-info\.mjs && node scripts\/package-desktop-shell\.mjs/);
 const dependencies={...pkg.dependencies,...pkg.devDependencies};
 assert.equal(Object.keys(dependencies).some(name=>/steam|greenworks/i.test(name)),false);
});

test('the bundle scanner rejects store integration text and allows weather names',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'w89-bundle-'));
 fs.writeFileSync(path.join(root,'weather.js'),'export const labels=["Steam Drift","Steam Rain"];');
 fs.writeFileSync(path.join(root,'build-manifest.json'),JSON.stringify({'src/main.jsx':{file:'weather.js',isEntry:true}}));
 assert.deepEqual(findSteamMarkers(root),[]);
 fs.writeFileSync(path.join(root,'store.js'),'import {createSteamAdapter} from "./steamAdapter.js";');
 const hits=findSteamMarkers(root);
 assert.ok(hits.some(hit=>hit.marker==='steamadapter'));
 fs.writeFileSync(path.join(root,'build-manifest.json'),JSON.stringify({'src/platform/steamAdapter.js':{file:'store.js'}}));
 assert.ok(findSteamMarkers(root).some(hit=>hit.marker==='src/platform/'));
 assert.ok(STEAM_BUNDLE_MARKERS.includes('steamworks'));
 assert.equal(STEAM_BUNDLE_MARKERS.includes('steam'),false);
});
