import test from "node:test";
import assert from "node:assert/strict";
import {battleAppearance,battleHeadline,healthPercent} from "../src/battleView.js";

test("every campaign biome has a battle arena palette",()=>{
  const colors=Array.from({length:20},(_,i)=>battleAppearance(i));
  assert.equal(colors.length,20);
  for(const color of colors)for(const field of ["glow","sky","mist"])assert.match(color[field],/^#[0-9a-f]{6}$/i);
  assert.deepEqual(battleAppearance(999),colors[19]);
  assert.deepEqual(battleAppearance(-1),colors[0]);
});
test("health bar clamps negative, over-max, and invalid combat HP",()=>{
 assert.equal(healthPercent(80,100),80);
 assert.equal(healthPercent(-10,100),0);
 assert.equal(healthPercent(999,100),100);
 assert.equal(healthPercent(50,0),0);
 assert.equal(healthPercent(NaN,10),0);
});
test("battle feedback copy reflects resolved combat without influencing damage",()=>{
 assert.match(battleHeadline({damage:65,reply:0,stunned:true,heal:0},{ability:"Hornwall"}),/STUNNED/);
 assert.match(battleHeadline({damage:90,reply:10,stunned:false,heal:6},{ability:"River Mend"}),/RECOVERY/);
 assert.match(battleHeadline({damage:30,reply:0,stunned:false,heal:0}),/CANNOT RETALIATE/);
 assert.match(battleHeadline({damage:30,reply:10,stunned:false,heal:0}),/RETALIATES/);
});
