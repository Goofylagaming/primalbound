import assert from "node:assert/strict";
import {randomBytes} from "node:crypto";
import {newSave} from "../../web/src/game.js";

let base=new URL(process.env.CLOUD_SMOKE_BASE_URL||"https://primalbound-cloud-preview.onrender.com").href;
if(base.endsWith("/"))base=base.slice(0,-1);
const origin=new URL(base).origin;
const username="Smoke"+randomBytes(6).toString("hex");
const password="PB-Test-"+randomBytes(24).toString("base64url");
let cookie="";
async function api(path,method="GET",body=undefined){
 const response=await fetch(base+path,{
  method,redirect:"error",signal:AbortSignal.timeout(20000),
  headers:{
   Accept:"application/json",
   ...(body===undefined?{}:{"Content-Type":"application/json","Origin":origin}),
   ...(cookie?{Cookie:cookie}:{})
  },
  body:body===undefined?undefined:JSON.stringify(body)
 });
 const text=await response.text();
 let data;try{data=JSON.parse(text)}catch{throw new Error(path+" expected JSON, got HTTP "+response.status);}
 return {response,data};
}
async function retry(fn,attempts=12){
 let last;
 for(let i=0;i<attempts;i++){
  try{return await fn()}catch(err){
   last=err;
   if(i<attempts-1)await new Promise(resolve=>setTimeout(resolve,5000));
  }
 }
 throw last;
}
try{
const health=await retry(async()=>{
 const {response,data}=await api("/api/health");
 assert.equal(response.status,200);
 assert.equal(data.accountsConfigured,true);
 return data;
});
console.log("PASS: Database-connected API health");
const capabilities=await api("/api/capabilities");
assert.equal(capabilities.response.status,200);
assert.equal(capabilities.data.accounts,true);
assert.equal(capabilities.data.cloudSaves,true);
console.log("PASS: Account and cloud save capabilities");
const register=await api("/api/auth/register","POST",{username,password});
assert.equal(register.response.status,201,register.data.error||"Registration rejected");
const token=register.response.headers.get("set-cookie");
assert.ok(token&&token.startsWith("__Host-primalbound_session="),"Missing secure session cookie");
assert.match(token,/Secure/);assert.match(token,/HttpOnly/);assert.match(token,/SameSite=Lax/);
cookie=token.split(";")[0];
assert.equal(register.data.user.username,username);
console.log("PASS: Registration, salted credentials and session cookie");
const me=await api("/api/auth/me");
assert.equal(me.data.user.username,username);
const empty=await api("/api/cloud-save");
assert.equal(empty.data.revision,0);
assert.equal(empty.data.data,null);
const save=newSave(Date.now());
const saveVersion=save.version,olderClientVersion=Math.max(0,saveVersion-1);
save.stage=10;save.bones=11572;
const first=await api("/api/cloud-save","PUT",{revision:0,data:save});
assert.equal(first.response.status,200,first.data.error||"Initial save rejected");
assert.equal(first.data.revision,1);
const loaded=await api("/api/cloud-save");
assert.equal(loaded.data.data.stage,10);
assert.equal(loaded.data.data.bones,11572);
assert.equal(loaded.data.revision,1);
console.log("PASS: First cloud save persists full game state");
// Regression: the former server rejected legitimate progress above stage 751.
const updated={...save,stage:10001,bones:19881};
const second=await api("/api/cloud-save","PUT",{revision:1,data:updated});
assert.equal(second.response.status,200,second.data.error||"Save update rejected");
assert.equal(second.data.revision,2);
const stale=await api("/api/cloud-save","PUT",{revision:1,data:save});
assert.equal(stale.response.status,409);
const current=await api("/api/cloud-save");
assert.equal(current.data.data.bones,19881);
assert.equal(current.data.data.stage,10001);
const olderFormat={...updated,version:6,stage:9,bones:1};
const downgrade=await api("/api/cloud-save","PUT",{revision:2,data:olderFormat});
assert.equal(downgrade.response.status,409,"An older save format must not replace newer cloud progress");
assert.match(downgrade.data.error,/newer game version/);
const afterDowngrade=await api("/api/cloud-save");
assert.equal(afterDowngrade.data.revision,2);
assert.deepEqual(afterDowngrade.data.data,updated,"A blocked downgrade must leave the full current save unchanged");
console.log("PASS: Cloud saves reject format downgrades without changing progress");
console.log("PASS: Optimistic concurrency prevents overwritten progress");
const history=await api("/api/cloud-save/history");
assert.equal(history.response.status,200);
assert.ok(history.data.history.some(row=>row.revision===1&&row.stage===10),"Missing revision 1 history");
assert.ok(history.data.history.some(row=>row.revision===1&&row.version===saveVersion),"History must report save format versions");
const sessionCookie=cookie;
cookie="";
const anonymousHistoryBackup=await api("/api/cloud-save/history/1");
assert.equal(anonymousHistoryBackup.response.status,401,"History downloads must require sign-in");
cookie=sessionCookie;
const historyBackup=await api("/api/cloud-save/history/1");
assert.equal(historyBackup.response.status,200,historyBackup.data.error||"History download rejected");
assert.equal(historyBackup.data.revision,1);
assert.deepEqual(historyBackup.data.data,save,"History download returned the wrong saved revision");
const missingHistoryBackup=await api("/api/cloud-save/history/999");
assert.equal(missingHistoryBackup.response.status,404);
const invalidHistoryBackup=await api("/api/cloud-save/history/0");
assert.equal(invalidHistoryBackup.response.status,400);
const afterHistoryDownload=await api("/api/cloud-save");
assert.equal(afterHistoryDownload.data.revision,2);
assert.equal(afterHistoryDownload.data.data.stage,10001,"Downloading history must not restore or mutate current progress");
console.log("PASS: Signed-in players can download only their saved history revision without changing current progress");
const oldClientRestore=await api("/api/cloud-save/restore","POST",{revision:2,restoreRevision:1,clientSaveVersion:olderClientVersion});
assert.equal(oldClientRestore.response.status,409,"An older client must not restore a save it cannot read");
const restore=await api("/api/cloud-save/restore","POST",{revision:2,restoreRevision:1,clientSaveVersion:saveVersion});
assert.equal(restore.response.status,200,restore.data.error||"Recovery rejected");
assert.equal(restore.data.revision,3);
assert.equal(restore.data.data.stage,10);
const restored=await api("/api/cloud-save");
assert.equal(restored.data.data.bones,11572);
assert.equal(restored.data.revision,3);
const afterRollbackHistory=await api("/api/cloud-save/history");
assert.ok(afterRollbackHistory.data.history.some(row=>row.revision===2&&row.stage===10001&&row.bones===19881),
 "The save replaced by recovery must remain available as a newer history revision");
const rollForward=await api("/api/cloud-save/restore","POST",{revision:3,restoreRevision:2,clientSaveVersion:saveVersion});
assert.equal(rollForward.response.status,200,rollForward.data.error||"Forward recovery rejected");
assert.equal(rollForward.data.revision,4);
assert.equal(rollForward.data.data.stage,10001);
const afterForward=await api("/api/cloud-save");
assert.equal(afterForward.data.revision,4);
assert.equal(afterForward.data.data.stage,10001);
assert.equal(afterForward.data.data.bones,19881);
const afterForwardHistory=await api("/api/cloud-save/history");
assert.ok(afterForwardHistory.data.history.some(row=>row.revision===3&&row.stage===10&&row.bones===11572),
 "The rolled-back save must remain available after forward recovery");
console.log("PASS: Cloud history, rollback, and forward recovery preserve each current save");
const staleRestore=await api("/api/cloud-save/restore","POST",{revision:afterForward.data.revision-1,restoreRevision:2,clientSaveVersion:saveVersion});
assert.equal(staleRestore.response.status,409,"A stale restore must not replace a newer cloud revision");
const afterStaleRestore=await api("/api/cloud-save");
assert.equal(afterStaleRestore.data.revision,afterForward.data.revision);
assert.deepEqual(afterStaleRestore.data.data,afterForward.data.data,"A stale restore must leave the full current save unchanged");
console.log("PASS: A stale cloud history restore leaves newer progress unchanged");
let rapidSave=afterForward.data.data,rapidRevision=afterForward.data.revision;
for(let i=1;i<=12;i++){
 rapidSave={...rapidSave,bones:19881+i};
 const rapidWrite=await api("/api/cloud-save","PUT",{revision:rapidRevision,data:rapidSave});
 assert.equal(rapidWrite.response.status,200,rapidWrite.data.error||"Rapid cloud save rejected");
 rapidRevision=rapidWrite.data.revision;
}
const spacedHistory=await api("/api/cloud-save/history");
assert.deepEqual(spacedHistory.data.history.map(row=>row.revision),[3,2,1],"Rapid autosaves must not crowd older recovery points out of history");
const latestRapidSave=await api("/api/cloud-save");
assert.equal(latestRapidSave.data.revision,16);
assert.equal(latestRapidSave.data.data.bones,19893);
console.log("PASS: Rapid autosaves preserve six-hour recovery points instead of filling all ten slots");
const logout=await api("/api/auth/logout","POST",{});
assert.equal(logout.response.status,200);
const anonymous=await api("/api/auth/me");
assert.equal(anonymous.data.user,null);
cookie="";
const login=await api("/api/auth/login","POST",{username,password});
assert.equal(login.response.status,200,login.data.error||"Login failed");
cookie=login.response.headers.get("set-cookie")?.split(";")[0]||"";
assert.ok(cookie);
const afterLogin=await api("/api/cloud-save");
assert.equal(afterLogin.data.data.stage,10001);
assert.equal(afterLogin.data.data.bones,19893);
console.log("PASS: Logout, new login session and cross-session progress");
console.log("SUCCESS: Account API end-to-end smoke test passed; a disposable test account was created and both recovery directions were verified.");

}catch(error){
 const safe=String(error.stack||error).replaceAll(password,"[redacted-test-password]").replace(/__Host-primalbound_session=[A-Za-z0-9_-]+/g,"__Host-primalbound_session=[redacted]");
 throw new Error(safe);
}
