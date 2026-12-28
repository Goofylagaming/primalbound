import test from "node:test";
import assert from "node:assert/strict";
import {downloadCloudRevision,downloadCloudSave} from "../src/cloudRevisionDownload.js";

test("history backup downloads the exact requested revision",async()=>{
 const events=[],request=async path=>{assert.equal(path,"/api/cloud-save/history/6");return {revision:6,data:{stage:6}};};
 const result=await downloadCloudRevision(6,{user:{id:"p"},connected:true,request,downloadSaveBackup:async(data,revision)=>{assert.deepEqual(data,{stage:6});return {revision};},onUnauthorized:()=>events.push("unauthorized"),setError:value=>events.push(value)});
 assert.deepEqual(result,{revision:6});
 assert.deepEqual(events,[""]);
});

test("history backup rejects invalid revision values before requesting them",async()=>{
 const errors=[];
 const result=await downloadCloudRevision(0,{user:{id:"p"},connected:true,request:async()=>assert.fail("must not request"),setError:value=>errors.push(value)});
 assert.equal(result,false);
 assert.match(errors[0],/Choose an earlier save/);
});

test("unauthorized cloud backup download clears the connected account",async()=>{
 const events=[];
 const result=await downloadCloudSave({user:{id:"p"},request:async()=>{throw Object.assign(new Error("Sign in again."),{status:401});},onUnauthorized:()=>events.push("unauthorized"),setError:value=>events.push(value)});
 assert.equal(result,false);
 assert.deepEqual(events,["unauthorized","Sign in again."]);
});
