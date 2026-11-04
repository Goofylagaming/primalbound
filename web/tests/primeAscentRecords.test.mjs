import test from 'node:test';import assert from 'node:assert/strict';
import {freshAscentRecords,readAscentRecords,ascentRecordBoard,ascentKey,ASCENT_FAMILIES,ASCENT_RANKS} from '../src/primeAscentRecords.js';
const record=()=>({count:1,bestRounds:6,bestSurvivors:3});
test('legacy records stay empty; original trophies unlock only five first ranks',()=>{
 const state=readAscentRecords(undefined);assert.deepEqual(state,{ok:true,state:freshAscentRecords()});
 for(const frontier of [undefined,0,1,30,32,63,'31'])assert.equal(ascentRecordBoard(undefined,frontier).entries.filter(e=>e.unlocked).length,0);
 const board=ascentRecordBoard(undefined,31).entries;assert.equal(board.length,15);assert.equal(board.filter(e=>e.unlocked).length,5);assert.ok(board.every(e=>e.record===null&&e.entryCost===0));
});
test('serialized earned ranks unlock only their own family and return detached records',()=>{
 const raw=freshAscentRecords(),key=ascentKey(ASCENT_FAMILIES[0],'initiate');raw.clears[key]=record();
 const parsed=readAscentRecords(JSON.parse(JSON.stringify(raw)));assert.deepEqual(parsed.state,raw);
 const board=ascentRecordBoard(raw,31);assert.equal(board.entries.filter(e=>e.unlocked).length,6);assert.equal(board.entries.find(e=>e.rank==='veteran').unlocked,true);
 board.entries[0].record.count=999;assert.equal(raw.clears[key].count,1);assert.equal(ascentKey('unknown','apex'),null);
});
test('invalid, future, gapped or out-of-range records are rejected without changing input',()=>{
 const key=ascentKey(ASCENT_FAMILIES[0],'initiate');
 const cases=[null,[],{}, {version:2,clears:{}},{version:1,clears:{unknown:record()}},...ASCENT_RANKS.slice(1).map(r=>({version:1,clears:{[ascentKey(ASCENT_FAMILIES[0],r)]:record()}}))];
 for(const [field,values] of Object.entries({count:[0,-1,1.2,1000001,'1'],bestRounds:[0,-1,NaN,Infinity],bestSurvivors:[0,4,1.5]}))for(const value of values)cases.push({version:1,clears:{[key]:{...record(),[field]:value}}});
 for(const raw of cases){const before=structuredClone(raw);assert.equal(readAscentRecords(raw).ok,false);assert.equal(ascentRecordBoard(raw,31).ok,false);assert.deepEqual(raw,before);}
});
