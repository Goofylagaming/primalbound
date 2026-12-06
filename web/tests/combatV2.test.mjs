import test from "node:test";
import assert from "node:assert/strict";
import {encounters,newSave} from "../src/game.js";
import {createBattle,advanceBattle,packSynergies,formationPositionBonus,formationSynergyFor} from "../src/combatV2.js";
const half=()=>0.5;
const prep=()=>{const save=newSave(1000);return {save,party:save.dinos.filter(d=>save.active.includes(d.id))};};
test("Armour Break opens two rounds of extra strike damage without amplifying status ticks",()=>{
 const {save,party}=prep(),encounter=encounters[0];
 const battle=createBattle(encounter,party,save);
 battle.units=[{...battle.units[0],attack:30,skill:"armorBreak"}];
 const applied=advanceBattle(battle,encounter,half);
 assert.equal(applied.vulnerableRounds,2);
 let next={...applied,units:applied.units.map(unit=>({...unit,skill:""})),enemyStatuses:{Bleed:{damage:9,rounds:3}}};
 for(const remaining of [1,0]){
  const normal=advanceBattle({...next,vulnerableRounds:0},encounter,half);
  next=advanceBattle(next,encounter,half);
  assert.equal(next.vulnerableRounds,remaining);
  assert.ok(next.last.attacks[0].damage>normal.last.attacks[0].damage);
  assert.equal(next.last.damage-next.last.attacks[0].damage,3);
 }
});
test("enemy weakness and resistance modify the matching timed damage budget",()=>{
 const {save,party}=prep(),encounter={...encounters[0],mutation:{special:"venom-flood",name:"Venom Guardian"}};
 const battle=createBattle(encounter,party,save);
 battle.units=battle.units.slice(0,2).map((unit,index)=>({...unit,attack:1,skill:index?"venom":"bleed"}));
 const next=advanceBattle(battle,encounter,half);
 assert.deepEqual(next.enemyStatuses,{Bleed:{damage:12,rounds:3},Poison:{damage:6,rounds:3}});
});
test("Bleed and Poison tick on later rounds and expire independently without mutating the prior battle",()=>{
 const {save,party}=prep(),encounter=encounters[0];
 const battle=createBattle(encounter,party,save);
 battle.units=battle.units.slice(0,2).map((unit,index)=>({...unit,attack:1,skill:index?"venom":"bleed"}));
 let next=advanceBattle(battle,encounter,half);
 assert.deepEqual(next.enemyStatuses,{Bleed:{damage:8,rounds:3},Poison:{damage:11,rounds:3}});
 const applied=next.enemyStatuses;
 next={...next,units:next.units.map(unit=>({...unit,skill:""}))};
 for(const [rounds,damage] of [[2,7],[1,7],[0,5]]){
  const before=next.enemyHP;
  next=advanceBattle(next,encounter,half);
  assert.equal(before-next.enemyHP,damage+2);
  assert.equal(next.enemyStatuses.Bleed?.rounds??0,rounds);
  assert.equal(next.enemyStatuses.Poison?.rounds??0,rounds);
 }
 assert.deepEqual(applied,{Bleed:{damage:8,rounds:3},Poison:{damage:11,rounds:3}});
});
test("combat initializes distinct health pools, frozen attack, team synergies without modifying save",()=>{
 const {save,party}=prep(),before=JSON.stringify(save);
 const battle=createBattle(encounters[0],party,save);
 assert.equal(battle.units.length,3);
 assert.equal(battle.units.reduce((n,u)=>n+u.hp,0),battle.heroHP);
 assert.ok(battle.units.every(u=>u.attack>0&&u.max===u.hp));
 assert.ok(battle.synergies.some(s=>s.id==="frontline"));
 assert.ok(battle.synergies.some(s=>s.id==="pack"));
 assert.deepEqual(battle.units.map(u=>u.position),["frontline","centre","rear"]);
 assert.equal(JSON.stringify(save),before);
});
test("formation position bonuses and the one-per-team role synergy are bounded and explicit",()=>{
 assert.equal(formationPositionBonus("Tank","frontline").incoming,.06);
 assert.equal(formationPositionBonus("Hunter","rear").woundedAttack,.10);
 assert.equal(formationPositionBonus("Support","frontline"),null);
 const units=[{position:"frontline",role:"Guardian"},{position:"centre",role:"Scout"},{position:"rear",role:"Hunter"}];
 assert.equal(formationSynergyFor(units).id,"guarded-hunt");
 assert.equal(formationSynergyFor([{position:"frontline",role:"Brawler"},{position:"centre",role:"Support"}]).attack,.04);
});
test("reordered party assigns bonuses by formation position and retains frozen positions during combat",()=>{
 const {save}=prep(),party=["tri","rex","raptor"].map(id=>save.dinos.find(d=>d.id===id));
 const battle=createBattle(encounters[0],party,save);
 assert.deepEqual(battle.units.map(u=>[u.id,u.position]),[["tri","frontline"],["rex","centre"],["raptor","rear"]]);
 const turn=advanceBattle(battle,encounters[0],half);
 assert.deepEqual(turn.units.map(u=>u.position),["frontline","centre","rear"]);
});
test("frontline guards draw normal attacks and Scouts reveal boss signatures two rounds early",()=>{
 const {save}=prep(),tri=save.dinos.find(d=>d.id==="tri"),rex=save.dinos.find(d=>d.id==="rex"),raptor=save.dinos.find(d=>d.id==="raptor");
 const guardBattle=createBattle(encounters[0],[tri,rex,raptor],save),guardTurn=advanceBattle(guardBattle,encounters[0],()=>.5);
 assert.equal(guardTurn.last.targetId,"tri");
 const encounter=encounters[49],ptera={...save.dinos.find(d=>d.id==="ptera"),owned:true};
 const scoutBattle=createBattle(encounter,[rex,ptera,tri],save),plainBattle=createBattle(encounter,[rex,tri,raptor],save);
 let scoutWarning=advanceBattle({...scoutBattle,enemyHP:100000,enemyMax:100000},encounter,half);
 scoutWarning=advanceBattle(scoutWarning,encounter,half);
 let ordinaryWarning=advanceBattle({...plainBattle,enemyHP:100000,enemyMax:100000},encounter,half);
 ordinaryWarning=advanceBattle(ordinaryWarning,encounter,half);
 assert.equal(scoutWarning.telegraph,true);assert.equal(scoutWarning.telegraphLead,2);
 assert.match(scoutWarning.feed.at(-1),/incoming in 2 rounds/);
 assert.equal(scoutWarning.signatureForecast.rounds,2);
 const finalWarning=advanceBattle(scoutWarning,encounter,half);
 assert.equal(finalWarning.telegraph,false);
 assert.equal(finalWarning.signatureForecast.rounds,1);
 assert.equal(finalWarning.signatureForecast.label,scoutWarning.telegraphLabel);
 assert.equal(advanceBattle(finalWarning,encounter,half).signatureForecast,null);
 assert.equal(ordinaryWarning.telegraph,false);
});
test("every living dinosaur attacks individually; enemy targets one dinosaur",()=>{
 const {save,party}=prep();
 const battle=createBattle(encounters[0],party,save);
 const after=advanceBattle(battle,encounters[0],half);
 assert.equal(after.turn,1);
 assert.equal(after.last.attacks.length,3);
 assert.equal(after.last.damage,after.last.attacks.reduce((n,a)=>n+a.damage,0));
 assert.ok(after.last.targetId);
 assert.equal(after.units.filter(u=>u.hp< u.max).length,1);
 assert.ok(after.feed.some(x=>x.includes("strikes")||x.includes("used")));
 assert.equal(battle.turn,0);
});
test("elites warn before their single-target lunge and bosses enrage below 40 percent",()=>{
 const {save,party}=prep(),encounter={...encounters[9],power:70};
 let battle=createBattle(encounter,party,save);
 battle={...battle,enemyHP:9000,enemyMax:9000};
 battle=advanceBattle(battle,encounter,half);
 battle=advanceBattle(battle,encounter,half);
 assert.equal(battle.telegraph,true);
 assert.match(battle.telegraphLabel,/FERAL LUNGE/);
 assert.ok(battle.feed.some(x=>x.includes("FERAL LUNGE incoming")));
 battle=advanceBattle(battle,encounter,half);
 assert.equal(battle.last.mechanicAbility,"Feral Lunge");
 assert.equal(battle.last.aoe,false);
 assert.ok(battle.last.targetId);
 assert.ok(battle.heroHP>0);
 const enraged=advanceBattle({...battle,enemyHP:3600,enemyMax:10000},encounter,half);
 assert.equal(enraged.bossPhase,"ENRAGED");
 assert.ok(enraged.last.phase==="ENRAGED");
});
test("team formation permits stun ability, individual heals, and defeat without rewards",()=>{
 const {save}=prep();
 const stego={...save.dinos.find(d=>d.id==="stego"),owned:true};
 let combat=createBattle({...encounters[0],power:1},[stego],save);
 combat={...combat,enemyHP:10000,enemyMax:10000};
 for(let i=0;i<4;i++)combat=advanceBattle(combat,{...encounters[0],power:1},half);
 assert.ok(combat.feed.some(x=>x.includes("stunned")));
 const weak=prep();
 let boss=createBattle(encounters[999],weak.party,weak.save);
 let count=0;
 while(!boss.ended&&count++<90)boss=advanceBattle(boss,encounters[999],half);
 assert.ok(boss.ended);
 assert.equal(boss.victory,false);
 assert.equal(boss.heroHP,0);
});
test("combat finalizes victory once and cannot resolve again after conclusion",()=>{
 const {save,party}=prep(),e={...encounters[0],power:0.1};
 let combat=createBattle(e,party,save);
 combat={...combat,enemyHP:1,enemyMax:10};
 const last=advanceBattle(combat,e,half);
 assert.equal(last.ended,true);
 assert.equal(last.victory,true);
 assert.equal(advanceBattle(last,e,half),last);
});
