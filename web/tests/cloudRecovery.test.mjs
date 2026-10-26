import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore} from "../src/game.js";
import {cloudLoadNeedsConfirmation,commitOfflineAccountRecovery,preserveDeviceSave,readOfflineAccountCopy,rememberCloudAccount,saveLocalAccountCopy,trySaveDeviceProgress} from "../src/cloudRecovery.js";

class MemoryStorage{
 constructor(){this.data=new Map();}
 getItem(key){return this.data.has(key)?this.data.get(key):null;}
 setItem(key,value){this.data.set(key,String(value));}
}

test("last local account copy is found and validated after a service outage",()=>{
 const storage=new MemoryStorage(),accountId="account-123";
 const saved={...newSave(),stage:81,bones:1400};
 assert.equal(rememberCloudAccount(storage,accountId),true);
 assert.equal(saveLocalAccountCopy(storage,accountId,saved,1_800_000_000_000),true);
 const copy=readOfflineAccountCopy(storage);
 assert.equal(copy.summary.stage,81);
 assert.equal(copy.summary.bones,1400);
 assert.equal(copy.savedAt,1_800_000_000_000);
});

test("local account backup failures are reported without throwing",()=>{
 const storage={setItem(){throw new Error("storage quota exceeded");}};
 assert.equal(saveLocalAccountCopy(storage,"account-123",newSave(),1_800_000_000_000),false);
});

test("offline recovery preserves the current device save and leaves the cloud copy alone",()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2",accountId="account-123";
 const current={...newSave(),stage:24,bones:250};
 const accountCopy={...newSave(),stage:90,bones:2400};
 storage.setItem(saveKey,JSON.stringify(current));
 rememberCloudAccount(storage,accountId);
 saveLocalAccountCopy(storage,accountId,accountCopy,1_800_000_000_000);
 const cloudCopy=storage.getItem("primalbound-cloud-local-"+accountId);
 const backupKey=commitOfflineAccountRecovery(storage,saveKey,restore(accountCopy),1_800_000_000_001);
 assert.equal(restore(JSON.parse(storage.getItem(saveKey))).stage,90);
 assert.equal(JSON.parse(storage.getItem(backupKey)).stage,24);
 assert.equal(storage.getItem("primalbound-cloud-local-"+accountId),cloudCopy);
});

test("missing, corrupt, or unrecognized local account copies are not offered",()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2";
 const current=JSON.stringify(newSave());
 storage.setItem(saveKey,current);
 rememberCloudAccount(storage,"account-123");
 assert.equal(readOfflineAccountCopy(storage),null);
 storage.setItem("primalbound-cloud-local-account-123","{");
 assert.equal(readOfflineAccountCopy(storage),null);
 storage.setItem("primalbound-cloud-local-account-123",JSON.stringify({stage:10,dinos:[]}));
 assert.equal(readOfflineAccountCopy(storage),null);
 assert.equal(storage.getItem(saveKey),current);
});

test("account pointer accepts only safe local-storage key characters",()=>{
 const storage=new MemoryStorage();
 assert.equal(rememberCloudAccount(storage,"bad/account"),false);
 assert.equal(readOfflineAccountCopy(storage),null);
});

test("cloud load confirmation is only required when recognized progress differs",()=>{
 const device={...newSave(),stage:24,bones:250};
 assert.equal(cloudLoadNeedsConfirmation(device,{...device}),false);
 assert.equal(cloudLoadNeedsConfirmation(device,{...newSave(),stage:90,bones:2400}),true);
 assert.equal(cloudLoadNeedsConfirmation(device,{stage:90,dinos:[]}),true);
});

test("device progress is verified in browser storage before a cloud switch",()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2";
 const device={...newSave(),stage:24,bones:250};
 assert.equal(preserveDeviceSave(storage,saveKey,device),true);
 assert.deepEqual(JSON.parse(storage.getItem(saveKey)),device);
});

test("guest device save storage failures are reported without interrupting the save flow",()=>{
 const storage={setItem(){throw new Error("storage quota exceeded");},getItem(){return null;}};
 assert.equal(trySaveDeviceProgress(storage,"primalbound-independent-v2",newSave()),false);
 assert.equal(trySaveDeviceProgress(()=>{throw new Error("storage access blocked");},"primalbound-independent-v2",newSave()),false);
});
