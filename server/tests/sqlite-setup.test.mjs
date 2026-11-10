import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {spawn} from "node:child_process";
import {setTimeout as pause} from "node:timers/promises";
import {fileURLToPath} from "node:url";
import {DatabaseSync} from "node:sqlite";

async function awaitServer(port,child){
 for(let i=0;i<40;i++){
  if(child.exitCode!==null)throw Error("Server exited before health check");
  try{
   const response=await fetch("http://127.0.0.1:"+port+"/api/health");
   return {response,body:await response.json()};
  }catch{await pause(100);}
 }
 throw Error("Server did not start within timeout");
}
test("paid SQLite account server refuses writes if off-site storage is unverified, preserving original DB",async t=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"pb-sqlite-setup-"));
 const legacy=path.join(root,"hollowvalley.sqlite");
 const old=new DatabaseSync(legacy);
 old.exec("CREATE TABLE territory(id INTEGER); INSERT INTO territory VALUES(49)");old.close();
 const port=23000+Math.floor(Math.random()*9000);
 const child=spawn(process.execPath,["index.mjs"],{
  cwd:fileURLToPath(new URL("../",import.meta.url)),
  env:{...process.env,PORT:String(port),PRIMALBOUND_DB_ENGINE:"sqlite",PRIMALBOUND_DATA_ROOT:root,
   PRIMALBOUND_COMMUNITY_ENABLED:"false",PRIMALBOUND_COMMUNITY_MODERATORS:"",PRIMALBOUND_COMMUNITY_MODERATOR_USERNAMES:"",
   DATABASE_URL:"",STAGING_TEST_ONLY:"false",GAME_BASE_PATH:"",PRIMALBOUND_BACKUP_BUCKET:"",PRIMALBOUND_BACKUP_REGION:"",PRIMALBOUND_BACKUP_KEY:""},
  stdio:"ignore"
 });
 t.after(async()=>{
  if(child.exitCode===null){
   const exited=new Promise(resolve=>child.once("exit",resolve));
   child.kill("SIGTERM");
   await Promise.race([exited,pause(2000)]);
   if(child.exitCode===null){child.kill("SIGKILL");await Promise.race([exited,pause(1000)]);}
  }
  fs.rmSync(root,{recursive:true,force:true});
 });
 const health=await awaitServer(port,child);
 assert.equal(health.response.status,200);
 assert.equal(health.body.storage,"sqlite");
 assert.equal(health.body.accountsConfigured,false);
 const url="http://127.0.0.1:"+port;
 assert.deepEqual(await fetch(url+"/api/community/status").then(r=>r.json()),{enabled:false,requiresAccount:true});
 const cap=await fetch(url+"/api/capabilities").then(r=>r.json());
 assert.equal(cap.accounts,false);
 assert.equal(cap.cloudSaves,false);
 assert.match(cap.warning,/backups/i);
 const signup=await fetch(url+"/api/auth/register",{method:"POST",headers:{"Content-Type":"application/json",Origin:"https://test.example"},
  body:JSON.stringify({username:"DinoPlayer",password:"Superlong-unique-password-12345"})});
 const signupBody=await signup.json();
 assert.equal(signup.status,503,JSON.stringify(signupBody));
 const original=new DatabaseSync(legacy,{readOnly:true});
 assert.equal(original.prepare("SELECT id FROM territory").get().id,49);
 original.close();
 const cloud=new DatabaseSync(path.join(root,"primalbound-cloud","primalbound.sqlite"),{readOnly:true});
 assert.equal(cloud.prepare("SELECT count(*) AS n FROM pb_users").get().n,0);
 cloud.close();
});
