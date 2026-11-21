import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore} from "../src/game.js";
import {serializeSave,decodeSave} from "../src/saveEncoding.js";
import {cloudLoadNeedsConfirmation,preserveDeviceSave,rememberCloudAccount,saveLocalAccountCopy,trySaveDeviceProgress} from "../src/cloudRecovery.js";
import {readOfflineAccountCopy} from "../src/cloudOfflineCopy.js";
import {inspectGuestImportBackup} from "../src/guestImportRecovery.js";
import {commitLocalAccountBackupRestore} from "../src/localAccountRestore.js";

class MemoryStorage{
 constructor(){this.data=new Map();}
 getItem(key){return this.data.has(key)?this.data.get(key):null;}
 setItem(key,value){this.data.set(key,String(value));}
 removeItem(key){this.data.delete(key);}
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

test("an older client cannot replace its newer local cloud recovery copy",()=>{
 const storage=new MemoryStorage(),id="account-123",backupKey="primalbound-cloud-local-"+id;
 const future={...newSave(),version:14,stage:10001,bones:987654},older={...newSave(),version:7,stage:22,bones:600};
 const original=JSON.stringify(future);
 storage.setItem(backupKey,original);storage.setItem(backupKey+"-saved-at","1700000000000");
 assert.equal(saveLocalAccountCopy(storage,id,older,1_800_000_000_000),false);
 assert.equal(storage.getItem(backupKey),original);
 assert.equal(storage.getItem(backupKey+"-saved-at"),"1700000000000");
});

test("local account backup silently dropped writes are not reported as saved",()=>{
 const storage=new MemoryStorage(),id="account-123",backupKey="primalbound-cloud-local-"+id;
 const previous={...newSave(),stage:27,bones:480},next={...newSave(),stage:89,bones:2900};
 const previousRaw=JSON.stringify(previous);
 storage.setItem(backupKey,previousRaw);storage.setItem(backupKey+"-saved-at","1700000000000");
 const setItem=storage.setItem.bind(storage);
 storage.setItem=(key,value)=>{if(key===backupKey&&value===serializeSave(next))return;setItem(key,value);};
 assert.equal(saveLocalAccountCopy(storage,id,next,1_800_000_000_000),false);
 assert.equal(storage.getItem(backupKey),previousRaw);
 assert.equal(storage.getItem(backupKey+"-saved-at"),"1700000000000");
});

test("a local account backup timestamp write failure restores the previous verified copy",()=>{
 const storage=new MemoryStorage(),id="account-123",backupKey="primalbound-cloud-local-"+id;
 const previous={...newSave(),stage:27,bones:480},next={...newSave(),stage:89,bones:2900};
 const previousRaw=JSON.stringify(previous),nextTimestamp="1800000000000";
 storage.setItem(backupKey,previousRaw);storage.setItem(backupKey+"-saved-at","1700000000000");
 const setItem=storage.setItem.bind(storage);
 storage.setItem=(key,value)=>{if(key===backupKey+"-saved-at"&&value===nextTimestamp)return;setItem(key,value);};
 assert.equal(saveLocalAccountCopy(storage,id,next,Number(nextTimestamp)),false);
 assert.equal(storage.getItem(backupKey),previousRaw);
 assert.equal(storage.getItem(backupKey+"-saved-at"),"1700000000000");
});

test("an unconfirmed first local account backup removes its partial data",()=>{
 const storage=new MemoryStorage(),id="account-123",backupKey="primalbound-cloud-local-"+id;
 const next={...newSave(),stage:89,bones:2900};
 const setItem=storage.setItem.bind(storage);
 storage.setItem=(key,value)=>{if(key===backupKey+"-saved-at")return;setItem(key,value);};
 assert.equal(saveLocalAccountCopy(storage,id,next,1_800_000_000_000),false);
 assert.equal(storage.getItem(backupKey),null);
 assert.equal(storage.getItem(backupKey+"-saved-at"),null);
});

test("local account recovery preserves the current device campaign before replacing it",async()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2",accountBackupKey="primalbound-cloud-local-account-123";
 const current={...newSave(),stage:24,bones:250},accountCopy={...newSave(),stage:90,bones:2400};
 const currentRaw=JSON.stringify(current),accountRaw=JSON.stringify(accountCopy);
 storage.setItem(saveKey,currentRaw);storage.setItem(accountBackupKey,accountRaw);
 const backupKey=await commitLocalAccountBackupRestore(storage,saveKey,restore(accountCopy),current,{accountBackupKey,expectedAccountRaw:accountRaw,expectedDeviceRaw:currentRaw});
 assert.equal(restore(JSON.parse(storage.getItem(saveKey))).stage,90);
 assert.equal(restore(JSON.parse(storage.getItem(saveKey))).bones,2400);
 assert.equal(restore(JSON.parse(storage.getItem(backupKey))).stage,24);
 assert.equal(restore(JSON.parse(storage.getItem(backupKey))).bones,250);
 assert.equal(storage.getItem(accountBackupKey),accountRaw);
 const previous=inspectGuestImportBackup(storage,saveKey);
 assert.equal(previous.valid,true);
 assert.equal(previous.summary.stage,24);
 assert.equal(previous.summary.bones,250);
});

test("local account recovery refuses stale copies without replacing either campaign",async()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2",accountBackupKey="primalbound-cloud-local-account-123";
 const expectedCurrent=JSON.stringify({...newSave(),stage:24,bones:250});
 const current=JSON.stringify({...newSave(),stage:25,bones:275});
 const accountRaw=JSON.stringify({...newSave(),stage:90,bones:2400});
 storage.setItem(saveKey,current);storage.setItem(accountBackupKey,accountRaw);
 await assert.rejects(()=>commitLocalAccountBackupRestore(storage,saveKey,restore(JSON.parse(accountRaw)),restore(JSON.parse(expectedCurrent)),{accountBackupKey,expectedAccountRaw:accountRaw,expectedDeviceRaw:expectedCurrent}),/device save changed/i);
 assert.equal(storage.getItem(saveKey),current);
 assert.equal(storage.getItem(accountBackupKey),accountRaw);
});

test("local account recovery refuses a backup that changed after review",async()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2",accountBackupKey="primalbound-cloud-local-account-123";
 const current={...newSave(),stage:24,bones:250},reviewed={...newSave(),stage:90,bones:2400},latest={...newSave(),stage:91,bones:2450};
 const currentRaw=JSON.stringify(current),reviewedRaw=JSON.stringify(reviewed),latestRaw=JSON.stringify(latest);
 storage.setItem(saveKey,currentRaw);storage.setItem(accountBackupKey,latestRaw);
 await assert.rejects(()=>commitLocalAccountBackupRestore(storage,saveKey,restore(reviewed),current,{accountBackupKey,expectedAccountRaw:reviewedRaw,expectedDeviceRaw:currentRaw}),/account backup changed/i);
 assert.equal(storage.getItem(saveKey),currentRaw);
 assert.equal(storage.getItem(accountBackupKey),latestRaw);
});

test("local account recovery verifies the current-save backup before replacement",async()=>{
 const storage=new MemoryStorage(),saveKey="primalbound-independent-v2",accountBackupKey="primalbound-cloud-local-account-123";
 const current={...newSave(),stage:24,bones:250},accountCopy={...newSave(),stage:90,bones:2400};
 const currentRaw=JSON.stringify(current),accountRaw=JSON.stringify(accountCopy),beforeKey=saveKey+"-backup-before-import";
 storage.setItem(saveKey,currentRaw);storage.setItem(accountBackupKey,accountRaw);
 const setItem=storage.setItem.bind(storage);
 storage.setItem=(key,value)=>{if(key===beforeKey)return;setItem(key,value);};
 await assert.rejects(()=>commitLocalAccountBackupRestore(storage,saveKey,restore(accountCopy),current,{accountBackupKey,expectedAccountRaw:accountRaw,expectedDeviceRaw:currentRaw}),/did not confirm a backup/i);
 assert.equal(storage.getItem(saveKey),currentRaw);
 assert.equal(storage.getItem(accountBackupKey),accountRaw);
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
 assert.deepEqual(decodeSave(JSON.parse(storage.getItem(saveKey))),device);
});

test("guest device save storage failures are reported without interrupting the save flow",()=>{
 const storage={setItem(){throw new Error("storage quota exceeded");},getItem(){return null;}};
 assert.equal(trySaveDeviceProgress(storage,"primalbound-independent-v2",newSave()),false);
 assert.equal(trySaveDeviceProgress(()=>{throw new Error("storage access blocked");},"primalbound-independent-v2",newSave()),false);
});
