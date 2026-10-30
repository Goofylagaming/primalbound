import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";import {spawnSync} from "node:child_process";import assert from "node:assert/strict";
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),".."),dir=path.join(base,"dist"),read=p=>fs.readFileSync(path.join(dir,p),"utf8");
const built=spawnSync(process.execPath,[path.join(base,"scripts","build-wikis.mjs"),"--check"],{encoding:"utf8"});assert.equal(built.status,0,built.stderr||built.stdout);
for(const pathName of ["index.html","web/index.html","world/index.html","web/wiki/index.html","world/wiki/index.html","assets/wiki.css","assets/wiki.js"]){assert.ok(fs.existsSync(path.join(dir,pathName)),pathName);}
const web=read("web/wiki/index.html"),world=read("world/wiki/index.html");
assert.ok((web.match(/class="wiki-topic"/g)||[]).length>=44);
assert.equal((world.match(/class="wiki-topic"/g)||[]).length,23);
for(const [html,version] of [[web,"W26.28"],[world,"M36.6"]]){assert.ok(html.includes(version));assert.ok(html.includes('id="wiki-search"'));assert.ok(html.includes('id="wiki-sidebar"'));assert.ok(!html.includes('href="javascript:'));const toc=[...html.matchAll(/data-wiki-nav href="#([^"]+)"/g)].map(m=>m[1]),sections=[...html.matchAll(/<section class="wiki-topic" id="([^"]+)"/g)].map(m=>m[1]);assert.deepEqual(toc,sections);}
assert.ok(web.includes("Save Conflict")&&web.includes("Hatchling Growth Attack bonus"));
assert.ok(web.includes("W42")&&web.includes("format 29")&&web.includes("Pack Bonds")&&web.includes("Prime Forge"));
assert.ok(world.includes("Prime Awakening")&&world.includes("Companion Armoury"));
assert.ok(world.includes("19 different species")&&world.includes("Pteranodon")&&world.includes("schema 330 unchanged"));
assert.ok(read("world/index.html").includes("m36-6-build-40615216698"));
assert.ok(read("assets/wiki.js").includes("renderResults"));
console.log("Both wikis: routes, chapter anchors, search, version labels, complete source and generated-file checks passed.");
