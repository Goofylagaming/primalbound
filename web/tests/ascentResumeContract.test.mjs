import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {newSave,encounters} from '../src/game.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';

// Architecture proof using synthetic durable combatants, not earned-balance evidence.
// No campaign persistence or Ascent claim action is enabled by this test.
const engine=new URL('../src/combatV2.js',import.meta.url).href;
const continueSource=`import {advanceBattle} from ${JSON.stringify(engine)};
let input='';for await(const chunk of process.stdin)input+=chunk;
let {battle,encounter,rng,rounds}=JSON.parse(input);
const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
for(let i=0;i<rounds&&!battle.ended;i++)battle=advanceBattle(battle,encounter,random);
process.stdout.write(JSON.stringify({battle,rng}));`;
test('frozen combat and RNG resume identically in a separate process without a live save',()=>{
 const save=newSave(1),party=save.dinos.filter(d=>d.owned),encounter=structuredClone(encounters[49]);
 let initial=createBattle(encounter,party,save);
 initial.units.forEach(u=>{u.hp=100000;u.max=100000;u.attack=50;});
 Object.assign(initial,{heroHP:300000,heroMax:300000,enemyHP:1000000,enemyMax:1000000,enemyPower:100});
 for(const seed of [0,1,4294967295]){
  let rng=seed,battle=structuredClone(initial);const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296;};
  for(let i=0;i<7;i++)battle=advanceBattle(battle,encounter,random);
  assert.equal(battle.ended,false);const checkpoint=JSON.stringify({battle,encounter,rng,rounds:13});
  for(let i=0;i<13&&!battle.ended;i++)battle=advanceBattle(battle,encounter,random);
  const child=spawnSync(process.execPath,['--input-type=module','-e',continueSource],{input:checkpoint,encoding:'utf8',timeout:30000});
  assert.equal(child.status,0,child.stderr);assert.deepEqual(JSON.parse(child.stdout),JSON.parse(JSON.stringify({battle,rng})));
  assert.ok(Buffer.byteLength(checkpoint)<20000,'checkpoint should not copy full campaign inventory');
 }
});
