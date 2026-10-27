import assert from 'node:assert/strict';
import {identityCapacityFixture} from './lib/identity-capacity.mjs';
import {packChronicle,unpackChronicle,packArchive,unpackArchive} from './lib/chronicle-capacity-codec.mjs';
import {operationReview,dispatchOperation} from '../src/expeditionOperations.js';
import {biomes,encounters} from '../src/game.js';
import {validateCloudSave,MAX_SAVE_BYTES} from '../../server/account-core.mjs';
import {quoteMission,dispatchMission} from '../src/sanctuaryMissions.js';
import {species} from '../src/game.js';
import {startCrafting} from '../src/crafting.js';
import {xpForLevel} from '../src/campSkills.js';
import {reviewDungeonRun,beginDungeonRun} from '../src/dungeonRuns.js';
import {DUNGEONS} from '../src/dungeonCatalog.js';
import {reviewAncientHunt,beginAncientHunt} from '../src/ancientHunts.js';
const bytes=value=>Buffer.byteLength(JSON.stringify(value));
const {loaded}=identityCapacityFixture();assert.equal(bytes(loaded),232834);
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
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function addDenseBonds(save){const copy=structuredClone(save),members=copy.dinos.filter(d=>d.owned).map(d=>d.id);copy.packBonds={version:1,members,pairs:Array.from({length:members.length*(members.length-1)/2},(_,i)=>alphabet[i%64]).join('')};return copy;}
const rows=[];
for(const [scope,save] of [['ledger/archive/gear',loaded],['maximum Unicode names',named],['names plus actual five-node held route',held],['three reserve missions, three work orders, operation, dungeon and Ancient held together',stacked]]){
 const bonded=addDenseBonds(save),compact=packArchive(packChronicle(bonded));assert.deepEqual(unpackChronicle(unpackArchive(compact)),bonded);assert.deepEqual(compact.dinos,bonded.dinos);assert.deepEqual(compact.operations,bonded.operations);if(bytes(bonded)>MAX_SAVE_BYTES)assert.ok(validateCloudSave(unpackChronicle(unpackArchive(compact))));else assert.equal(validateCloudSave(unpackChronicle(unpackArchive(compact))),null);
 rows.push({scope,current:bytes(save),withDenseBonds:bytes(bonded),compactPrototype:bytes(compact),remaining:MAX_SAVE_BYTES-bytes(compact)});
}
console.log(JSON.stringify({limit:MAX_SAVE_BYTES,rows,productionCodecImplemented:false,bondsImplemented:false},null,2));
