import test from "node:test";
import assert from "node:assert/strict";
import {newSave,restore} from "../src/game.js";
import {inspectSaveImport,commitGuestImport} from "../src/saveTransfer.js";

class MemoryStorage {
 constructor(){this.data=new Map();}
 getItem(key){return this.data.get(key)||null;}
 setItem(key,val){this.data.set(key,String(val));}
}
test("old independent web save restores campaign, bones and growth correctly",()=>{
 const old=newSave(1_700_000_000_000);
 old.version=5;
 old.stage=125;old.bones=92755;old.essence=118;old.wins=283;
 old.dinos=old.dinos.map(x=>x.id==="rex"?{...x,owned:true,level:75,prime:true}:x);
 const {restored,summary}=inspectSaveImport(old);
 assert.equal(summary.stage,125);
 assert.equal(summary.cleared,124);
 assert.equal(summary.bones,92755);
 assert.equal(restored.essence,118);
 assert.equal(restored.wins,283);
 assert.equal(restored.dinos.find(x=>x.id==="rex").level,75);
 assert.equal(restored.dinos.find(x=>x.id==="rex").prime,true);
});
test("import backs up previous device save and persists restored data across reload",()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 const current=newSave(1_700_000_000_000);
 const old={...current,stage:181,bones:88321,essence:52};
 storage.setItem(key,JSON.stringify(current));
 const {restored}=inspectSaveImport(old);
 const backup=commitGuestImport(storage,key,restored);
 assert.equal(storage.getItem(backup),JSON.stringify(current));
 assert.equal(restore(JSON.parse(storage.getItem(key))).stage,181);
 assert.equal(restore(JSON.parse(storage.getItem(key))).bones,88321);
});
test("missing or unrelated JSON is rejected without overwriting stored progress",()=>{
 const storage=new MemoryStorage(),key="primalbound-independent-v2";
 const original=JSON.stringify(newSave());
 storage.setItem(key,original);
 for(const invalid of [{},[],{stage:45,dinos:[]},{stage:0,dinos:[{id:"rex"}]},{stage:10,dinos:[{id:"non-existent"}]}]){
  assert.throws(()=>inspectSaveImport(invalid));
 }
 assert.equal(storage.getItem(key),original);
});
test("import of newer stage beyond campaign cap discloses clamping",()=>{
 const save={...newSave(),stage:100000};
 const {restored,warning}=inspectSaveImport(save);
 assert.equal(restored.stage,10001);
 assert.match(warning,/capped/);
});
