import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore} from "../src/game.js";
import {restoreLocalAccountBackup} from "../src/localAccountRestore.js";

class MemoryStorage{
 constructor(){this.data=new Map();}
 getItem(key){return this.data.has(key)?this.data.get(key):null;}
 setItem(key,value){this.data.set(key,String(value));}
 removeItem(key){this.data.delete(key);}
}

test("local account restore previews the target, preserves the device campaign, and leaves the account copy unchanged",async()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2",accountBackupKey="primalbound-cloud-local-account-123",savedAtKey=accountBackupKey+"-saved-at";
 const current={...newSave(),stage:24,bones:250},accountCopy={...newSave(),stage:90,bones:2400};
 const currentRaw=JSON.stringify(current),accountRaw=JSON.stringify(accountCopy);
 storage.setItem(saveKey,currentRaw);storage.setItem(accountBackupKey,accountRaw);storage.setItem(savedAtKey,"1800000000000");
 const originalWindow=globalThis.window;let prompt="";
 globalThis.window={confirm(value){prompt=value;return true;}};
 try{
  const result=await restoreLocalAccountBackup(storage,{saveKey,accountBackupKey,savedAtKey,currentSave:current});
  assert.equal(result.summary.stage,90);
  assert.match(prompt,/Stage 89/);
  assert.match(prompt,/2,400 Bones/);
  assert.match(prompt,/Stage 23/);
  assert.match(prompt,/will not change or upload cloud progress/i);
  assert.equal(restore(JSON.parse(storage.getItem(saveKey))).stage,90);
  assert.equal(restore(JSON.parse(storage.getItem(saveKey))).bones,2400);
  const previous=JSON.parse(storage.getItem(saveKey+"-backup-before-import"));
  assert.equal(restore(previous).stage,24);
  assert.equal(restore(previous).bones,250);
  assert.equal(storage.getItem(accountBackupKey),accountRaw);
 }finally{globalThis.window=originalWindow;}
});

test("cancelled local account restore leaves the device and account saves unchanged",async()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2",accountBackupKey="primalbound-cloud-local-account-123";
 const current={...newSave(),stage:24,bones:250},accountCopy={...newSave(),stage:90,bones:2400};
 const currentRaw=JSON.stringify(current),accountRaw=JSON.stringify(accountCopy);
 storage.setItem(saveKey,currentRaw);storage.setItem(accountBackupKey,accountRaw);
 const originalWindow=globalThis.window;globalThis.window={confirm:()=>false};
 try{
  const result=await restoreLocalAccountBackup(storage,{saveKey,accountBackupKey,currentSave:current});
  assert.equal(result,null);
  assert.equal(storage.getItem(saveKey),currentRaw);
  assert.equal(storage.getItem(accountBackupKey),accountRaw);
  assert.equal(storage.getItem(saveKey+"-backup-before-import"),null);
 }finally{globalThis.window=originalWindow;}
});

test("local account restore detects a copy changed during confirmation",async()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2",accountBackupKey="primalbound-cloud-local-account-123";
 const current={...newSave(),stage:24,bones:250},accountCopy={...newSave(),stage:90,bones:2400},changed={...newSave(),stage:91,bones:2500};
 const currentRaw=JSON.stringify(current),accountRaw=JSON.stringify(accountCopy),changedRaw=JSON.stringify(changed);
 storage.setItem(saveKey,currentRaw);storage.setItem(accountBackupKey,accountRaw);
 const originalWindow=globalThis.window;globalThis.window={confirm:()=>{storage.setItem(accountBackupKey,changedRaw);return true;}};
 try{
  await assert.rejects(()=>restoreLocalAccountBackup(storage,{saveKey,accountBackupKey,currentSave:current}),/account backup changed/i);
  assert.equal(storage.getItem(saveKey),currentRaw);
  assert.equal(storage.getItem(accountBackupKey),changedRaw);
 }finally{globalThis.window=originalWindow;}
});
