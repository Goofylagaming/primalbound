import test from "node:test";
import assert from "node:assert/strict";
import {flushCloudQueue} from "../src/cloudSyncQueue.js";

function setup(){
 const state={queue:{current:null},sending:{current:false},connected:{current:true},revision:{current:4},lastPayload:{current:"old"},currentUser:{current:{id:"player-1"}},events:[],calls:[]};
 const options={...state,request:async(entry,revision)=>{state.calls.push({entry,revision});return {revision:revision+1,updatedAt:"now"};},
  setSync:value=>state.events.push(["sync",value]),setError:value=>state.events.push(["error",value]),setLastSynced:value=>state.events.push(["last",value]),
  setCloudRecord:value=>state.events.push(["record",value]),setOpen:value=>state.events.push(["open",value]),setConnected:value=>state.events.push(["connected",value]),setUser:value=>state.events.push(["user",value]),refreshRecord:async()=>state.events.push(["refresh"])};
 return {state,options};
}

test("cloud sync flushes queued saves in order and confirms the newest payload",async()=>{
 const {state,options}=setup();
 state.queue.current={payload:"first",data:{stage:1}};
 options.request=async(entry,revision)=>{state.calls.push({entry,revision});if(state.calls.length===1)state.queue.current={payload:"latest",data:{stage:2}};return {revision:revision+1,updatedAt:"now"};};
 assert.equal(await flushCloudQueue(options),true);
 assert.deepEqual(state.calls.map(call=>[call.entry.payload,call.revision]),[["first",4],["latest",5]]);
 assert.equal(state.lastPayload.current,"latest");
 assert.equal(state.revision.current,6);
 assert.deepEqual(state.events.filter(event=>event[0]==="record").at(-1),["record",{data:{stage:2},revision:6,updatedAt:"now"}]);
 assert.equal(state.sending.current,false);
});

test("transient cloud errors retain the unsaved queue entry",async()=>{
 const {state,options}=setup(),entry={payload:"pending",data:{stage:3}};
 state.queue.current=entry;
 options.request=async()=>{throw new Error("temporarily unavailable");};
 assert.equal(await flushCloudQueue(options),false);
 assert.equal(state.queue.current,entry);
 assert.equal(state.connected.current,true);
 assert.equal(state.sending.current,false);
 assert.ok(state.events.some(event=>event[0]==="error"&&event[1]==="temporarily unavailable"));
});

test("an explicit conflict does not advance the base revision",async()=>{
 const {state,options}=setup(),seen=[];
 state.queue.current={payload:"stale",data:{stage:8}};
 options.onConflict=()=>seen.push("conflict");
 options.onSynced=value=>seen.push(value);
 options.request=async()=>{throw Object.assign(new Error("choose"),{status:409,conflict:true});};
 assert.equal(await flushCloudQueue(options),false);
 assert.equal(state.revision.current,4);
 assert.deepEqual(seen,["conflict"]);
});

test("revision conflicts pause cloud sync and refresh the current cloud record",async()=>{
 const {state,options}=setup();
 state.queue.current={payload:"conflict",data:{stage:4}};
 options.request=async()=>{throw Object.assign(new Error("revision conflict"),{status:409});};
 assert.equal(await flushCloudQueue(options),false);
 assert.equal(state.connected.current,false);
 assert.equal(state.queue.current,null);
 assert.ok(state.events.some(event=>event[0]==="open"&&event[1]===true));
 assert.ok(state.events.some(event=>event[0]==="refresh"));
});
