import test from "node:test";
import assert from "node:assert/strict";
import {ARK_EXPANSION_SPECIES,ARK_EXPANSION_GROUPS} from "../src/arkRoster.js";
import {species,newSave,restore,encounters} from "../src/game.js";
import {HATCHERY_OFFSPRING_CAP} from "../src/breeding.js";

test("ARK-inspired roster is broad, unique and browseable",()=>{
 assert.ok(ARK_EXPANSION_SPECIES.length>=100,"At least 100 additional creature archetypes");
 assert.ok(ARK_EXPANSION_GROUPS.length>=6);
 assert.equal(new Set(species.map(s=>s.id)).size,species.length);
 assert.equal(new Set(ARK_EXPANSION_SPECIES.map(s=>s.species)).size,ARK_EXPANSION_SPECIES.length);
 for(const s of ARK_EXPANSION_SPECIES){
  assert.ok(s.id.startsWith("ark-"));
  assert.ok(s.species&&s.ability);
  assert.ok(["Carnivore","Herbivore","Omnivore"].includes(s.diet));
  assert.ok(["Common","Rare","Epic","Legendary"].includes(s.rarity));
  assert.ok(ARK_EXPANSION_GROUPS.includes(s.group));
  assert.equal(s.origin,"ARK-inspired");
  assert.ok(Number.isInteger(s.unlock)&&s.unlock>=1&&s.unlock<=10000);
  assert.ok(s.hp>0&&s.atk>0);
 }
 assert.ok(species.some(s=>s.species==="Carcharodontosaurus"));
 assert.ok(species.some(s=>s.species==="Mosasaurus"));
 assert.ok(species.some(s=>s.species==="Yutyrannus"));
 assert.ok(species.some(s=>s.species==="Shadowmane"));
 assert.ok(species.some(s=>s.species==="Amargasaurus"));
 assert.ok(species.some(s=>s.species==="Rock Drake"));
 assert.ok(species.some(s=>s.species==="Brontosaurus"));
 assert.ok(species.some(s=>s.species==="Wyvern"));
});
test("old cloud saves expand safely without resetting recruited dinosaurs, eggs or currency",()=>{
 const old=newSave(1000);
 const oldRoster=old.dinos.filter(d=>!d.id.startsWith("ark-"));
 const source={...old,dinos:oldRoster,stage:1500,bones:942291,claimed:["expedition-tier-1-cache"]};
 const restored=restore(source);
 assert.equal(restored.dinos.length,species.length);
 assert.equal(restored.dinos.find(d=>d.id==="rex").owned,true);
 assert.equal(restored.dinos.find(d=>d.id==="tri").owned,true);
 assert.equal(restored.dinos.find(d=>d.id==="ark-carcharodontosaurus").owned,false);
 assert.equal(restored.bones,942291);
 assert.equal(restored.stage,1500);
 assert.ok(restored.claimed.includes("expedition-tier-1-cache"));
 assert.ok(HATCHERY_OFFSPRING_CAP>=20);
 assert.equal(restore(restored).dinos.length,species.length);
 assert.equal(encounters.length,10000);
});
