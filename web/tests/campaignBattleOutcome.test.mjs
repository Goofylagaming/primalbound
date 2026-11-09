import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave,encounters} from '../src/game.js';
import * as gear from '../src/equipment.js';
import * as engine from '../src/combatV2.js';
import {finishCampaignBattle} from '../src/campaignBattleOutcome.js';
const now=1794216600000;
function harness(){let save=newSave(now);save.dinos.forEach(d=>{d.atk=10000;d.hp=10000;});save.autoAdvance=false;const e=encounters[0],combat=engine.createBattle(e,save.active.map(id=>save.dinos.find(d=>d.id===id)),save);let progressed=combat;while(!progressed.ended)progressed=engine.advanceBattle(progressed,e,()=>.5);let current=combat,calls=0;const cleanGear={...gear,rollEncounterLoot:()=>[],firstClearGuardianGear:()=>[]};return {args:{save,e,combat,progressed,packPower:10000,gear:cleanGear,engine,setSave:fn=>{calls++;save=fn(save);},setCombat:next=>current=next,readCombat:()=>current,showMessage:()=>{},now},get:()=>({save,current,calls})};}
test('extracted Normal outcome is identical to the existing campaign reward function',()=>{const h=harness(),a=h.args,expected=gear.awardCampaignVictory(a.save,a.e,a.progressed,[],now);assert.equal(finishCampaignBattle(a),true);assert.deepEqual(h.get().save,expected);assert.equal(h.get().current.ladder,undefined);assert.deepEqual(h.get().current.lootDrops,[]);});
test('outcome cannot pay again after the battle object changes',()=>{const h=harness();finishCampaignBattle(h.args);const paid=h.get().save;assert.equal(finishCampaignBattle(h.args),false);assert.equal(h.get().save,paid);assert.equal(h.get().calls,1);});
for(const kind of ['battle','encounter'])test('normal controller rejects difficulty '+kind,()=>{const h=harness();if(kind==='battle')h.args.combat={...h.args.combat,ladder:{id:'veteran'}};else h.args.e={...h.args.e,difficultyChallenge:{id:'apex'}};assert.equal(finishCampaignBattle(h.args),false);assert.equal(h.get().calls,0);});
test('missing gear module does not give any rewards',()=>{const h=harness();h.args.gear=null;finishCampaignBattle(h.args);assert.equal(h.get().calls,0);assert.equal(h.get().current.autoNext,null);});
test('unfinished or lost battle never enters campaign reward path',()=>{for(const changes of [{ended:false},{victory:false}]){const h=harness();h.args.progressed={...h.args.progressed,...changes};assert.equal(finishCampaignBattle(h.args),false);assert.equal(h.get().calls,0);}});
