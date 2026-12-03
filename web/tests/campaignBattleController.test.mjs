import test from 'node:test';
import assert from 'node:assert/strict';
import {newSave} from '../src/game.js';
import * as engine from '../src/combatV2.js';
import {launchCampaignBattle} from '../src/campaignBattleController.js';
const now=Date.UTC(2026,10,9);
function setup(){
 let save={...newSave(now),stage:2,autoMode:'continuous'},combat={index:1,ended:true,victory:true,autoNext:2,journeyCount:1,units:save.active.map(id=>({id,hp:100,max:100}))};
 const source=combat,lock={current:false},messages=[],prepared=[];let paused=true;
 const props={index:2,autoFromVictory:source,battleStartLock:lock,readSave:()=>save,readCombat:()=>combat,setBattlePreparing:v=>prepared.push(v),loadActionModule:async()=>true,loadCombatEngine:async()=>engine,setCombat:f=>combat=typeof f==='function'?f(combat):f,setPaused:v=>paused=v,showMessage:v=>messages.push(v)};
 return {props,source,get save(){return save;},set save(s){save=s;},get combat(){return combat;},set combat(c){combat=c;},lock,messages,prepared,get paused(){return paused;}};
}
test('automatic launch uses the latest rewarded save and increments only the transient Journey counter',async()=>{
 const s=setup(),before=JSON.stringify(s.save);assert.equal(await launchCampaignBattle(s.props),true);assert.equal(s.combat.index,2);assert.equal(s.combat.journeyCount,2);assert.equal(s.paused,false);assert.equal(s.lock.current,false);assert.deepEqual(s.prepared,[true,false]);assert.equal(JSON.stringify(s.save),before);
});
for(const [name,edit] of [
 ['disabled',s=>s.save={...s.save,autoAdvance:false}],
 ['run limit',s=>s.save={...s.save,journeyRunLimit:1}],
 ['target',s=>s.save={...s.save,journeyStopStage:1}],
 ['crew',s=>s.save={...s.save,active:['tri'],formation:['tri']}],
 ['offline',s=>s.save={...s.save,offlineJourney:{at:now}}],
 ['frontier',s=>s.save={...s.save,stage:1}]
])test('late '+name+' during lazy loading cancels the next fight',async()=>{
 const s=setup();s.props.loadCombatEngine=async()=>{edit(s);return engine;};assert.equal(await launchCampaignBattle(s.props),false);assert.equal(s.combat.index,1);assert.equal(s.lock.current,false);assert.ok(s.messages.length);
});
test('a replaced battle during loading is never overwritten',async()=>{
 const s=setup(),replacement={index:77};s.props.loadCombatEngine=async()=>{s.combat=replacement;return engine;};assert.equal(await launchCampaignBattle(s.props),false);assert.equal(s.combat,replacement);
});
test('a stop immediately before the React updater commits is respected',async()=>{
 const s=setup(),stopped={...s.source,autoNext:null};s.props.setCombat=fn=>{s.combat=fn(stopped);};assert.equal(await launchCampaignBattle(s.props),false);assert.equal(s.combat,stopped);assert.equal(s.paused,true);
});
test('trail chaining ignores the auto-advance gate and carries the run',async()=>{
 const s=setup(),run={start:1,blockStart:1,blockEnd:10,entries:[{global:1,bones:4,essence:0,shards:0,dna:0,loot:[]}]};
 const current={...s.source,blockChain:true,campaignRun:run};
 s.combat=current;s.props.autoFromVictory=current;s.save={...s.save,autoAdvance:false};
 assert.equal(await launchCampaignBattle(s.props),true);
 assert.equal(s.combat.index,2);assert.equal(s.combat.journeyCount,2);assert.equal(s.combat.campaignRun,run);assert.equal(s.messages.length,0);
});
test('manual restart resets the session count but cannot bypass the frontier',async()=>{
 const s=setup();s.props.autoFromVictory=false;assert.equal(await launchCampaignBattle(s.props),true);assert.equal(s.combat.journeyCount,1);
 const t=setup();t.props.index=3;t.props.autoFromVictory=false;assert.equal(await launchCampaignBattle(t.props),false);
});
test('module failure releases the start lock without success or save writes',async()=>{
 const s=setup(),before=JSON.stringify(s.save);s.props.loadCombatEngine=async()=>{throw Error('test download failure');};assert.equal(await launchCampaignBattle(s.props),false);assert.equal(s.lock.current,false);assert.equal(s.combat,s.source);assert.equal(JSON.stringify(s.save),before);assert.match(s.messages[0],/download/);
});
test('duplicate concurrent launch cannot start a second battle',async()=>{
 const s=setup();let release;const gate=new Promise(r=>release=r);s.props.loadCombatEngine=async()=>{await gate;return engine;};const first=launchCampaignBattle(s.props);assert.equal(await launchCampaignBattle(s.props),false);release();assert.equal(await first,true);
});
