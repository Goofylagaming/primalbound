import test from "node:test";
import assert from "node:assert/strict";
import {newSave} from "../src/game.js";
import {SAVE_FORMAT_VERSION} from "../src/saveVersion.js";
import {loadDeviceSave} from "../src/deviceSaveRecovery.js";
import {listDeviceSaveRecoveryCopies,removeDeviceSaveRecoveryCopy} from "../src/deviceSaveArchives.js";

class MemoryStorage{
 constructor(){this.data=new Map();}
 get length(){return this.data.size;}
 key(index){return [...this.data.keys()][index]??null;}
 getItem(key){return this.data.has(key)?this.data.get(key):null;}
 setItem(key,value){this.data.set(key,String(value));}
 removeItem(key){this.data.delete(key);}
}

test("a valid saved campaign loads without a recovery warning",()=>{
 const storage=new MemoryStorage(),saved={...newSave(),stage:71,bones:3800};
 storage.setItem("save",JSON.stringify(saved));
 const loaded=loadDeviceSave(storage,"save",1_800_000_000_000);
 assert.equal(loaded.save.stage,71);
 assert.equal(loaded.save.bones,3800);
 assert.equal(loaded.recovery,null);
});

test("unreadable save bytes are archived and the original stays untouched",()=>{
 const storage=new MemoryStorage(),raw="{broken save bytes";
 storage.setItem("save",raw);
 const loaded=loadDeviceSave(storage,"save",1_800_000_000_000);
 assert.equal(loaded.save.stage,1);
 assert.equal(loaded.recovery.raw,raw);
 assert.equal(loaded.recovery.archived,true);
 assert.equal(storage.getItem("save"),raw);
 assert.equal(storage.getItem("save-unreadable-backup"),raw);
});

test("unrecognized JSON is preserved instead of silently becoming a new save",()=>{
 const storage=new MemoryStorage(),raw=JSON.stringify({stage:77,dinos:[]});
 storage.setItem("save",raw);
 const loaded=loadDeviceSave(storage,"save");
 assert.equal(loaded.recovery.archived,true);
 assert.equal(storage.getItem("save"),raw);
});

test("a newer device save is archived without changing its original bytes",()=>{
 const storage=new MemoryStorage(),raw=JSON.stringify({...newSave(),version:SAVE_FORMAT_VERSION+1,stage:10001,bones:987654});
 storage.setItem("save",raw);
 const loaded=loadDeviceSave(storage,"save",1_800_000_000_000);
 assert.equal(loaded.save.stage,1);
 assert.equal(loaded.recovery.reason,"newer-version");
 assert.equal(loaded.recovery.archived,true);
 assert.equal(storage.getItem("save"),raw);
 assert.equal(storage.getItem("save-unreadable-backup"),raw);
});

test("valid JSON null is preserved instead of treated as an empty save",()=>{
 const storage=new MemoryStorage(),raw="null";
 storage.setItem("save",raw);
 const loaded=loadDeviceSave(storage,"save");
 assert.equal(loaded.save.stage,1);
 assert.equal(loaded.recovery.archived,true);
 assert.equal(loaded.recovery.raw,raw);
 assert.equal(storage.getItem("save"),raw);
});

test("archive quota failures leave the original save in place",()=>{
 const raw="{broken save bytes";
 const storage={getItem(key){return key==="save"?raw:null;},setItem(){throw new Error("quota exceeded");}};
 const loaded=loadDeviceSave(storage,"save");
 assert.equal(loaded.recovery.archived,false);
 assert.equal(storage.getItem("save"),raw);
});

test("a repeated load reuses the matching recovery archive",()=>{
 const storage=new MemoryStorage(),raw="{broken save bytes";
 storage.setItem("save",raw);
 const first=loadDeviceSave(storage,"save");
 const second=loadDeviceSave(storage,"save");
 assert.equal(first.recovery.backupKey,second.recovery.backupKey);
 assert.equal([...storage.data.keys()].filter(key=>key.startsWith("save-unreadable-backup")).length,1);
});

test("saved recovery copies are listed in order without including unrelated storage",()=>{
 const storage=new MemoryStorage();
 storage.setItem("save-unreadable-backup-3","third copy");
 storage.setItem("save-unreadable-backup","first copy");
 storage.setItem("save-unreadable-backup-1","not an app archive");
 storage.setItem("save-unreadable-backup-101","outside the archive range");
 storage.setItem("save-unreadable-backup-before-import","unrelated backup");
 storage.setItem("other","unrelated data");
 const copies=listDeviceSaveRecoveryCopies(storage,"save");
 assert.deepEqual(copies.map(copy=>copy.raw),["first copy","third copy"]);
 assert.equal(storage.getItem("save-unreadable-backup-3"),"third copy");
});

test("recovery-copy listing fails closed when browser storage cannot be read",()=>{
 assert.deepEqual(listDeviceSaveRecoveryCopies({get length(){throw new Error("storage access blocked");}},"save"),[]);
});

test("a downloaded recovery copy can be removed only while its original bytes still match",()=>{
 const storage=new MemoryStorage(),copy={key:"save-unreadable-backup-2",raw:"original bytes"};
 storage.setItem(copy.key,copy.raw);
 assert.deepEqual(removeDeviceSaveRecoveryCopy(storage,"save",copy),{ok:true});
 assert.equal(storage.getItem(copy.key),null);
});

test("recovery removal preserves changed data and rejects unrelated keys",()=>{
 const storage=new MemoryStorage(),changed={key:"save-unreadable-backup",raw:"old bytes"};
 storage.setItem(changed.key,"new bytes");
 assert.deepEqual(removeDeviceSaveRecoveryCopy(storage,"save",changed),{ok:false,reason:"changed"});
 const unrelated={key:"save-backup-before-import",raw:"other bytes"};
 storage.setItem(unrelated.key,unrelated.raw);
 assert.deepEqual(removeDeviceSaveRecoveryCopy(storage,"save",unrelated),{ok:false,reason:"invalid"});
 assert.equal(storage.getItem(unrelated.key),unrelated.raw);
});

test("storage read failures pause saving instead of risking an unknown existing save",()=>{
 const loaded=loadDeviceSave({getItem(){throw new Error("storage access blocked");}},"save");
 assert.equal(loaded.save.stage,1);
 assert.equal(loaded.recovery.reason,"storage");
 assert.equal(loaded.recovery.raw,null);
});
