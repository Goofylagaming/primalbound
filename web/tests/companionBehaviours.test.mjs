import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters,species} from '../src/game.js';
import {savedBehaviour} from '../src/behaviourState.js';
import {reviewBehaviour,applyBehaviour,behaviourHealingTarget,behaviourOf} from '../src/companionBehaviours.js';
import {companionRecordAction} from '../src/companionRecordActions.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {companionCardStats} from '../src/sanctuaryView.js';
import {breedEgg,hatchEgg} from '../src/breeding.js';
import {trainingStateKey,prepareTraining} from '../src/trainingGrounds.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=1793070000000;
const change=(save,id,choice,context={})=>applyBehaviour(save,reviewBehaviour(save,id,choice,context),context);
test('behaviours are free individual choices and preserve base stats, Bonds and every unrelated field',()=>{
 const s=newSave(now),before=JSON.stringify(s),result=change(s,'rex','bold');assert.equal(result.ok,true,result.reason);assert.equal(JSON.stringify(s),before);const expected=structuredClone(s);expected.dinos.find(d=>d.id==='rex').behaviour='bold';assert.deepEqual(result.save,expected);assert.deepEqual(companionCardStats(result.save.dinos[0],s.inventory),companionCardStats(s.dinos[0],s.inventory));assert.equal(behaviourOf(result.save.dinos[1]),'instinctive');assert.deepEqual(change(result.save,'rex','instinctive').save,s);
});
test('unsupported, stale and mismatched reviews reject without changing progress',()=>{
 const s=newSave(now);for(const [id,value] of [['spino','bold'],['ghost','bold'],['rex','invalid'],['rex','instinctive']])assert.equal(reviewBehaviour(s,id,value).ok,false);
 const quote=reviewBehaviour(s,'rex','bold'),changed=change(s,'rex','watchful').save;assert.equal(applyBehaviour(changed,quote).ok,false);const forged=structuredClone(quote);forged.review.before='watchful';assert.equal(applyBehaviour(s,forged).ok,false);
 let calls=0;const result=companionRecordAction({action:{type:'behaviour',id:'tri',planned:quote},readSave:()=>s,setSave:()=>calls++});assert.equal(result.ok,false);assert.equal(calls,0);
});
test('battle, preparation and original held assignments block both review and final application',()=>{
 const s=newSave(now),quote=reviewBehaviour(s,'rex','bold');for(const context of [{battleActive:true},{battlePreparing:true}]){assert.equal(reviewBehaviour(s,'rex','bold',context).ok,false);assert.equal(applyBehaviour(s,quote,context).ok,false);}
 for(const held of [{missions:{active:[{members:['rex']}]}},{operations:{active:{crew:['rex']}}},{dungeons:{active:{crew:['rex']}}},{ancientHunts:{active:{snapshot:{crew:['rex']}}}}]){const current={...s,...held};assert.equal(reviewBehaviour(current,'rex','bold').ok,false);assert.equal(applyBehaviour(current,quote).ok,false);assert.equal(reviewBehaviour(current,'tri','bold').ok,true);}
 let saved=s,context={};companionRecordAction({action:{type:'behaviour',id:'rex',planned:quote},readSave:()=>saved,readContext:()=>context,setSave:fn=>{context={battlePreparing:true};saved=fn(saved);}});assert.equal(saved,s);
});
test('natural and bred behaviours restore exactly, reject malformed values and are not inherited',()=>{
 let s=change(newSave(now),'rex','bold').save;s.dinos=s.dinos.map(d=>({...d,level:100}));s.bones=10000;s.idle.herbs=100;const bred=breedEgg(s,'rex','raptor',species,now,()=>.3);assert.equal(bred.ok,true,bred.reason);const egg=bred.save.hatchery.eggs[0],hatched=hatchEgg(bred.save,egg.id,species,egg.readyAt);assert.equal(hatched.ok,true);const child=hatched.save.dinos.find(d=>d.id.startsWith('bred-'));assert.equal(behaviourOf(child),'instinctive');s=change(hatched.save,child.id,'nurturing').save;const loaded=restore(s,now);assert.equal(loaded.dinos.find(d=>d.id==='rex').behaviour,'bold');assert.equal(loaded.dinos.find(d=>d.id===child.id).behaviour,'nurturing');assert.equal(validateCloudSave(s),null);
 for(const invalid of ['unknown',7,null,{}]){const bad=structuredClone(s);bad.dinos[0].behaviour=invalid;assert.throws(()=>restore(bad,now));assert.ok(validateCloudSave(bad));}assert.deepEqual(savedBehaviour({}),{});
});
test('tradeoffs alter actual attacks and normal incoming hits, preserving baseline unit statistics',()=>{
 const s=newSave(now),e=encounters[0],base=createBattle(e,[s.dinos[0]],s);base.enemyHP=base.enemyMax=1e8;base.units[0].hp=base.units[0].max=100000;base.heroHP=base.heroMax=100000;
 const normal=advanceBattle(base,e,()=>.5),bold=advanceBattle({...base,units:base.units.map(u=>({...u,behaviour:'bold'}))},e,()=>.5),watchful=advanceBattle({...base,units:base.units.map(u=>({...u,behaviour:'watchful'}))},e,()=>.5);
 assert.ok(bold.last.damage>normal.last.damage);assert.ok(watchful.last.damage<normal.last.damage);assert.ok(bold.last.reply>=normal.last.reply);assert.ok(watchful.last.reply<=normal.last.reply);assert.equal(bold.units[0].attack,normal.units[0].attack);assert.equal(bold.units[0].max,normal.units[0].max);
});
test('Nurturing changes an existing heal target with unchanged nominal healing and no revival of downed allies',()=>{
 const units=[{id:'small',hp:40,max:100},{id:'large',hp:300,max:500},{id:'downed',hp:0,max:1000}];assert.equal(behaviourHealingTarget({},units).id,'small');assert.equal(behaviourHealingTarget({behaviour:'nurturing'},units).id,'large');
 const s=newSave(now),e=encounters[0],b=createBattle(e,s.dinos.filter(d=>d.owned),s);b.enemyHP=b.enemyMax=1e8;b.units=b.units.map((u,i)=>({...u,skill:i===0?'heal':'',attack:1,hp:i===1?40:i===2?300:100,max:i===1?100:i===2?500:100}));b.heroHP=440;b.heroMax=700;b.turn=2;const old=advanceBattle(b,e,()=>.5),next=advanceBattle({...b,units:b.units.map((u,i)=>({...u,...(!i?{behaviour:'nurturing'}:{})}))},e,()=>.5);assert.equal(next.last.heal,old.last.heal);assert.ok(next.feed.some(x=>x.includes('healed Swift')));assert.ok(old.feed.some(x=>x.includes('healed Thorne')));
});
test('practice fingerprints and actual prepared units reflect the selected individual behaviour',()=>{
 const s=newSave(now),changed=change(s,'rex','watchful').save;assert.notEqual(trainingStateKey(s),trainingStateKey(changed));const prepared=prepareTraining(changed,1);assert.equal(prepared.ok,true);assert.equal(prepared.packs[0].initial.units[0].behaviour,'watchful');const legacy={...s,version:24};assert.ok(restore(legacy,now).dinos.every(d=>!Object.hasOwn(d,'behaviour')));
});
