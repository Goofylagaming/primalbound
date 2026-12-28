import assert from 'node:assert/strict';
import {identityCapacityFixture} from './identity-capacity.mjs';
import {operationReview,dispatchOperation} from '../../src/expeditionOperations.js';
import {biomes,encounters} from '../../src/game.js';
import {quoteMission,dispatchMission} from '../../src/sanctuaryMissions.js';
import {species} from '../../src/game.js';
import {startCrafting} from '../../src/crafting.js';
import {xpForLevel} from '../../src/campSkills.js';
import {reviewDungeonRun,beginDungeonRun} from '../../src/dungeonRuns.js';
import {DUNGEONS} from '../../src/dungeonCatalog.js';
import {reviewAncientHunt,beginAncientHunt} from '../../src/ancientHunts.js';
export function heldIdentityCapacityCases(){
const {loaded}=identityCapacityFixture();assert.equal(Buffer.byteLength(JSON.stringify(loaded)),233136); // Format 30 adds the 103-byte empty Ascent session to the prior fixture.
const named=structuredClone(loaded);named.dinos=named.dinos.map(d=>({...d,name:'龍'.repeat(24)}));
const planned=operationReview(named,{typeId:'ancient-trail',modifierId:'prime-territory',supply:'field',biomeId:biomes.at(-1).id,crew:named.active},{biomes,encounters});assert.equal(planned.ok,true,planned.reason);
const dispatched=dispatchOperation(named,planned,1793133000000);assert.equal(dispatched.ok,true,dispatched.reason);const held=dispatched.save;
// Prepared eligibility/funding is synthetic; every held job is created by its real domain API.
let stacked=structuredClone(held);stacked.missions.completed=1000000;
const reserves=stacked.dinos.filter(d=>d.owned&&!d.id.startsWith('bred-')&&!stacked.active.includes(d.id)).sort((a,b)=>b.id.length-a.id.length).slice(0,6);
for(let i=0;i<3;i++){const crew=reserves.slice(i*2,i*2+2).map(d=>d.id),q=quoteMission(stacked,'prime-frontier',crew,species,1793133000000),r=dispatchMission(stacked,'prime-frontier',crew,q.token,species,1793133000000);assert.equal(r.ok,true,r.reason);stacked=r.save;}
stacked.campSkills.skills.crafting.xp=xpForLevel(30);for(let i=0;i<3;i++){const r=startCrafting(stacked,'field-tonic',10,1793133000000);assert.equal(r.ok,true,r.reason);stacked=r.save;}
const dungeon=reviewDungeonRun(stacked,DUNGEONS.at(-1).id,1793133000000,()=>.3),entered=beginDungeonRun(stacked,dungeon,1793133000000);assert.equal(entered.ok,true,entered.reason);stacked=entered.save;
stacked.ancientHunts.records['riftback-sovereign']={surveyed:true,trails:1,analyzed:true,attempts:0,clears:0};const ancient=reviewAncientHunt(stacked,'riftback-sovereign',1793133000000),begun=beginAncientHunt(stacked,ancient,1793133000000);assert.equal(begun.ok,true,begun.reason);stacked=begun.save;
return {loaded,named,held,stacked};
}
