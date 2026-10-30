import test from "node:test";import assert from "node:assert/strict";
import {newSave,restore} from "../src/game.js";
import {settleStamina,STAMINA_REGEN_MS} from "../src/progression.js";
import {brewReadyIn,REST_AMOUNT,BREW_AMOUNT} from '../src/staminaRecovery.js';
import {takeCampRest,brewStamina} from '../src/staminaRecoveryActions.js';
const day=Date.UTC(2026,9,21,9);
test("camp rest resets at midnight AEST",()=>{
 const before=Date.UTC(2026,9,24,13,59),after=Date.UTC(2026,9,24,14,1);
 const save={...newSave(before),stamina:{value:10,updatedAt:before}};
 const first=takeCampRest(save,before);assert.equal(first.ok,true);
 assert.equal(takeCampRest({...first.save,stamina:{value:10,updatedAt:after}},after).ok,true);
});
test("daily free rest persists and pays no duplicates",()=>{
 const save={...newSave(day),stamina:{value:10,updatedAt:day}};
 const rest=takeCampRest(save,day);assert.equal(rest.ok,true);assert.equal(rest.gained,REST_AMOUNT);
 assert.equal(rest.save.stamina.value,45);assert.equal(takeCampRest(rest.save,day).ok,false);
 assert.equal(takeCampRest({...rest.save,stamina:{value:15,updatedAt:day+86400000}},day+86400000).ok,true);
 assert.equal(restore(rest.save).recovery.day,"2026-10-21");
});
test("rest respects 100 energy cap and cannot consume while full",()=>{
 const save={...newSave(day),stamina:{value:96,updatedAt:day}};
 assert.equal(takeCampRest(save,day).gained,4);
 assert.equal(takeCampRest(newSave(day),day).ok,false);
});
test("herb tonic spends materials once, has cooldown and keeps regen timer",()=>{
 const now=day+120000;
 const fresh=newSave(day);
 const save={...fresh,bones:1000,idle:{...fresh.idle,herbs:12},stamina:{value:20,updatedAt:day}};
 const result=brewStamina(save,now);assert.equal(result.ok,true);assert.equal(result.gained,BREW_AMOUNT);
 assert.equal(result.save.bones,750);assert.equal(result.save.idle.herbs,4);
 assert.equal(result.save.stamina.updatedAt,now);assert.equal(result.save.stamina.value,46);
 assert.equal(brewReadyIn(result.save,now),1800000);
 assert.equal(brewStamina(result.save,now).ok,false);
 assert.equal(settleStamina(result.save.stamina,day+2*STAMINA_REGEN_MS).value,47);
});
test("full or unaffordable energy does not spend resources",()=>{
 const save={...newSave(day),stamina:{value:40,updatedAt:day}};
 assert.equal(brewStamina(save,day).ok,false);
 const rich={...save,bones:3000,idle:{...save.idle,herbs:100},stamina:{value:100,updatedAt:day}};
 assert.equal(brewStamina(rich,day).ok,false);assert.equal(rich.bones,3000);
 assert.equal(restore({...rich,recovery:{day:"bogus",lastBrew:-1}}).recovery.day,"");
});
