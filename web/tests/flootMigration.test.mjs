import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore} from '../src/game.js';
import {inspectSaveImport,commitGuestImport,createDeviceBackup} from '../src/saveTransfer.js';
import {importSaveFile} from '../src/importSaveFile.js';
import {listImportRecoveryCopies,removeDeviceSaveRecoveryCopy} from '../src/deviceSaveArchives.js';
class Storage {data=new Map();getItem(k){return this.data.get(k)??null;}setItem(k,v){this.data.set(k,String(v));}removeItem(k){this.data.delete(k);}}
const key='test-migration';
const fixture=()=>({...newSave(1700000000000),sound:false,stage:7,bones:12345});

test('sound and explicit level-cap warning survive import and reload',()=>{
 const raw=fixture();raw.dinos[0].level=150;
 const result=inspectSaveImport(raw);
 assert.match(result.warning,/capped at 100/);
 assert.equal(result.restored.dinos[0].level,100);
 assert.equal(restore(JSON.parse(JSON.stringify(result.restored))).sound,false);
 assert.equal(raw.dinos[0].level,150);
});
test('unknown versions, missing creature mappings, duplicate IDs and unsafe numeric values fail closed',()=>{
 for(const version of [0,8,99999,'7',null])assert.throws(()=>inspectSaveImport({...fixture(),version}),/version/i);
 const unknown=fixture();unknown.dinos.push({...unknown.dinos[0],id:'future-creature'});
 assert.throws(()=>inspectSaveImport(unknown),/unsupported dinosaur/i);
 const duplicate=fixture();duplicate.dinos.push(duplicate.dinos[0]);assert.throws(()=>inspectSaveImport(duplicate),/duplicate/);
 for(const value of [Infinity,NaN,-1,'Infinity','42',Number.MAX_SAFE_INTEGER+1])assert.throws(()=>inspectSaveImport({...fixture(),bones:value}));
 const nested=fixture();nested.dinos[0].atk=Infinity;assert.throws(()=>inspectSaveImport(nested),/number/);
 assert.throws(()=>createDeviceBackup({...fixture(),bones:Infinity}),/number/);
});
test('byte-exact imported file, original target and older backup are archived before replacement',async()=>{
 const s=new Storage(),before='  '+JSON.stringify(newSave(1)),older='older recovery bytes';s.setItem(key,before);s.setItem(key+'-backup-before-import',older);
 const source=fixture(),raw='\n'+JSON.stringify(source,null,2)+'\n';
 const {restored}=inspectSaveImport(source,raw);await commitGuestImport(s,key,restored);
 const archives=[...s.data].filter(([k])=>k.startsWith(key+'-import-archive-')).map(([,v])=>v);
 for(const bytes of [raw,before,older])assert.ok(archives.includes(bytes));
 assert.throws(()=>inspectSaveImport(source,'{}'),/does not match/);
});
test('repeat import after gameplay advances is rejected without rewinding progress or recovery copies',async()=>{
 const s=new Storage();s.setItem(key,JSON.stringify(newSave(1)));
 await commitGuestImport(s,key,inspectSaveImport(fixture()).restored);
 const progressed=JSON.stringify({...JSON.parse(s.getItem(key)),bones:90000});s.setItem(key,progressed);
 const before=new Map(s.data);
 await assert.rejects(()=>commitGuestImport(s,key,inspectSaveImport(fixture()).restored),/already imported/);
 assert.deepEqual(s.data,before);
});
test('lost archive or receipt writes prevent any target replacement',async()=>{
 for(const blocked of ['-import-archive-','-import-receipt-']){
  const s=new Storage(),before=JSON.stringify(newSave(1));s.setItem(key,before);
  const set=s.setItem.bind(s);s.setItem=(k,v)=>{if(!k.includes(blocked))set(k,v);};
  await assert.rejects(()=>commitGuestImport(s,key,inspectSaveImport(fixture()).restored),/confirm/);
  assert.equal(s.getItem(key),before);assert.equal(s.getItem(key+'-backup-before-import'),null);
 }
});
test('an interrupted target write preserves archives and permits a verified retry',async()=>{
 const s=new Storage(),before=JSON.stringify(newSave(1));s.setItem(key,before);
 const set=s.setItem.bind(s);let fail=true;
 s.setItem=(k,v)=>{if(k===key&&fail){fail=false;throw Error('quota');}set(k,v);};
 await assert.rejects(()=>commitGuestImport(s,key,inspectSaveImport(fixture()).restored));
 assert.equal(s.getItem(key),before);
 await commitGuestImport(s,key,inspectSaveImport(fixture()).restored);
 assert.equal(JSON.parse(s.getItem(key)).bones,12345);
 assert.ok([...s.data].some(([k,v])=>k.includes('-import-archive-')&&v===before));
});
test('a target changed while hashing is never overwritten',async()=>{
 const s=new Storage();s.setItem(key,JSON.stringify(newSave(1)));
 const get=s.getItem.bind(s);let reads=0;
 s.getItem=k=>{if(k===key&&++reads===2)s.setItem(key,'latest campaign bytes');return get(k);};
 await assert.rejects(()=>commitGuestImport(s,key,inspectSaveImport(fixture()).restored),/changed/);
 assert.equal(s.getItem(key),'latest campaign bytes');
});
test('the file workflow shows cap warnings before writes, and cancellation keeps every byte',async()=>{
 const s=new Storage();s.setItem(key,'original campaign');const before=new Map(s.data),source=fixture();source.dinos[0].level=150;
 const raw=JSON.stringify(source),file={name:'synthetic.json',size:raw.length,text:async()=>raw};
 const prior=globalThis.window;let message='';globalThis.window={confirm:text=>{message=text;assert.deepEqual(s.data,before);return false;}};
 try{assert.equal(await importSaveFile(file,{connected:false,currentStage:1,storage:s,saveKey:key}),null);}finally{globalThis.window=prior;}
 assert.match(message,/capped at 100/);assert.deepEqual(s.data,before);
});
test('archive downloads include only this campaign originals, and removal cannot delete them',async()=>{
 const s=new Storage();s.setItem(key,'previous raw');await commitGuestImport(s,key,inspectSaveImport(fixture()).restored);
 Object.defineProperty(s,'length',{get:()=>s.data.size});s.key=i=>[...s.data.keys()][i];
 s.setItem('other-import-archive-'+'a'.repeat(64),'other user');
 const copies=listImportRecoveryCopies(s,key);assert.equal(copies.length,2);assert.ok(copies.some(c=>c.raw==='previous raw'));
 for(const copy of copies){assert.equal(removeDeviceSaveRecoveryCopy(s,key,copy).ok,false);assert.equal(s.getItem(copy.key),copy.raw);}
});
