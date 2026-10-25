import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import {createHash} from "node:crypto";
import {openSqlitePool} from "../sqlite-pg-compat.mjs";
import {MAX_WORLD_SAVE_BYTES,validateWorldSave} from "../account-core.mjs";
import {readWorldSave,persistWorldSave,listWorldSaveHistory,readWorldSaveHistory} from "../world-save-core.mjs";

function setup(t){
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),"primalbound-world-save-"));
 t.after(()=>fs.rmSync(directory,{recursive:true,force:true}));
 return openSqlitePool(path.join(directory,"primalbound.sqlite"));
}
function payload(revision){
 return {version:330,tier:1,region:0,dungeon:false,position:[revision,0,0],health:100,state:{creatures:{ember:{id:"ember",species_id:"world-velociraptor",parents:[],generation:0}},world_resources:{edition:1},creature_wallet:{bones:revision,prime_essence:0,mutation_shards:0}}};
}
function canonical(data){
 if(Array.isArray(data))return "["+data.map(canonical).join(",")+"]";
 if(data&&typeof data==="object")return "{"+Object.keys(data).sort().map(key=>JSON.stringify(key)+":"+canonical(data[key])).join("," )+"}";
 if(typeof data==="number"&&Number.isInteger(data))return String(data);
 return JSON.stringify(data);
}
function packed(revision){
 const text=canonical(payload(revision));
 return {text,checksum:createHash("sha256").update(text,"utf8").digest("hex")};
}
async function addUser(pool,id){
 await pool.query("INSERT INTO pb_users(id,username,username_lower,password_hash) VALUES ($1,$2,$3,$4) ON CONFLICT(username_lower) DO NOTHING RETURNING id,username",[id,"WorldTest","worldtest","hash"]);
}

test("M36 World saves validate schema, size and canonical checksum",()=>{
 const current=packed(1);
 assert.equal(validateWorldSave(current.text,current.checksum),null);
 assert.equal(validateWorldSave(current.text,"0".repeat(64)),"World save checksum did not match.");
 assert.equal(validateWorldSave(JSON.stringify({...payload(1),version:329}),createHash("sha256").update(JSON.stringify({...payload(1),version:329})).digest("hex")),"Unsupported World save schema.");
 assert.equal(validateWorldSave("x".repeat(MAX_WORLD_SAVE_BYTES+1),"0".repeat(64)),"World save must be a JSON string no larger than 20 MiB.");
});

test("M36 World cloud saves use independent rows, CAS revisions and ten validated recovery points",async t=>{
 const pool=setup(t);await addUser(pool,"world-user");
 const empty=await readWorldSave(pool,"world-user");
 assert.deepEqual(empty,{payloadJson:null,revision:0,checksum:null,updatedAt:null});
 const first=packed(1);
 const created=await persistWorldSave(pool,"world-user",0,first.text,first.checksum);
 assert.equal(created.revision,1);
 assert.equal(await persistWorldSave(pool,"world-user",0,first.text,first.checksum),null,"initial stale upload cannot replace the cloud save");
 for(let expected=1;expected<=12;expected++){
  const next=packed(expected+1);
  const saved=await persistWorldSave(pool,"world-user",expected,next.text,next.checksum);
  assert.equal(saved.revision,expected+1);
 }
 const current=await readWorldSave(pool,"world-user");
 assert.equal(current.revision,13);
 assert.equal(validateWorldSave(current.payloadJson,current.checksum),null);
 const history=await listWorldSaveHistory(pool,"world-user");
 assert.equal(history.length,10);
 assert.equal(history[0].revision,12);
 assert.equal(history.at(-1).revision,3);
 const recovered=await readWorldSaveHistory(pool,"world-user",3);
 assert.ok(recovered);
	assert.equal(recovered.savedAt.length>0,true,"recovery data includes its saved timestamp");
 assert.equal(validateWorldSave(recovered.payloadJson,recovered.checksum),null);
 assert.equal(await readWorldSaveHistory(pool,"world-user",2),null,"history pruning preserves only the ten newest revisions");
 const oldBrowser=await pool.query("SELECT save_data,revision,updated_at FROM pb_saves WHERE user_id=$1",["world-user"]);
 assert.equal(oldBrowser.rowCount,0,"World records remain separate from the smaller browser save table");
 assert.equal(pool.integrityCheck(),true);
 await pool.end();
});

test("simultaneous M36 saves with one revision allow only one device to win",async t=>{
 const pool=setup(t);await addUser(pool,"world-race");
 const first=packed(1);await persistWorldSave(pool,"world-race",0,first.text,first.checksum);
 const one=packed(2),two=packed(3);
 const results=await Promise.all([
  persistWorldSave(pool,"world-race",1,one.text,one.checksum),
  persistWorldSave(pool,"world-race",1,two.text,two.checksum)
 ]);
 assert.equal(results.filter(Boolean).length,1);
 assert.equal((await readWorldSave(pool,"world-race")).revision,2);
 await pool.end();
});
