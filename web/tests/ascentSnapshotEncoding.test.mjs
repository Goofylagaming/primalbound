import test from 'node:test';import assert from 'node:assert/strict';
import {packSnapshot,unpackSnapshot} from '../src/ascentSnapshotEncoding.js';
test('snapshot deltas preserve added, removed, null, array and changed fields without mutating either snapshot',()=>{
 for(let i=0;i<100;i++){
  const base={id:'ascent-1',rng:i,enemy:{hp:100,removed:1},units:[{hp:20,name:'龍',effects:[]},{hp:10}],feed:['entry']};
  const next={...structuredClone(base),rng:i+1,enemy:{hp:i,added:null},units:i%2?[{hp:0,name:'龍',effects:[{turn:i}]}]:[...base.units,{hp:5}],feed:['entry',`round ${i}`]};
  const before=structuredClone({base,next});const encoded=packSnapshot(next,base),decoded=unpackSnapshot(JSON.parse(JSON.stringify(encoded)),base);
  assert.deepEqual(decoded,next);assert.deepEqual({base,next},before);decoded.enemy.hp=-1;assert.deepEqual({base,next},before);
 }
});
test('malformed delta tags, duplicate keys and prototype keys reject',()=>{
 for(const delta of [[9,{}],[0,1],[2,[],[],'extra'],[2,[['x',[1,2]],['x',[1,3]]],[]],[2,[['__proto__',[1,{}]]],[]],[3,{}],[2,[],['missing']]])assert.throws(()=>unpackSnapshot(delta,{x:1}));
 let nested=[0];for(let i=0;i<22;i++)nested=[2,[['x',nested]],[]];let base={};for(let i=0;i<22;i++)base={x:base};assert.throws(()=>unpackSnapshot(nested,base));
});
