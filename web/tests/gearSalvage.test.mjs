import test from "node:test";
import assert from "node:assert/strict";
import {equippedGearIds,salvageValue,quoteGearSalvage,salvageGearSelection} from "../src/gearSalvage.js";
const catalog=[
 {id:"common",name:"Bone Claws",rarity:"Common"},
 {id:"rare",name:"Serrated Talons",rarity:"Rare"},
 {id:"epic",name:"Emberjaw",rarity:"Epic"},
 {id:"legend",name:"Sovereign Fang",rarity:"Legendary"}
];
function fresh(){return {stage:1450,bones:1000,idle:{stones:7,herbs:15},genetics:{dna:{"twin-rex":8}},
 inventory:{items:[{uid:"worn",baseId:"common",level:1},
 {uid:"c",baseId:"common",level:1},{uid:"r",baseId:"rare",level:3},
 {uid:"e",baseId:"epic",level:2},{uid:"l",baseId:"legend",level:10}],
 equipped:{rex:{fang:"worn"}}}};}
test("preview item returns and freed slots without modifying the save",()=>{
 const s=fresh(),before=JSON.stringify(s),q=quoteGearSalvage(s,["c","r"],catalog);
 assert.equal(q.ok,true);assert.equal(q.count,2);
 assert.deepEqual(q.reward,{bones:295,stones:11});
 assert.deepEqual(q.items.map(x=>x.name),["Bone Claws","Serrated Talons"]);
 assert.equal(JSON.stringify(s),before);
});
test("bulk breakdown removes only selected items and grants resources exactly once",()=>{
 const s=fresh(),result=salvageGearSelection(s,["c","r"],catalog);
 assert.equal(result.ok,true);assert.equal(result.save.bones,1295);assert.equal(result.save.idle.stones,18);
 assert.equal(result.save.idle.herbs,15);assert.deepEqual(result.save.inventory.items.map(x=>x.uid),["worn","e","l"]);
 assert.deepEqual(result.save.inventory.equipped,s.inventory.equipped);
 assert.equal(result.save.stage,s.stage);assert.deepEqual(result.save.genetics,s.genetics);
 assert.equal(s.inventory.items.length,5);
 assert.equal(salvageGearSelection(result.save,["c","r"],catalog).ok,false);
});
test("any equipped item aborts the entire selection, including other dinosaurs' gear",()=>{
 const s=fresh();s.inventory.equipped.raptor={relic:"e"};const before=JSON.stringify(s);
 assert.equal(equippedGearIds(s.inventory).has("e"),true);
 assert.equal(salvageGearSelection(s,["c","e"],catalog).ok,false);
 assert.equal(salvageGearSelection(s,["worn"],catalog).ok,false);assert.equal(JSON.stringify(s),before);
});
test("duplicates never multiply a reward; unknown or removed items abort atomically",()=>{
 const s=fresh(),q=salvageGearSelection(s,["c","c"],catalog);
 assert.equal(q.ok,true);assert.equal(q.count,1);assert.deepEqual(q.reward,{bones:45,stones:2});
 assert.equal(salvageGearSelection(s,["c","missing"],catalog).ok,false);
 assert.equal(salvageGearSelection(s,[],catalog).ok,false);
 assert.equal(salvageGearSelection(s,[null],catalog).ok,false);
 assert.equal(salvageGearSelection(s,{},catalog).ok,false);
});
test("legendary count and all upgraded-item returns are exact",()=>{
 const q=quoteGearSalvage(fresh(),["e","l"],catalog);
 assert.equal(q.legendary,1);assert.deepEqual(q.reward,{bones:2250,stones:57});
 assert.deepEqual(salvageValue({level:10},catalog[3]),{bones:1750,stones:43});
 assert.equal(salvageValue({level:11},catalog[3]),null);
 assert.equal(salvageValue({level:1.5},catalog[3]),null);
 assert.equal(salvageValue({level:1},{rarity:"Unknown"}),null);
});
test("confirmation revalidates latest inventory and stops recently equipped selections",()=>{
 const s=fresh(),q=quoteGearSalvage(s,["c","r"],catalog);assert.equal(q.ok,true);
 const changed={...s,inventory:{...s.inventory,equipped:{...s.inventory.equipped,tri:{hide:"r"}}}};
 assert.equal(salvageGearSelection(changed,q.ids,catalog).ok,false);
 assert.equal(changed.bones,1000);assert.equal(changed.inventory.items.length,5);
});
test("corrupt balances or duplicate inventory IDs do not remove gear",()=>{
 const s=fresh();assert.equal(salvageGearSelection({...s,bones:Infinity},["c"],catalog).ok,false);
 assert.equal(salvageGearSelection({...s,idle:{stones:NaN}},["c"],catalog).ok,false);
 const duplicate={...s,inventory:{...s.inventory,items:[...s.inventory.items,s.inventory.items[1]]}};
 assert.equal(salvageGearSelection(duplicate,["c"],catalog).ok,false);
});
test("a full inventory can be cleared without touching loadouts and survives serialization",()=>{
 const s=fresh();s.inventory.items=[s.inventory.items[0],...Array.from({length:119},(_,i)=>({uid:"extra-"+i,baseId:"common",level:1}))];
 const ids=s.inventory.items.slice(1).map(x=>x.uid),result=salvageGearSelection(s,ids,catalog);
 assert.equal(result.count,119);assert.equal(result.save.inventory.items.length,1);
 assert.equal(result.save.inventory.equipped.rex.fang,"worn");
 const reloaded=JSON.parse(JSON.stringify(result.save));
 assert.equal(salvageGearSelection(reloaded,ids,catalog).ok,false);
 assert.equal(reloaded.bones,1000+119*45);
});

// The existing App callback calls this export for both single and bulk actions.
import {salvageGear,inventoryFresh,EQUIPMENT,normalizeInventory} from "../src/equipment.js";
test("existing salvage entry point supports one UID and atomic bulk with live catalogue",()=>{
 const inv=inventoryFresh();inv.items.push({uid:"new-a",baseId:"bone-claws",level:1},{uid:"new-b",baseId:"serrated-blade",level:3});
 const s={bones:50,idle:{stones:0},inventory:inv};
 assert.equal(salvageGear(s,"starter-weapon").ok,false);
 const one=salvageGear(s,"new-a");assert.equal(one.ok,true);assert.equal(one.save.bones,95);
 const bulk=salvageGear(s,["new-a","new-b"]);assert.equal(bulk.ok,true);assert.equal(bulk.count,2);
 assert.equal(bulk.save.bones,345);assert.equal(bulk.save.idle.stones,11);
 assert.equal(bulk.save.inventory.items.length,3);
 const normalized=normalizeInventory(JSON.parse(JSON.stringify(bulk.save.inventory)),["rex","tri","raptor"]);
 assert.equal(normalized.items.length,3);assert.deepEqual(normalized.equipped,inv.equipped);
 assert.equal(salvageGear(bulk.save,["new-a","new-b"]).ok,false);
});
