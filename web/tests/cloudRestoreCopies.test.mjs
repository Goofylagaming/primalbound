import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore} from "../src/game.js";
import {serializeSave} from "../src/saveEncoding.js";
import {backupCloudCampaignBeforeRevisionRestore,createCloudRestoreCopy,listCloudRestoreCopies,removeCloudRestoreCopy} from "../src/cloudRestoreCopies.js";
import {restoreLocalAccountBackup} from "../src/localAccountRestore.js";

class MemoryStorage{
 constructor(){this.data=new Map();}
 get length(){return this.data.size;}
 key(index){return [...this.data.keys()][index]??null;}
 getItem(key){return this.data.has(key)?this.data.get(key):null;}
 setItem(key,value){this.data.set(key,String(value));}
 removeItem(key){this.data.delete(key);}
}

test("cloud revision restore is not requested until a verified device recovery copy exists",async()=>{
 const storage=new MemoryStorage(),save={...newSave(),stage:83,bones:3100};
 const order=[];
 const result=await backupCloudCampaignBeforeRevisionRestore(storage,"account-123",save,async()=>{order.push("cloud");return "restored";},()=>order.push("backup"));
 assert.deepEqual(order,["backup","cloud"]);
 assert.equal(result.result,"restored");
 const [copy]=listCloudRestoreCopies(storage);
 assert.equal(copy.valid,true);
 assert.equal(copy.summary.stage,83);
 assert.equal(copy.summary.bones,3100);
 assert.equal(storage.getItem(copy.key),serializeSave(save));
});

test("failed or silently dropped recovery copy prevents the cloud restore request",async()=>{
 const save={...newSave(),stage:83,bones:3100};
 const storage={length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}};
 let called=false;
 await assert.rejects(()=>backupCloudCampaignBeforeRevisionRestore(storage,"account-123",save,async()=>{called=true;}),/cloud restore was not started/i);
 assert.equal(called,false);
});

test("a cloud request failure leaves its verified local recovery copy available",async()=>{
 const storage=new MemoryStorage(),save={...newSave(),stage:83,bones:3100};
 const originalWindow=globalThis.window;
 try{
  await assert.rejects(()=>backupCloudCampaignBeforeRevisionRestore(storage,"account-123",save,async()=>{throw new Error("network unavailable");}),/network unavailable/i);
  const [copy]=listCloudRestoreCopies(storage);
  assert.equal(copy.valid,true);
  assert.equal(copy.summary.stage,83);
 }finally{globalThis.window=originalWindow;}
});

test("a saved cloud recovery copy can be restored to this device without changing cloud data",async()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2";
 const current={...newSave(),stage:24,bones:250},backup={...newSave(),stage:90,bones:2400};
 const copy=createCloudRestoreCopy(storage,"account-123",backup,1_800_000_000_000);
 storage.setItem(saveKey,JSON.stringify(current));
 const originalWindow=globalThis.window;globalThis.window={confirm:()=>true};
 try{
  const result=await restoreLocalAccountBackup(storage,{saveKey,accountBackupKey:copy.key,savedAtKey:copy.savedAtKey,currentSave:current,expectedAccountRaw:copy.raw});
  assert.equal(result.summary.stage,90);
  assert.equal(restore(JSON.parse(storage.getItem(saveKey))).stage,90);
  assert.equal(restore(JSON.parse(storage.getItem(saveKey+"-backup-before-import"))).stage,24);
  assert.equal(storage.getItem(copy.key),copy.raw);
 }finally{globalThis.window=originalWindow;}
});

test("same-time cloud restores keep separate copies, and changed copies cannot be removed",()=>{
 const storage=new MemoryStorage(),save={...newSave(),stage:83,bones:3100};
 createCloudRestoreCopy(storage,"account-123",save,1_800_000_000_000);
 createCloudRestoreCopy(storage,"account-123",{...save,stage:84},1_800_000_000_000);
 const copies=listCloudRestoreCopies(storage);
 assert.equal(copies.length,2);
 assert.notEqual(copies[0].key,copies[1].key);
 const changed={...copies[0],raw:"changed"};
 assert.deepEqual(removeCloudRestoreCopy(storage,changed),{ok:false,reason:"changed"});
 assert.ok(copies.every(copy=>storage.getItem(copy.key)===copy.raw));
});

test("cloud recovery copies require download before removal and remove their timestamp together",()=>{
 const storage=new MemoryStorage(),copy=createCloudRestoreCopy(storage,"account-123",{...newSave(),stage:83},1_800_000_000_000);
 const snapshot=listCloudRestoreCopies(storage)[0];
 assert.deepEqual(removeCloudRestoreCopy(storage,snapshot),{ok:true});
 assert.equal(storage.getItem(copy.key),null);
 assert.equal(storage.getItem(copy.savedAtKey),null);
 assert.deepEqual(listCloudRestoreCopies(storage),[]);
});

test("older unlabelled recovery copies remain reviewable",()=>{
 const storage=new MemoryStorage(),key="primalbound-cloud-local-account-123-before-recovery";
 storage.setItem(key,JSON.stringify({...newSave(),stage:51,bones:700}));
 const [copy]=listCloudRestoreCopies(storage);
 assert.equal(copy.valid,true);
 assert.equal(copy.summary.stage,51);
 assert.equal(copy.savedAt,null);
});
