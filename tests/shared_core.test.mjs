import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildCatalog, validateCatalog, extractBaseRows, payloadText, catalogText, writeCatalog, ROOT, CATALOG, PAYLOAD} from '../tools/shared_core.mjs';
const live = JSON.parse(readFileSync(join(ROOT,CATALOG),'utf8'));
const clone = () => structuredClone(live);
const sourceRow = ['rex','Tyrannosaurus','Ragnar','Carnivore','Apex','burst','Primal Roar',160,23,1,'Legendary'];
const snippet = rows => `export const species=${JSON.stringify(rows)}.map(convert).concat(EXPANDED_SPECIES,HYBRID_SPECIES);`;

test('49 pinned base creatures validate with their original IDs', () => {
  assert.equal(validateCatalog(live),live);
  assert.equal(live.creatures.length,49);
  assert.equal(live.creatures.find(r=>r[0]==='kentro')[1],'Kentrosaurus');
  assert.equal(live.creatures.find(r=>r[0]==='deino')[6],'Death Roll');
});
test('canonical JSON and bundled Godot payload have no drift', () => {
  assert.equal(readFileSync(join(ROOT,CATALOG),'utf8'),catalogText(live));
  const payload=readFileSync(join(ROOT,PAYLOAD),'utf8');
  assert.equal(payload,payloadText(live));
  assert.deepEqual(JSON.parse(JSON.parse(payload.split('const TEXT: String = ')[1].trim())),live);
});
test('extractor never evaluates module imports or trailing JavaScript', () => {
  const text = `throw new Error('must not run');\n${snippet([sourceRow])}\nthrow new Error('must not run');`;
  assert.deepEqual(extractBaseRows(text),[sourceRow]);
});
test('projection excludes HP, attack, unlock thresholds and player state', () => {
  const result=buildCatalog(snippet([sourceRow]),live.source.commit);
  assert.deepEqual(result.creatures[0],sourceRow.filter((_,i)=>![7,8,9].includes(i)));
  assert.equal(result.creatures[0].length,8);
});
test('generation is deterministic and sorts stable IDs', () => {
  const row=[...sourceRow];row[0]='aaa';
  const one=buildCatalog(snippet([sourceRow,row]),live.source.commit);
  assert.equal(one.creatures[0][0],'aaa');
  assert.equal(payloadText(one),payloadText(buildCatalog(snippet([sourceRow,row]),live.source.commit)));
});
test('brackets and escaped quotes in strings do not confuse extraction', () => {
  const row=[...sourceRow];row[6]='A [guard] "quoted" \\ strike';
  assert.deepEqual(extractBaseRows(snippet([row])),[row]);
});
test('generated literals cannot inject GDScript', () => {
  const value=clone();value.creatures[0][6]='"; quit(); #';
  const serialized=payloadText(value).split('const TEXT: String = ')[1].trim();
  assert.deepEqual(JSON.parse(JSON.parse(serialized)),value);
});
for (const [name, change] of [
  ['unknown schema',v=>v.schema_version=2],
  ['boolean schema',v=>v.schema_version=true],
  ['player save field',v=>v.save={}],
  ['currency field',v=>v.currency=500],
  ['unapproved column',v=>v.columns[7]='level'],
  ['extra row field',v=>v.creatures[0].push(999)],
  ['duplicate ID',v=>v.creatures.push([...v.creatures[0]])],
  ['path-like ID',v=>v.creatures[0][0]='../save'],
  ['missing cell',v=>v.creatures[0].pop()],
  ['numeric metadata',v=>v.creatures[0][1]=999],
  ['control characters',v=>v.creatures[0][1]='bad\nname'],
  ['blank metadata',v=>v.creatures[0][1]=' '],
  ['oversized metadata',v=>v.creatures[0][1]='x'.repeat(121)],
  ['empty catalogue',v=>v.creatures=[]],
  ['wrong scope',v=>v.scope='full-save'],
  ['unpinned source',v=>v.source.commit='main'],
  ['wrong source repository',v=>v.source.repository='someone/else'],
  ['wrong source path',v=>v.source.path='user://save'],
  ['invalid digest',v=>v.source.base_rows_sha256='wrong'],
  ['unknown provenance field',v=>v.source.auth_token='forbidden'],
  ['invalid content version',v=>v.content_version='latest'],
]) test(`rejects ${name}`,()=>{const v=clone();change(v);assert.throws(()=>validateCatalog(v));});
for (const [name,text] of [
  ['missing declaration','const species=[]'],
  ['empty source rows',snippet([])],
  ['changed map contract','export const species=[];'],
  ['executable array','export const species=[stealSave()].map(x=>x)'],
  ['unclosed array','export const species=['],
  ['changed tuple layout',snippet([sourceRow.slice(0,10)])],
  ['invalid stat positions',snippet([[...sourceRow.slice(0,7),'bad',23,1,'Legendary']])],
]) test(`extractor rejects ${name}`,()=>assert.throws(()=>extractBaseRows(text)));
test('writing twice is byte-identical',()=>{
  const root=mkdtempSync(join(tmpdir(),'sc01-'));
  try {
    writeCatalog(root,live);
    const first=readFileSync(join(root,PAYLOAD),'utf8');
    writeCatalog(root,live);
    assert.equal(first,readFileSync(join(root,PAYLOAD),'utf8'));
  } finally {rmSync(root,{recursive:true,force:true});}
});
test('launcher is connected, but runtime adapters have no save/network/process APIs',()=>{
  assert.match(readFileSync(join(ROOT,'scenes/launcher.tscn'),'utf8'),/shared_core\/launcher_entry.gd/);
  for(const file of ['catalog.gd','launcher_entry.gd']) {
    const source=readFileSync(join(ROOT,'scripts/shared_core',file),'utf8');
    assert.doesNotMatch(source,/FileAccess|DirAccess|HTTPRequest|HTTPClient|user:\/\/|OS\.(execute|create_process|shell_open)|M36Profiles|M36CloudClient/);
  }
});
