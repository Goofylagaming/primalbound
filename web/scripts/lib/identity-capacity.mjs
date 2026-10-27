import assert from 'node:assert/strict';
import {newSave,restore,species} from '../../src/game.js';
import {breedEgg,hatchEgg} from '../../src/breeding.js';
import {recordCompanionDeed,DEED_CAP} from '../../src/companionChronicle.js';
import {REGIONAL_IDS,REGIONAL_STEP_CAP} from '../../src/regionalConditionState.js';
import {FOSSIL_RECOVERY_SPECIES} from '../../src/fossilRecovery.js';
import {EQUIPMENT} from '../../src/equipmentCatalog.js';
/** Bounded identity/gear/archive fixture; not every simultaneous job or arbitrary imported string. */
export function identityCapacityFixture(now=1793070000000){
 let s=newSave(now);s.stage=10001;s.bones=100000;s.idle.herbs=10000;s.idle.stones=10000;s.dinos=s.dinos.map(d=>({...d,level:100,prime:true}));s.dinos=s.dinos.map(d=>({...d,owned:true}));const bred=breedEgg(s,'rex','raptor',species,now,()=>.3),egg=bred.save.hatchery.eggs[0],hatched=hatchEgg(bred.save,egg.id,species,egg.readyAt);assert.equal(hatched.ok,true);s=hatched.save;const template=s.dinos.find(d=>d.id.startsWith('bred-'));s.dinos=s.dinos.filter(d=>!d.id.startsWith('bred-'));
 for(let i=0;i<20;i++)s.dinos.push({...template,id:'bred-'+i.toString(16).padStart(32,'0'),name:'Distinct Companion '+i});
 for(const d of s.dinos){for(const kind of ['campaign','sweeps','missions','routes','dungeons','ancients','trials','frontier','titans'])s=recordCompanionDeed(s,{kind,sourceId:d.id+'-'+kind,target:'A'.repeat(100),crew:[d.id],amount:10,at:now});}
 s.companionChronicle.records=Object.fromEntries(s.dinos.map(d=>[d.id,{since:now,campaign:DEED_CAP,guardians:DEED_CAP,sweeps:DEED_CAP,missions:DEED_CAP,routes:DEED_CAP,dungeons:DEED_CAP,ancients:DEED_CAP,trials:DEED_CAP,frontier:DEED_CAP,titans:DEED_CAP,title:'guardian-veteran',builds:Array.from({length:3},(_,slot)=>({slot,name:'龍'.repeat(24),ranks:[5,5,0]}))}]));
 s.regionalConditions={version:1,steps:Object.fromEntries(REGIONAL_IDS.map(id=>[id,REGIONAL_STEP_CAP]))};
 s.regionalResearch={version:1,records:Object.fromEntries(REGIONAL_IDS.map(id=>[id,{points:1000000,returns:1000000,survey:true,recover:true,outlooks:15,projects:3,lastOperation:999999999}]))};
 s.fieldOpportunities={version:1,steps:Object.fromEntries(REGIONAL_IDS.map(id=>[id,1000000]))};
 s.trophyHall={display:Array.from({length:6},(_,i)=>'unknown:'+String(i)+'x'.repeat(91))};
 s.equipmentBuilds={version:1,builds:Array.from({length:5},(_,slot)=>({slot,name:'龍'.repeat(24),crew:['rex','tri','raptor'],gear:Array.from({length:3},(_,i)=>Object.fromEntries(['fang','hide','relic'].map((key,j)=>[key,'龍'.repeat(98)+String(i*3+j).padStart(2,'0')])))}))};
 const largest=EQUIPMENT.reduce((a,b)=>a.id.length>b.id.length?a:b);s.facilities={version:1,levels:{storehouse:3,workbench:3,nursery:3}};
 s.inventory={items:Array.from({length:180},(_,i)=>({uid:'00000000-0000-4000-8000-'+String(i).padStart(12,'0'),baseId:largest.id,level:10,obtainedAt:now,locked:true})),equipped:{}};s.inventory.equipped=Object.fromEntries(s.dinos.slice(0,180).map((d,i)=>[d.id,{[largest.slot]:s.inventory.items[i].uid}]));
 s.researchArchive={insight:999999,fossilCount:FOSSIL_RECOVERY_SPECIES.length*4,projects:{biology:3,logistics:3,craftsmanship:3,'guardian-studies':3,'ancient-studies':3},fossils:Object.fromEntries(FOSSIL_RECOVERY_SPECIES.map(d=>[d.id,{skull:999999,vertebra:999999,limb:999999,'rare-specimen':999999}]))};
 return {raw:s,loaded:restore(JSON.parse(JSON.stringify(s)),now)};
}
