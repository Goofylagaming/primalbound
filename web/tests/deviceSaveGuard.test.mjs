import test from "node:test";
import assert from "node:assert/strict";
import {createDeviceSaveGuard,deviceSaveLockName} from "../src/deviceSaveGuard.js";
import {newSave} from "../src/game.js";

class MemoryStorage{
 constructor(){this.data=new Map();}
 getItem(key){return this.data.has(key)?this.data.get(key):null;}
 setItem(key,value){this.data.set(key,String(value));}
 removeItem(key){this.data.delete(key);}
}

test("a stale tab pauses writes after another tab saves newer progress",async()=>{
 const storage=new MemoryStorage(),key="campaign",older={...newSave(),stage:5},newer={...newSave(),stage:9};
 const oldTab=createDeviceSaveGuard(storage,key),newTab=createDeviceSaveGuard(storage,key);
 assert.deepEqual(await newTab.write(newer),{ok:true,conflict:false});
 oldTab.handleStorageEvent({key,newValue:JSON.stringify(newer)});
 assert.equal(oldTab.isConflicted(),true);
 assert.deepEqual(await oldTab.write(older),{ok:false,conflict:true});
 assert.equal(JSON.parse(storage.getItem(key)).stage,9);
});

test("compare-before-write catches changes even without a storage event",async()=>{
 const storage=new MemoryStorage(),key="campaign",older={...newSave(),stage:5},newer={...newSave(),stage:9};
 const oldTab=createDeviceSaveGuard(storage,key),newTab=createDeviceSaveGuard(storage,key);
 await newTab.write(newer);
 assert.deepEqual(await oldTab.write(older),{ok:false,conflict:true});
 assert.equal(JSON.parse(storage.getItem(key)).stage,9);
});

test("a conflicted tab can accept the current copy and continue saving",async()=>{
 const storage=new MemoryStorage(),key="campaign",newer={...newSave(),stage:9},continued={...newSave(),stage:10};
 const guard=createDeviceSaveGuard(storage,key);
 storage.setItem(key,JSON.stringify(newer));
 assert.equal(guard.check(),false);
 assert.equal(guard.isConflicted(),true);
 assert.equal(guard.acceptRaw(JSON.stringify(newer)),true);
 assert.equal(guard.isConflicted(),false);
 assert.deepEqual(await guard.write(continued),{ok:true,conflict:false});
 assert.equal(JSON.parse(storage.getItem(key)).stage,10);
});

test("writes use an exclusive per-save browser lock when available",async()=>{
 const storage=new MemoryStorage(),key="campaign",save={...newSave(),stage:7},seen=[];
 const locks={request(name,options,operation){seen.push([name,options.mode]);return operation();}};
 const guard=createDeviceSaveGuard(storage,key,()=>{},locks);
 assert.deepEqual(await guard.write(save),{ok:true,conflict:false});
 assert.deepEqual(seen,[[deviceSaveLockName(key),"exclusive"]]);
});
