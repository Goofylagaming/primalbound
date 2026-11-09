import test from 'node:test';
import assert from 'node:assert/strict';
import {bossPhaseAtHealth} from '../src/bossPhase.js';
import {bossTacticsView} from '../src/bossTactics.js';
import {newSave,encounters} from '../src/game.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
const now=1794200000000;
function oldPhase(boss,pattern,hp,max,previous){const ratio=hp/max;return hp<=0?previous:pattern==='apex'?(ratio<=.25?'ENRAGED':ratio<=.60?'ASCENDED':'NORMAL'):boss&&ratio<=.4?'ENRAGED':'NORMAL';}
for(const pattern of ['apex','lunge','cleave','sunder','faultline'])test(pattern+' phase boundaries match the released engine exactly',()=>{
 for(const hp of [0,1,24.9,25,25.1,39.9,40,40.1,59.9,60,60.1,100])for(const boss of [true,false])assert.equal(bossPhaseAtHealth(boss,pattern,hp,100,'ASCENDED'),oldPhase(boss,pattern,hp,100,'ASCENDED'));
});
for(const stage of [10,50,100,500,1000,1010,1050,1100,1500,2000,10000])test('stage '+stage+' briefing matches actual signature period and phase',()=>{
 const s=newSave(now),e=encounters[stage-1],party=s.dinos.filter(d=>d.owned).map(d=>({...d,atk:1,hp:1e12})),battle=createBattle(e,party,s),before=JSON.stringify(battle),v=bossTacticsView(e,battle);
 assert.equal(v.name,battle.mechanic.name);assert.equal(v.period,battle.mechanic.period);assert.equal(v.roundsUntilSignature,v.period);assert.equal(v.phases.length,battle.mechanic.pattern==='apex'?3:2);assert.equal(JSON.stringify(battle),before);
 let current=battle;
 for(let round=1;round<=v.period;round++){
  const prediction=bossTacticsView(e,current);current=advanceBattle(current,e,()=>.5);
  if(current.last.stunned)continue;
  if(prediction.roundsUntilSignature===1&&current.enemyHP>0)assert.equal(current.last.mechanicAbility,v.name);
 }
});
test('briefings do not invent affinities for ordinary bosses or appear for regular encounters',()=>{
 assert.equal(bossTacticsView(encounters[0]),null);assert.deepEqual(bossTacticsView(encounters[9]).affinities,[]);
 const e={...encounters[99],mutation:{special:'iron-carapace'}};assert.deepEqual(bossTacticsView(e).affinities,[{status:'Bleed',multiplier:.5},{status:'Poison',multiplier:1.5}]);
});
test('completed fights have no upcoming attack and preserve their last recorded phase',()=>{
 const e=encounters[999],v=bossTacticsView(e,{mechanic:e.milestone.mechanic,enemyHP:0,enemyMax:100,turn:9,ended:true,bossPhase:'ENRAGED'});assert.equal(v.roundsUntilSignature,null);assert.equal(v.phase,'ENRAGED');
});
test('explicit live mechanic overrides the campaign rank for special fights',()=>{
 const e=encounters[999],mechanic={name:'Test custom signature',pattern:'cleave',period:3,description:'Custom rules'};const v=bossTacticsView(e,{mechanic,turn:2,enemyHP:40,enemyMax:100});assert.equal(v.name,mechanic.name);assert.equal(v.roundsUntilSignature,1);assert.equal(v.phase,'ENRAGED');assert.equal(v.phases.length,2);
});
