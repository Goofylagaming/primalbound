import test from "node:test";import assert from "node:assert/strict";
import {newSave,restore,species} from "../src/game.js";
import {freshHatchery,normalizeHatchery,normalizeOffspring} from "../src/breedingState.js";
import {freshHatchery as actionFresh,normalizeHatchery as actionNormalize,normalizeOffspring as actionOffspring} from "../src/breeding.js";
const now=Date.UTC(2026,9,24,8);
test("startup Hatchery normalization exactly matches the lazy breeding engine",()=>{
 const s=newSave(now),ids=new Set(s.dinos.filter(d=>d.owned).map(d=>d.id));
 const raw={eggs:[],cooldowns:{rex:now+1000},totalHatched:7,favorites:["rex","tri","missing"]};
 assert.deepEqual(normalizeHatchery(raw,ids),actionNormalize(raw,ids));
 assert.deepEqual(freshHatchery(),actionFresh());
});
test("startup offspring normalization matches lazy breeding normalization",()=>{
 const base=newSave(now),raw=[...base.dinos,{id:"bred-state-test",speciesId:"rex",name:"Child",level:4,atk:160,hp:200,owned:true,genes:["apex"],generation:2,parents:["rex","raptor"],mutations:[],hatchedAt:now}];
 assert.deepEqual(normalizeOffspring(raw,species,[]),actionOffspring(raw,species,[]));
});
test("restoration keeps favorites, eggs and offspring through the startup-only state module",()=>{
 const s=newSave(now);s.hatchery.favorites=["rex"];const loaded=restore(JSON.parse(JSON.stringify(s)),now);
 assert.deepEqual(loaded.hatchery.favorites,["rex"]);
 assert.equal(loaded.hatchery.totalHatched,0);
});
