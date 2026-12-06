import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore} from "../src/game.js";
import {createDeviceBackup,inspectSaveImport,commitGuestImport} from "../src/saveTransfer.js";
import {inspectGuestImportBackup,restoreGuestImportBackup} from "../src/guestImportRecovery.js";
import {SAVE_FORMAT_VERSION} from "../src/saveVersion.js";

class MemoryStorage {
 constructor(){this.data=new Map();}
 getItem(key){return this.data.has(key)?this.data.get(key):null;}
 setItem(key,val){this.data.set(key,String(val));}
}
test("old independent web save restores campaign, bones and growth correctly",()=>{
 const old=newSave(1_700_000_000_000);
 old.version=5;
 old.stage=125;old.bones=92755;old.essence=118;old.wins=283;
 old.dinos=old.dinos.map(x=>x.id==="rex"?{...x,owned:true,level:75,prime:true}:x);
 const {restored,summary}=inspectSaveImport(old);
 assert.equal(summary.stage,125);
 assert.equal(summary.cleared,124);
 assert.equal(summary.bones,92755);
 assert.equal(restored.essence,118);
 assert.equal(restored.wins,283);
 assert.equal(restored.dinos.find(x=>x.id==="rex").level,75);
 assert.equal(restored.dinos.find(x=>x.id==="rex").prime,true);
});
test("a save from a newer game is rejected before restore or clamping",()=>{
 const future={...newSave(),version:SAVE_FORMAT_VERSION+1,stage:10001,bones:987654};
 assert.throws(()=>inspectSaveImport(future),error=>error.code==="UNSUPPORTED_SAVE_VERSION"&&/newer save/.test(error.message));
});
test("malformed save format versions are rejected while versionless legacy saves remain readable",()=>{
 for(const version of [null,"7",-1,1.5])assert.throws(()=>inspectSaveImport({...newSave(),version}),error=>error.code==="INVALID_SAVE_VERSION");
 const legacy=newSave();delete legacy.version;
 assert.equal(inspectSaveImport(legacy).restored.version,SAVE_FORMAT_VERSION);
});
test("import backs up previous device save and persists restored data across reload",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 const current=newSave(1_700_000_000_000);
 const old={...current,stage:181,bones:88321,essence:52};
 storage.setItem(key,JSON.stringify(current));
 const {restored}=inspectSaveImport(old);
 const backup=await commitGuestImport(storage,key,restored);
 assert.equal(storage.getItem(backup),JSON.stringify(current));
 assert.equal(restore(JSON.parse(storage.getItem(key))).stage,181);
 assert.equal(restore(JSON.parse(storage.getItem(key))).bones,88321);
});

test("import refuses to overwrite a newer save from another tab",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 const expected={...newSave(),stage:21,bones:300},newer={...newSave(),stage:22,bones:350};
 const expectedRaw=JSON.stringify(expected),newerRaw=JSON.stringify(newer);
 storage.setItem(key,newerRaw);
 await assert.rejects(()=>commitGuestImport(storage,key,{...newSave(),stage:90},{expectedCurrentRaw:expectedRaw}),/newer device save/i);
 assert.equal(storage.getItem(key),newerRaw);
 assert.equal(storage.getItem(key+"-backup-before-import"),null);
});

test("import stops before replacing progress when the previous-save backup is not confirmed",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 const original=JSON.stringify(newSave()),beforeKey=key+"-backup-before-import";
 storage.setItem(key,original);
 const restored=inspectSaveImport({...newSave(),stage:21}).restored;
 const setItem=storage.setItem.bind(storage);
 storage.setItem=(target,value)=>{if(target!==beforeKey)setItem(target,value);};
 await assert.rejects(()=>commitGuestImport(storage,key,restored),/did not confirm a backup/i);
 assert.equal(storage.getItem(key),original);
});

test("empty stored saves are backed up before import replaces them",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 storage.setItem(key,"");
 const restored=inspectSaveImport({...newSave(),stage:21}).restored;
 const beforeKey=await commitGuestImport(storage,key,restored);
 assert.equal(storage.getItem(beforeKey),"");
 assert.equal(restore(JSON.parse(storage.getItem(key))).stage,21);
});

test("Legacy can restore the save from before the last replacement and retain the newer campaign",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 const previous={...newSave(1_700_000_000_000),stage:18,bones:340};
 const imported={...newSave(1_700_000_000_000),stage:741,bones:98231,essence:77};
 storage.setItem(key,JSON.stringify(previous));
 await commitGuestImport(storage,key,inspectSaveImport(imported).restored);
 const beforeKey=key+"-backup-before-import",shown=inspectGuestImportBackup(storage,key);
 assert.equal(shown.valid,true);
 assert.equal(shown.summary.stage,18);
 const restored=await restoreGuestImportBackup(storage,key,shown.raw);
 assert.equal(restored.summary.stage,18);
 assert.equal(restore(JSON.parse(storage.getItem(key))).stage,18);
 assert.equal(restore(JSON.parse(storage.getItem(key))).bones,340);
 assert.equal(restore(JSON.parse(storage.getItem(beforeKey))).stage,741);
 assert.equal(restore(JSON.parse(storage.getItem(beforeKey))).bones,98231);
});

test("restoring the previous device save uses the exclusive save lock",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2",backupKey=key+"-backup-before-import",seen=[];
 const current=JSON.stringify({...newSave(),stage:741,bones:90});
 const previous=JSON.stringify({...newSave(),stage:18,bones:340});
 storage.setItem(key,current);storage.setItem(backupKey,previous);
 const locks={request(name,options,operation){seen.push([name,options.mode]);return operation();}};
 await restoreGuestImportBackup(storage,key,previous,{expectedCurrentRaw:current,locks});
 assert.equal(seen.length,1);
 assert.deepEqual(seen[0],["primalbound-device-save:"+key,"exclusive"]);
 assert.equal(storage.getItem(key),previous);
 assert.equal(storage.getItem(backupKey),current);
});

test("previous-save restore rejects invalid or stale backups without changing the campaign",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2",backupKey=key+"-backup-before-import";
 const current=JSON.stringify({...newSave(),stage:741,bones:90});
 storage.setItem(key,current);
 storage.setItem(backupKey,"not-json");
 const invalid=inspectGuestImportBackup(storage,key);
 assert.equal(invalid.valid,false);
 await assert.rejects(()=>restoreGuestImportBackup(storage,key,invalid.raw),/valid JSON/i);
 assert.equal(storage.getItem(key),current);
 storage.setItem(backupKey,JSON.stringify({...newSave(),stage:18}));
 await assert.rejects(()=>restoreGuestImportBackup(storage,key,invalid.raw),/changed/i);
 assert.equal(storage.getItem(key),current);
});

test("previous-save restore stops when another tab changes the active save during review",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2",backupKey=key+"-backup-before-import";
 const reviewed=JSON.stringify({...newSave(),stage:741,bones:90});
 const newer=JSON.stringify({...newSave(),stage:812,bones:140});
 const previous=JSON.stringify({...newSave(),stage:18,bones:340});
 storage.setItem(key,newer);storage.setItem(backupKey,previous);
 await assert.rejects(()=>restoreGuestImportBackup(storage,key,previous,{expectedCurrentRaw:reviewed}),/device save changed/i);
 assert.equal(storage.getItem(key),newer);
 assert.equal(storage.getItem(backupKey),previous);
});

test("previous-save restore leaves both saves intact when storage refuses to stage the current campaign",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2",backupKey=key+"-backup-before-import";
 const current=JSON.stringify({...newSave(),stage:741,bones:90});
 const previous=JSON.stringify({...newSave(),stage:18,bones:340});
 storage.setItem(key,current);storage.setItem(backupKey,previous);
 const setItem=storage.setItem.bind(storage);
 storage.setItem=(target,value)=>{if(target===backupKey&&value===current)return;setItem(target,value);};
 await assert.rejects(()=>restoreGuestImportBackup(storage,key,previous),/could not confirm a backup/i);
 assert.equal(storage.getItem(key),current);
 assert.equal(storage.getItem(backupKey),previous);
});

test("previous-save restore rolls back if the browser refuses the save write",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2",backupKey=key+"-backup-before-import";
 const current=JSON.stringify({...newSave(),stage:741,bones:90});
 const previous=JSON.stringify({...newSave(),stage:18,bones:340});
 storage.setItem(key,current);storage.setItem(backupKey,previous);
 const setItem=storage.setItem.bind(storage);let refused=false;
 storage.setItem=(target,value)=>{if(target===key&&value===previous&&!refused){refused=true;return;}setItem(target,value);};
 await assert.rejects(()=>restoreGuestImportBackup(storage,key,previous),/could not be confirmed as restored/i);
 assert.equal(storage.getItem(key),current);
 assert.equal(storage.getItem(backupKey),previous);
});

test("replacement rolls back the active campaign when storage refuses the new save",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2",beforeKey=key+"-backup-before-import";
 const current=JSON.stringify({...newSave(),stage:24,bones:250}),olderBackup=JSON.stringify({...newSave(),stage:18,bones:90});
 storage.setItem(key,current);storage.setItem(beforeKey,olderBackup);
 const setItem=storage.setItem.bind(storage);let refused=false;
 storage.setItem=(target,value)=>{if(target===key&&JSON.parse(value).stage===90&&!refused){refused=true;return;}setItem(target,value);};
 await assert.rejects(()=>commitGuestImport(storage,key,{...newSave(),stage:90,bones:2400}),/could not confirm the replacement save/i);
 assert.equal(storage.getItem(key),current);
 assert.equal(storage.getItem(beforeKey),olderBackup);
});
test("missing or unrelated JSON is rejected without overwriting stored progress",()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 const original=JSON.stringify(newSave());
 storage.setItem(key,original);
 for(const invalid of [{},[],{stage:45,dinos:[]},{stage:0,dinos:[{id:"rex"}]},{stage:10,dinos:[{id:"non-existent"}]}]){
  assert.throws(()=>inspectSaveImport(invalid));
 }
 assert.equal(storage.getItem(key),original);
});
test("import of newer stage beyond campaign cap discloses clamping",()=>{
 const save={...newSave(),stage:100000};
 const {restored,warning}=inspectSaveImport(save);
 assert.equal(restored.stage,10001);
 assert.match(warning,/capped/);
});

test("device backup download uses the regular import format without mutating progress",()=>{
 const save=newSave(Date.UTC(2026,9,26));
 save.stage=741;save.bones=98231;
 const before=JSON.stringify(save);
 const backup=createDeviceBackup(save,"2026-10-26T02:00:00.000Z");
 const parsed=JSON.parse(backup.contents);
 const imported=inspectSaveImport(parsed);
 assert.equal(backup.filename,"primalbound-device-save.json");
 assert.equal(parsed.exportedAt,"2026-10-26T02:00:00.000Z");
 assert.equal(imported.summary.stage,741);
 assert.equal(imported.summary.bones,98231);
 assert.equal(JSON.stringify(save),before);
});

test("device backup rejects invalid saves and timestamps",()=>{
 assert.throws(()=>createDeviceBackup(null),/save/i);
 assert.throws(()=>createDeviceBackup(newSave(1),"not-a-date"),/timestamp/i);
});

test("device backup survives a full Legacy import round-trip and preserves the prior browser save",async()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 const current={...newSave(1_700_000_000_000),stage:18,bones:340};
 const device={...newSave(1_700_000_000_000),stage:741,bones:98231,essence:77,wins:123};
 device.dinos=device.dinos.map(d=>d.id==="rex"?{...d,owned:true,level:80,prime:true}:d);
 storage.setItem(key,JSON.stringify(current));
 const backup=createDeviceBackup(device,"2026-10-26T02:00:00.000Z");
 const {restored,summary}=inspectSaveImport(JSON.parse(backup.contents));
 const previousKey=await commitGuestImport(storage,key,restored);
 const reloaded=restore(JSON.parse(storage.getItem(key)),1_800_000_000_000);
 assert.equal(summary.stage,741);
 assert.equal(summary.bones,98231);
 assert.equal(reloaded.stage,741);
 assert.equal(reloaded.bones,98231);
 assert.equal(reloaded.essence,77);
 assert.equal(reloaded.wins,123);
 assert.equal(reloaded.dinos.find(d=>d.id==="rex").level,80);
 assert.equal(reloaded.dinos.find(d=>d.id==="rex").prime,true);
 assert.equal(JSON.parse(storage.getItem(previousKey)).stage,18);
 assert.equal(JSON.parse(storage.getItem(previousKey)).bones,340);
});
