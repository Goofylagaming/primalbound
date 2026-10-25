import test from "node:test";
import assert from "node:assert/strict";
import {cloudStorageCapabilities} from "../cloud-recovery.mjs";

test("temporary preview databases keep the expiry warning and advertise no recovery window",()=>{
 const status=cloudStorageCapabilities({temporaryDatabase:true,recoveryWindowDays:3});
 assert.equal(status.temporaryDatabase,true);
 assert.equal(status.recoveryWindowDays,null);
 assert.match(status.warning,/expires after 30 days.*no backups/i);
});

test("an unspecified Postgres plan is treated as temporary until explicitly configured",()=>{
 const status=cloudStorageCapabilities();
 assert.equal(status.temporaryDatabase,true);
 assert.equal(status.recoveryWindowDays,null);
 assert.match(status.warning,/expires after 30 days/i);
});

test("paid Postgres recovery is only advertised when its window is explicitly configured",()=>{
 const status=cloudStorageCapabilities({temporaryDatabase:false,recoveryWindowDays:"3"});
 assert.equal(status.temporaryDatabase,false);
 assert.equal(status.recoveryWindowDays,3);
 assert.equal(status.warning,null);
 assert.equal(cloudStorageCapabilities({temporaryDatabase:false}).recoveryWindowDays,null);
});

test("SQLite and invalid recovery windows do not claim Render Postgres protection",()=>{
 assert.equal(cloudStorageCapabilities({sqliteMode:true,recoveryWindowDays:3}).recoveryWindowDays,null);
 for(const recoveryWindowDays of [0,-1,1.5,31,"unknown"]) {
  assert.equal(cloudStorageCapabilities({temporaryDatabase:false,recoveryWindowDays}).recoveryWindowDays,null);
 }
});
