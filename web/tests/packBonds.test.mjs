import {sharedVentures,bondRank,strongestPackBond,packBondPairs} from '../src/packBonds.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,restore,encounters,species,biomes} from '../src/game.js';
import {freshPackBonds,normalizePackBonds,creditPackBonds} from '../src/packBondState.js';
import {awardCampaignVictory} from '../src/campaignRewards.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {serializeSave} from '../src/saveEncoding.js';
import {validateCloudSave} from '../../server/account-core.mjs';
const now=1793070000000;
const credit=(s,n=1,crew=['rex','tri','raptor'])=>{for(let i=0;i<n;i++)s=creditPackBonds(s,crew);return s;};
test('legacy saves gain no inferred relationships; pair state is pure, exact and independent of roster order',()=>{
 const old=newSave(now);delete old.packBonds;old.version=23;old.stage=10001;old.wins=50000;
 const bytes=JSON.stringify(old),loaded=restore(old,now);assert.deepEqual(loaded.packBonds,freshPackBonds());assert.equal(JSON.stringify(old),bytes);
 const s=newSave(now),next=credit(s);assert.deepEqual(s.packBonds,freshPackBonds());assert.equal(packBondPairs(next,['rex','tri','raptor']).length,3);assert.ok(packBondPairs(next,['rex','tri','raptor']).every(p=>p.ventures===1));
 assert.deepEqual(normalizePackBonds(next.packBonds,[...next.dinos].reverse()),next.packBonds);assert.equal(sharedVentures(next.packBonds,'tri','rex'),1);assert.equal(sharedVentures(next.packBonds,'rex','rex'),0);
});
test('rank thresholds, strongest-only benefits and saturated counters preserve combat/economy',()=>{
 let s=newSave(now);for(const [n,rank,next] of [[2,0,3],[3,1,10],[9,1,10],[10,2,25],[24,2,25],[25,3,null],[63,3,null],[100,3,null]]){const bonded=credit(s,n),pair=packBondPairs(bonded,s.active)[0];assert.equal(pair.ventures,Math.min(n,63));assert.equal(pair.rank,rank);assert.equal(pair.next,next);assert.equal(strongestPackBond(bonded,s.active)?.rareBonus||0,rank/100);assert.deepEqual({...bonded,packBonds:undefined},{...s,packBonds:undefined});}
 s=credit(s,63);assert.equal(credit(s),s);assert.equal(bondRank(25).name,'Bonded');
 for(const crew of [[],['rex'],['rex','rex'],['rex','spino'],['rex','tri','raptor','spino']])assert.equal(creditPackBonds(s,crew),s);
});
test('strict dimensions, alphabet, IDs and version prevent corrupted data from changing partners',()=>{
 const s=credit(newSave(now),3),valid=s.packBonds;
 for(const raw of [{...valid,version:2},{...valid,members:['rex','rex','raptor']},{...valid,pairs:'AA'},{...valid,pairs:'A=A'},{...valid,members:['rex','ghost','raptor']},{...valid,members:['rex','spino','raptor']}]){assert.throws(()=>normalizePackBonds(raw,s.dinos),/Invalid Pack Bonds/);assert.throws(()=>restore({...s,packBonds:raw},now));}
 assert.deepEqual(restore(JSON.parse(serializeSave(s)),now).packBonds,valid);
});
test('a real first campaign victory credits original participants once; replay, defeat and future stages do not',()=>{
 let s=newSave(now),e=encounters[0],battle=createBattle(e,s.dinos.filter(d=>s.active.includes(d.id)),s);
 for(let i=0;i<200&&!battle.ended;i++)battle=advanceBattle(battle,e,()=>.1);
 assert.equal(battle.victory,true);s=awardCampaignVictory(s,e,battle,[],now);assert.equal(s.stage,2);assert.ok(packBondPairs(s,s.active).every(p=>p.ventures===1));
 const replay=awardCampaignVictory(s,e,battle,[],now);assert.deepEqual(replay.packBonds,s.packBonds);
 assert.equal(awardCampaignVictory(s,encounters[2],{...battle,index:3},[],now),s);assert.equal(awardCampaignVictory(s,e,{...battle,victory:false},[],now),s);
 const changed={...newSave(now),active:['raptor'],formation:['raptor']},result=awardCampaignVictory(changed,e,battle,[],now);assert.equal(sharedVentures(result.packBonds,'rex','tri'),1);
 assert.equal(validateCloudSave(result),null);
});

test('varied relationships retain exact partner attribution across append order and reordered rosters',()=>{
 let s=newSave(now);const ids=['rex','tri','raptor','stego','spino','carno','cerato','deino'],expected=new Map();s.dinos=s.dinos.map(d=>({...d,owned:ids.includes(d.id)}));
 for(let i=0;i<500;i++){
  const crew=[...new Set([ids[i%8],ids[(i*3+1)%8],ids[(i*5+2)%8]])];s=creditPackBonds(s,crew);
  if(crew.length>1)for(let a=0;a<crew.length;a++)for(let b=a+1;b<crew.length;b++){const key=[crew[a],crew[b]].sort().join(':');expected.set(key,Math.min(63,(expected.get(key)||0)+1));}
  if(i%17===0)s={...s,dinos:[...s.dinos].reverse()};
 }
 for(const a of ids)for(const b of ids)assert.equal(sharedVentures(s.packBonds,a,b),a===b?0:expected.get([a,b].sort().join(':'))||0);
 assert.deepEqual(normalizePackBonds(s.packBonds,[...s.dinos].reverse()),s.packBonds);
});
