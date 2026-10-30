import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,species,recruitCost} from '../src/game.js';
import {quoteRecruitment,recruitDinosaur,requestRecruitment} from '../src/recruitment.js';

const original=newSave(1000);
const targets=species.filter(s=>s.group!=='Hybrids'&&!original.dinos.find(d=>d.id===s.id).owned);
const target=targets[0],cost=recruitCost(target);
const fixture=()=>({...newSave(1000),stage:target.unlock,bones:cost});
function controller(initial){let state=initial;const messages=[],labs=[];
 return {get state(){return state;},messages,labs,request:id=>requestRecruitment({id,commit:apply=>{const result=apply(state);if(result.ok)state=result.save;return result;},showMessage:m=>messages.push(m),openLab:()=>labs.push(true)})};
}

test('recruitment preserves prices, inclusive unlock and individual record identity',()=>{
 const save=fixture(),before=structuredClone(save),record=save.dinos.find(d=>d.id===target.id);
 record.name='Preserved name';record.customHistory={kept:true};before.dinos=structuredClone(save.dinos);
 const quote=quoteRecruitment(save,target.id),result=recruitDinosaur(save,target.id);
 assert.equal(quote.cost,recruitCost(target));assert.equal(result.ok,true);assert.equal(result.save.bones,0);
 assert.deepEqual(save,before);
 assert.deepEqual(result.save.dinos.find(d=>d.id===target.id),{...record,owned:true});
 assert.equal(result.save.inventory,save.inventory);assert.equal(result.save.formation,save.formation);assert.equal(result.save.stage,save.stage);
});

test('same-species queued requests charge once and report the actual committed outcome',()=>{
 const run=controller(fixture());
 assert.equal(run.request(target.id),true);assert.equal(run.request(target.id),false);
 assert.equal(run.state.bones,0);assert.equal(run.messages.length,2);
 assert.match(run.messages[0],/recruited!/);assert.match(run.messages[1],/already recruited/);
});

test('different queued recruitments cannot overspend a balance affordable to either alone',()=>{
 const a=targets[0],b=targets[1],funds=Math.max(recruitCost(a),recruitCost(b));
 assert.ok(funds<recruitCost(a)+recruitCost(b));
 const run=controller({...newSave(1000),stage:Math.max(a.unlock,b.unlock),bones:funds});
 assert.equal(run.request(a.id),true);const after=run.state;
 assert.equal(run.request(b.id),false);assert.equal(run.state,after);
 assert.equal(run.state.bones,funds-recruitCost(a));assert.ok(run.state.bones>=0);
 assert.equal(run.state.dinos.find(d=>d.id===b.id).owned,false);
 const funded=controller({...newSave(1000),stage:Math.max(a.unlock,b.unlock),bones:recruitCost(a)+recruitCost(b)});
 assert.equal(funded.request(a.id),true);assert.equal(funded.request(b.id),true);assert.equal(funded.state.bones,0);
});

test('a valid earlier quote cannot bypass newer funds, ownership or frontier',()=>{
 const gated=targets.find(s=>s.unlock>1),save={...newSave(1000),stage:gated.unlock,bones:recruitCost(gated)};
 assert.equal(quoteRecruitment(save,gated.id).ok,true);
 assert.equal(recruitDinosaur({...save,bones:0},gated.id).code,'funds');
 assert.equal(recruitDinosaur({...save,stage:gated.unlock-1},gated.id).code,'locked');
 const first=recruitDinosaur(save,gated.id);assert.equal(recruitDinosaur(first.save,gated.id).code,'owned');
});

test('hybrids retain their Laboratory route without a recruitment charge',()=>{
 const hybrid=species.find(s=>s.group==='Hybrids'),messages=[];let commits=0,labs=0;
 assert.equal(requestRecruitment({id:hybrid.id,commit:()=>{commits++;},showMessage:m=>messages.push(m),openLab:()=>labs++}),false);
 assert.equal(commits,0);assert.equal(labs,1);assert.match(messages[0],/DNA Laboratory/);
 assert.equal(recruitDinosaur(fixture(),hybrid.id).code,'hybrid');
});

test('unknown, missing, already owned and malformed balances are rejected without mutation',()=>{
 const save=fixture(),before=structuredClone(save);
 assert.equal(recruitDinosaur(save,'unknown-species').code,'unknown');
 assert.equal(recruitDinosaur({...save,dinos:[]},target.id).code,'missing');
 assert.equal(recruitDinosaur(save,'rex').code,'owned');
 for(const bones of [-1,NaN,Infinity,'1000000',Number.MAX_SAFE_INTEGER+1])assert.equal(recruitDinosaur({...save,bones},target.id).code,'balance');
 assert.deepEqual(save,before);
});

test('existing finite fractional Bones remain usable without changing their remainder',()=>{
 const result=recruitDinosaur({...fixture(),bones:cost+0.5},target.id);
 assert.equal(result.ok,true);assert.equal(result.save.bones,0.5);
});
