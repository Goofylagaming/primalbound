import test from "node:test";
import assert from "node:assert/strict";
import {cloudStatus,cloudRecoveryNotice} from "../src/cloudStatus.js";

test("validation failures are not described as offline or successfully connected",()=>{
 const status=cloudStatus({connected:true,sync:"error",error:"Invalid campaign stage."});
 assert.equal(status.badge,"SAVE FAILED");
 assert.equal(status.heading,"CLOUD SAVE NOT CONFIRMED");
 assert.equal(status.detail,"Invalid campaign stage.");
});
test("only acknowledged saves show the cloud success badge",()=>{
 assert.equal(cloudStatus({connected:true,sync:"saved"}).badge,"✓ CLOUD");
 assert.equal(cloudStatus({connected:true,sync:"saving"}).badge,"SAVING…");
 assert.equal(cloudStatus({connected:true,sync:"idle"}).badge,"SAVE PENDING");
 assert.equal(cloudStatus({connected:false,sync:"saved"}).badge,"SELECT SAVE");
 assert.match(cloudStatus({connected:true,sync:"error"}).detail,/interrupted/);
});

test("the account panel only describes a configured recovery window",()=>{
 assert.match(cloudRecoveryNotice(3),/past 3 days.*longer-term protection/i);
 assert.equal(cloudRecoveryNotice(null),null);
 assert.equal(cloudRecoveryNotice(0),null);
 assert.equal(cloudRecoveryNotice(31),null);
});
