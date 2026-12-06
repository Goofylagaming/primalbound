import {SAVE_FORMAT_VERSION} from '../src/saveVersion.js';
import test from "node:test";
import assert from "node:assert/strict";
import {species,newSave,restore,encounters} from "../src/game.js";
import {combatPower} from "../src/endgame.js";
import {
 EQUIPMENT,EQUIPMENT_SLOTS,INVENTORY_CAP,gearDefinition,inventoryFresh,normalizeInventory,equipGear,unequipGear,
 equippedItems,equipmentStats,itemNumbers,upgradeGear,salvageGear,rollEncounterLoot,rollDungeonLoot,awardGear,makeGear,autoEquipBest,firstClearGuardianGear,TIER_LEGENDARIES,hasMutantLootCapacity,inventoryCapacity
} from "../src/equipment.js";
const now=1_000_000_000;
const fresh=()=>newSave(now);
test("gear catalogue has standard items plus tier-exclusive legendary artifacts",()=>{
 assert.deepEqual(EQUIPMENT_SLOTS.map(x=>x.id),["fang","hide","relic"]);
 assert.equal(EQUIPMENT.length,18+27+108+5);
 for(const item of EQUIPMENT){
  assert.ok(EQUIPMENT_SLOTS.some(x=>x.id===item.slot));
  assert.ok(item.unlock>=1);
  assert.ok(item.attack>0||item.hp>0);
 }
});
test("new save contains starter gear with three unique equipped slots",()=>{
 const save=fresh();
 assert.equal(save.version,SAVE_FORMAT_VERSION);
 assert.equal(save.inventory.items.length,3);
 assert.equal(equippedItems("rex",save.inventory).length,1);
 assert.equal(equippedItems("tri",save.inventory).length,1);
 assert.equal(equippedItems("raptor",save.inventory).length,1);
 assert.ok(combatPower(save.dinos.filter(d=>save.active.includes(d.id)),save.idle,save.inventory)>0);
});
test("legacy save migration gives starter gear without losing progression",()=>{
 const save=fresh();delete save.inventory;
 save.bones=6349;save.stage=71;save.dinos.find(d=>d.id==="rex").level=9;
 const restored=restore(save);
 assert.equal(restored.bones,6349);
 assert.equal(restored.stage,71);
 assert.equal(restored.dinos.find(d=>d.id==="rex").level,9);
 assert.equal(restored.inventory.items.length,3);
});
test("equip cannot put one item on two dinosaurs simultaneously",()=>{
 let s=fresh();
 const attempt=equipGear(s,"tri","starter-weapon");
 assert.equal(attempt.ok,false);
 s=unequipGear(s,"rex","fang").save;
 const success=equipGear(s,"tri","starter-weapon");
 assert.equal(success.ok,true);
 assert.equal(success.save.inventory.equipped.tri.fang,"starter-weapon");
 assert.equal(equipGear(success.save,"rex","starter-weapon").ok,false);
});
test("equipping different gear on same slot swaps without destroying the previous one",()=>{
 let s=fresh();
 const item=makeGear("bone-claws",now);
 s=awardGear(s,[item]);
 const result=equipGear(s,"rex",item.uid);
 assert.equal(result.ok,true);
 assert.equal(result.save.inventory.equipped.rex.fang,item.uid);
 assert.ok(result.save.inventory.items.some(x=>x.uid==="starter-weapon"));
 assert.equal(result.save.inventory.items.length,4);
});
test("equipment bonus and forging level truly change party combat strength",()=>{
 let s=fresh();
 const party=()=>s.dinos.filter(d=>s.active.includes(d.id));
 const before=combatPower(party(),s.idle,s.inventory);
 const worn=equipmentStats("rex",s.inventory);
 assert.ok(worn.attack>0);
 s={...s,bones:10000,idle:{...s.idle,stones:100}};
 const upgrade=upgradeGear(s,"starter-weapon");
 assert.equal(upgrade.ok,true);
 assert.equal(upgrade.save.bones,s.bones-120);
 assert.equal(upgrade.save.idle.stones,97);
 s=upgrade.save;
 assert.ok(equipmentStats("rex",s.inventory).attack>worn.attack);
 assert.ok(combatPower(party(),s.idle,s.inventory)>before);
 assert.equal(itemNumbers(s.inventory.items.find(x=>x.uid==="starter-weapon")).attack,9);
});
test("forging cannot exceed level 10 or charge without resources",()=>{
 let s=fresh();
 assert.equal(upgradeGear(s,"starter-weapon").ok,false);
 s={...s,bones:100000,idle:{...s.idle,stones:1000}};
 for(let i=1;i<=9;i++){const next=upgradeGear(s,"starter-weapon");assert.equal(next.ok,true);s=next.save;}
 assert.equal(s.inventory.items.find(x=>x.uid==="starter-weapon").level,10);
 assert.equal(upgradeGear(s,"starter-weapon").ok,false);
});
test("salvaging requires unequipping and refunds both resources",()=>{
 let s=fresh();
 assert.equal(salvageGear(s,"starter-weapon").ok,false);
 s=unequipGear(s,"rex","fang").save;
 const beforeStones=s.idle.stones;
 const beforeBones=s.bones;
 const result=salvageGear(s,"starter-weapon");
 assert.equal(result.ok,true);
 assert.ok(result.save.bones>beforeBones);
 assert.ok(result.save.idle.stones>beforeStones);
 assert.equal(result.save.inventory.items.length,2);
 assert.equal(result.save.inventory.items.some(x=>x.uid==="starter-weapon"),false);
});
test("only 120 inventory slots and no invalid duped equipment references",()=>{
 const items=Array.from({length:150},(_,i)=>({...makeGear("bone-claws",now+i),uid:"loot-"+i}));
 const seeded=awardGear(fresh(),items);
 assert.equal(seeded.inventory.items.length,INVENTORY_CAP);
 const corrupted=normalizeInventory({items:[...items.slice(0,3),items[0]],equipped:{rex:{fang:"loot-0"},tri:{fang:"loot-0"},raptor:{hide:"loot-0"}}},["rex","tri","raptor"]);
 assert.equal(corrupted.items.length,3);
 assert.equal(equippedItems("rex",corrupted).length,1);
 assert.equal(equippedItems("tri",corrupted).length,0);
 assert.equal(equippedItems("raptor",corrupted).length,0);
});
test("cleared boss runs always drop loot, ordinary fights may drop none",()=>{
 const boss=encounters.find(e=>e.boss);
 const plain=encounters.find(e=>!e.boss);
 assert.equal(rollEncounterLoot(boss,1,()=>.99,now).length,1);
 assert.equal(rollEncounterLoot(plain,1,()=>.99,now).length,0);
 assert.equal(rollEncounterLoot(plain,5,()=>0,now).length,5);
 assert.equal(rollEncounterLoot(plain,11,()=>0,now).length,0);
});
test("later biomes can reward higher rarity and locked items never drop early",()=>{
 const early=rollEncounterLoot(encounters[9],10,()=>0,now);
 assert.ok(early.every(x=>gearDefinition(x.baseId).unlock<=10));
 const late=rollEncounterLoot(encounters[219],1,()=>.01,now);
 assert.equal(gearDefinition(late[0].baseId).rarity,"Legendary");
});
test("dungeon loot only awarded for winning expeditions",()=>{
 const dungeon={minStage:120};
 assert.equal(rollDungeonLoot(dungeon,false,()=>0,now).length,0);
 assert.equal(rollDungeonLoot(dungeon,true,()=>0,now,0).length,0);
 assert.equal(rollDungeonLoot(dungeon,true,()=>0,now,119).every(item=>gearDefinition(item.baseId).unlock<=119),true);
 const good=rollDungeonLoot(dungeon,true,()=>0,now,120);
 assert.equal(good.length,1);
 assert.equal(gearDefinition(good[0].baseId).rarity,"Epic");
 assert.ok(gearDefinition(good[0].baseId).unlock<=120);
});
test("restored equipment retains upgrades and strips invalid item references",()=>{
 let s=fresh();
 s={...s,bones:5000,idle:{...s.idle,stones:100}};
 s=upgradeGear(s,"starter-weapon").save;
 s.inventory.equipped.rex.fang="starter-weapon";
 s.inventory.equipped.rex.hide="nonexistent";
 const restored=restore(s);
 assert.equal(restored.inventory.items.find(x=>x.uid==="starter-weapon").level,2);
 assert.equal(restored.inventory.equipped.rex.fang,"starter-weapon");
 assert.equal(restored.inventory.equipped.rex.hide,undefined);
});

test("auto equip fills unused slots with the best free weapons, armour and relics",()=>{
 let s=fresh();const extras=[
  {...makeGear("stone-shell",now),uid:"new-armor"},
  {...makeGear("bone-claws",now),uid:"new-fang"},
  {...makeGear("fern-talisman",now),uid:"new-relic"}
 ];
 s=awardGear(s,extras);
 const done=autoEquipBest(s,["rex"]);
 assert.equal(done.ok,true);
 assert.equal(done.save.inventory.equipped.rex.fang,"new-fang");
 assert.equal(done.save.inventory.equipped.rex.hide,"new-armor");
 assert.equal(done.save.inventory.equipped.rex.relic,"new-relic");
 // Existing items on other dinosaurs never become unequipped or duplicated.
 assert.equal(done.save.inventory.equipped.tri.hide,"starter-armor");
 assert.equal(done.save.inventory.equipped.raptor.relic,"starter-relic");
 assert.equal(equippedItems("rex",done.save.inventory).length,3);
 assert.equal(equipmentStats("rex",done.save.inventory).attack>equipmentStats("rex",s.inventory).attack,true);
});
test("auto equip never steals gear, downgrades a slot, or duplicates an item across the active party",()=>{
 let s=fresh();
 const best=makeGear("prime-fang",now),hide=makeGear("iron-scales",now),weaker=makeGear("flint-fangs",now);
 s=awardGear(s,[best,hide,weaker]);
 s=equipGear(s,"rex",best.uid).save;
 const result=autoEquipBest(s,s.active);
 assert.equal(result.ok,true);
 assert.equal(result.save.inventory.equipped.rex.fang,best.uid);
 assert.equal(result.save.inventory.equipped.rex.hide,hide.uid);
 assert.equal(result.save.inventory.equipped.tri.hide,"starter-armor");
 const used=Object.values(result.save.inventory.equipped).flatMap(slots=>Object.values(slots));
 assert.equal(new Set(used).size,used.length);
 const repeated=autoEquipBest(result.save,s.active);
 assert.equal(repeated.ok,false);
 assert.match(repeated.reason,/No available equipment improves/);
 assert.deepEqual(result.save.inventory.items,s.inventory.items);
});
test("auto equip rejects unowned or missing targets with no save mutation",()=>{
 const s=fresh();
 assert.equal(autoEquipBest(s,["carno"]).ok,false);
 assert.equal(autoEquipBest(s,[]).ok,false);
 assert.equal(autoEquipBest(s,["rex"]).ok,false);
});

test("legendary artifacts exist for every expedition tier from 2 to 10",()=>{
 assert.equal(TIER_LEGENDARIES.length,27);
 for(let tier=2;tier<=10;tier++){
  const items=TIER_LEGENDARIES.filter(x=>x.expeditionTier===tier);
  assert.equal(items.length,3);
  assert.ok(items.every(x=>x.unlock===(tier-1)*1000+1&&x.rarity==="Legendary"));
 }
 const mutant=encounters.find(x=>x.mutation);
 assert.ok(mutant);
 const loot=firstClearGuardianGear(mutant,now);
 assert.equal(loot.length,1);
 assert.equal(gearDefinition(loot[0].baseId).expeditionTier,mutant.tier);
 assert.equal(firstClearGuardianGear(encounters[0],now).length,0);
});

test("mutant first-clear equipment is protected against a full inventory",()=>{
 const boss=encounters.find(x=>x.mutation);
 const filled=stage=>{const save={...fresh(),stage};save.inventory={...save.inventory,items:Array.from({length:inventoryCapacity(save)},(_,i)=>({...makeGear("bone-claws",now),uid:"safe-"+i}))};return save;};
 assert.equal(hasMutantLootCapacity(filled(boss.global),boss),false);
 assert.equal(hasMutantLootCapacity(filled(boss.global+1),boss),false);
 assert.equal(hasMutantLootCapacity({...fresh(),stage:boss.global},boss),true);
 assert.equal(hasMutantLootCapacity(filled(1),encounters[0]),true);
});
