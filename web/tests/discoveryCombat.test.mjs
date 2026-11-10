import test from 'node:test';
import assert from 'node:assert/strict';
import {explorationCalendar,discoveryAt,DISCOVERY_EPOCH,DISCOVERY_WINDOW} from '../src/explorationCatalog.js';
import {reviewExploration,applyExploration} from '../src/explorationActions.js';
import {startOperationNode,resolveOperationNode,extractOperation} from '../src/expeditionOperations.js';
import {createBattle,advanceBattle} from '../src/combatV2.js';
import {preparedBalanceSave,campaignPreparation} from '../scripts/lib/endgame-balance.mjs';
for(let kind=0;kind<3;kind++)test('actual combat and extraction for discovery kind '+kind,()=>{
 let slot=100;while(discoveryAt(slot,0).kind!==kind)slot++;
 const c=explorationCalendar(DISCOVERY_EPOCH+slot*DISCOVERY_WINDOW+1000);
 let save=campaignPreparation(preparedBalanceSave({stage:1001,gearLevel:10}));save.idle.herbs=save.idle.stones=100;
 const choice={kind:'dispatch',slot,region:0,crew:save.formation,supply:'none'};
 const dispatched=applyExploration(save,reviewExploration(save,choice,c),c);assert.equal(dispatched.ok,true,dispatched.reason);save=dispatched.save;const before=save.bones,id=save.operations.active.id;
 for(let n=0;n<3;n++){const r=startOperationNode(save,id);assert.equal(r.ok,true,r.reason);let battle=createBattle(r.encounter,r.snapshot.party,r.snapshot.save);while(!battle.ended&&battle.turn<120)battle=advanceBattle(battle,r.encounter,()=>.5);assert.equal(battle.victory,true);const done=resolveOperationNode(r.save,id,battle.victory,n,r.save.operations.active.token);assert.equal(done.ok,true,done.reason);save=done.save;assert.equal(save.bones,before);}
 const out=extractOperation(save,id);assert.equal(out.ok,true,out.reason);assert.equal(out.save.operations.exploration.total,1);assert.equal(out.rewards.fossils,3);assert.equal(extractOperation(out.save,id).ok,false);
});
