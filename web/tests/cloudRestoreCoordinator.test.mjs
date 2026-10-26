import test from "node:test";
import assert from "node:assert/strict";
import {performCloudRevisionRestore} from "../src/cloudRestoreCoordinator.js";

function deferred(){
 let resolve,reject;
 const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
 return {promise,resolve,reject};
}

function setup(overrides={}){
 const phase={current:"preparing"},latestSave={stage:7},lastPayload={current:""},queue={current:null},order=[];
 const options={phase,clearAutosave:()=>order.push("clear"),getLatestSave:()=>latestSave,lastPayload,queue,
  flush:async()=>{order.push("sync");lastPayload.current=queue.current?.payload||lastPayload.current;queue.current=null;return true;},
  storage:{},userId:"player-1",restoreCloud:async()=>{order.push("restore");return {data:{stage:3}};},
  backupCloudBeforeRestore:async(_storage,_user,save,restore)=>{order.push("backup");assert.deepEqual(save,latestSave);return {result:await restore()};},...overrides};
 return {options,phase,latestSave,lastPayload,queue,order};
}

test("cloud history restore confirms the latest device save and backs it up first",async()=>{
 const state=setup();
 const result=await performCloudRevisionRestore(state.options);
 assert.deepEqual(state.order,["clear","sync","backup","restore"]);
 assert.deepEqual(result,{ok:true,value:{data:{stage:3}}});
 assert.equal(state.phase.current,"idle");
});

test("cloud history restore stops when the latest device sync is not confirmed",async()=>{
 const state=setup({flush:async()=>false});
 const result=await performCloudRevisionRestore(state.options);
 assert.equal(result.ok,false);
 assert.equal(result.reason,"unsynced");
 assert.match(result.message,/could not be confirmed/);
 assert.deepEqual(state.order,["clear"]);
 assert.equal(state.phase.current,"idle");
});

test("autosaves and duplicate history restores stay locked while device sync is pending",async()=>{
 const gate=deferred(),entered=deferred(),state=setup({flush:async()=>{entered.resolve();await gate.promise;state.lastPayload.current=state.queue.current.payload;state.queue.current=null;return true;}});
 const first=performCloudRevisionRestore(state.options);
 await entered.promise;
 assert.equal(state.phase.current,"flushing");
 const duplicate=await performCloudRevisionRestore(state.options);
 assert.deepEqual(duplicate,{ok:false,reason:"busy"});
 gate.resolve();
 await first;
 assert.equal(state.phase.current,"idle");
});

test("restore lock releases when the cloud restore fails",async()=>{
 const state=setup({backupCloudBeforeRestore:async()=>{throw new Error("network unavailable");}});
 await assert.rejects(()=>performCloudRevisionRestore(state.options),/network unavailable/);
 assert.equal(state.phase.current,"idle");
});

test("progress made while the cloud restore is in flight gets its own recovery copy",async()=>{
 const state=setup(),copies=[];
 state.options.backupCloudBeforeRestore=async(_storage,_user,save,restore)=>{const result=await restore();state.latestSave.stage=8;return {result};};
 state.options.preserveAdditionalProgress=(_storage,_user,save)=>{copies.push(save);return {valid:true};};
 const result=await performCloudRevisionRestore(state.options);
 assert.deepEqual(copies,[{stage:8}]);
 assert.equal(result.ok,true);
});

test("history restore does not replace local progress if its in-flight recovery copy fails",async()=>{
 const state=setup();
 state.options.backupCloudBeforeRestore=async(_storage,_user,_save,restore)=>{const result=await restore();state.latestSave.stage=8;return {result};};
 state.options.preserveAdditionalProgress=()=>false;
 const outcome=await performCloudRevisionRestore(state.options);
 assert.equal(outcome.ok,false);
 assert.equal(outcome.reason,"late-copy-failed");
 assert.deepEqual(outcome.value,{data:{stage:3}});
 assert.match(outcome.message,/kept its current campaign/);
 assert.equal(state.latestSave.stage,8);
 assert.equal(state.phase.current,"idle");
});
