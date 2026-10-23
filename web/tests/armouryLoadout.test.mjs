import test from "node:test";
import assert from "node:assert/strict";
import {newSave} from "../src/game.js";
import {storePackPreset} from "../src/packPresets.js";
import {armouryLoadoutOptions,armouryLoadoutView} from "../src/armouryLoadout.js";

const now=Date.UTC(2026,9,23,4);
test("current battle pack is the default Armoury loadout without mutating the save",()=>{
 const save=newSave(now),before=JSON.stringify(save),view=armouryLoadoutView(save);
 assert.equal(view.selected.id,"active");
 assert.deepEqual(view.members.map(d=>d.id),save.active);
 assert.equal(JSON.stringify(save),before);
 assert.equal(view.members.length<=3,true);
});
test("saved packs appear as view-only Armoury groups and do not switch the active party",()=>{
 const save=newSave(now),owned=save.dinos.filter(d=>d.owned),members=owned.slice(0,3).map(d=>d.id).reverse();
 const stored=storePackPreset(save,"Growth Team",members);
 assert.equal(stored.ok,true);
 const before=[...stored.save.active],options=armouryLoadoutOptions(stored.save);
 const option=options.find(o=>o.name==="Growth Team");
 assert.ok(option);
 const view=armouryLoadoutView(stored.save,option.id);
 assert.deepEqual(view.members.map(d=>d.id),members);
 assert.deepEqual(stored.save.active,before);
});
test("the reserve list excludes the displayed trio and reports equipped slot counts",()=>{
 const save=newSave(now),owned=save.dinos.filter(d=>d.owned);
 const target=owned[0],uid=save.inventory.items[0]?.uid;
 if(uid)save.inventory.equipped[target.id]={fang:uid};
 const view=armouryLoadoutView(save);
 const shown=new Set(view.members.map(d=>d.id));
 assert.equal(view.reserves.every(row=>!shown.has(row.dino.id)),true);
 const row=view.reserves.find(r=>r.dino.id===target.id);
 if(row)assert.equal(row.equipped,Object.values(save.inventory.equipped[target.id]||{}).filter(Boolean).length);
});
test("missing saved-pack members are not rendered as fake dinosaurs",()=>{
 const save=newSave(now),owned=save.dinos.filter(d=>d.owned),members=owned.slice(0,2).map(d=>d.id);
 const stored=storePackPreset(save,"Pair",members);
 assert.equal(stored.ok,true);
 const changed={...stored.save,dinos:stored.save.dinos.map(d=>d.id===members[1]?{...d,owned:false}:d)};
 const option=armouryLoadoutOptions(changed).find(o=>o.name==="Pair");
 assert.deepEqual(option.members,[members[0]]);
 assert.deepEqual(option.missing,[members[1]]);
 const view=armouryLoadoutView(changed,option.id);
 assert.deepEqual(view.members.map(d=>d.id),[members[0]]);
});
test("invalid requested group safely falls back to current battle pack",()=>{
 const save=newSave(now),view=armouryLoadoutView(save,"pack-99");
 assert.equal(view.selected.id,"active");
 assert.deepEqual(view.members.map(d=>d.id),save.active);
});
