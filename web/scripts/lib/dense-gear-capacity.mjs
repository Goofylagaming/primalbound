import {heldIdentityCapacityCases} from './held-identity-capacity.mjs';
import {applyRetirement,reviewRetirement} from '../../src/companionRetirement.js';
import {planBreedingPairAction,pairToken} from '../../src/breedingPairs.js';
import {breedingPairs} from '../../src/breedingPairState.js';
import {speciesForDino} from '../../src/game.js';
import {EQUIPMENT} from '../../src/equipmentCatalog.js';
import {SAVE_FORMAT_VERSION} from '../../src/saveVersion.js';
import {encodeSave} from '../../src/saveEncoding.js';
export const GEAR_CLOUD_LIMIT=250000;
export const GEAR_HEADROOM_BYTES=10*1000;
const NOW=1793133000000;
function store(save,slot,extra){
 const action={type:'store',slot,expected:pairToken(slot,breedingPairs(save.hatchery.pairs)[slot]),name:'Ragnar and Swift',parents:['rex','raptor'],...extra};
 const result=planBreedingPairAction(save,action);
 if(!result.ok)throw Error(result.reason);
 return result.save;
}
/** Largest legal dense save on this branch: held jobs, bonds, retirement, favourites and three breeding plans. */
export function denseGearBase(){
 let save=heldIdentityCapacityCases().stacked;
 const members=save.dinos.filter(dino=>dino.owned).map(dino=>dino.id);
 save.packBonds={version:1,members,pairs:'_'.repeat(members.length*(members.length-1)/2)};
 save.dinos.forEach(dino=>{dino.behaviour='nurturing';});
 for(const run of [save.operations.active,save.dungeons.active,save.ancientHunts.active])run.snapshot.party.forEach(dino=>{dino.behaviour='nurturing';});
 save.hatchery.favorites=[...members].sort((a,b)=>b.length-a.length).slice(0,12);
 const protectedCrew=new Set([...save.active,...save.missions.active.flatMap(job=>job.members),...save.operations.active.crew,...save.dungeons.active.crew,...save.ancientHunts.active.snapshot.crew]);
 for(const dino of save.dinos.filter(dino=>!protectedCrew.has(dino.id))){
  const review=reviewRetirement(save,dino.id,true,{},NOW);
  const retired=applyRetirement(save,review,{},NOW);
  if(!retired.ok)throw Error(retired.reason);
  save=retired.save;
 }
 const parents=save.dinos.filter(dino=>dino.owned&&speciesForDino(dino)?.diet==='Carnivore').sort((a,b)=>b.id.length-a.id.length).slice(0,2).map(dino=>dino.id);
 for(let slot=0;slot<3;slot++)save=store(save,slot,{name:'龍'.repeat(23)+(slot+1),parents});
 // The dungeon review token is a uint32 hash. Pin its widest base-36 form so capacity totals do not flicker.
 if(save.dungeons?.active?.id)save.dungeons.active.id=save.dungeons.active.id.replace(/-[^-]+$/,'-zzzzzzz');
 return save;
}
export function withGearCount(base,count,now=NOW){
 const gear=EQUIPMENT.reduce((best,item)=>item.id.length>best.id.length?item:best);
 const save=structuredClone(base);
 save.inventory.items=Array.from({length:count},(_,index)=>({
  uid:'00000000-0000-4000-8000-'+String(index).padStart(12,'0'),
  baseId:gear.id,level:10,obtainedAt:now,locked:true
 }));
 const equipped=Math.min(count,save.dinos.length);
 save.inventory.equipped=Object.fromEntries(save.dinos.slice(0,equipped).map((dino,index)=>[dino.id,{[gear.slot]:save.inventory.items[index].uid}]));
 return save;
}
export function encodedGearBytes(save,version=save.version){
 const copy=structuredClone(save);
 copy.version=version;
 const encoded=encodeSave(copy);
 return {bytes:Buffer.byteLength(JSON.stringify(encoded)),encoding:encoded.saveEncoding??0,encoded};
}
export function gearCapacityReport(base=denseGearBase()){
 const sizes=[180,500,1000,2000];
 const rows=sizes.map(count=>{
  const save=withGearCount(base,count);
  const current=encodedGearBytes(save,35);
  const next=encodedGearBytes(save,SAVE_FORMAT_VERSION);
  return {count,current:current.bytes,next:next.bytes,currentEncoding:current.encoding,nextEncoding:next.encoding};
 });
 let low=0,high=8000,best=0,bestBytes=encodedGearBytes(withGearCount(base,0),SAVE_FORMAT_VERSION).bytes;
 while(low<=high){
  const mid=Math.floor((low+high)/2);
  const bytes=encodedGearBytes(withGearCount(base,mid),SAVE_FORMAT_VERSION).bytes;
  if(bytes<=GEAR_CLOUD_LIMIT-GEAR_HEADROOM_BYTES){best=mid;bestBytes=bytes;low=mid+1;}
  else high=mid-1;
 }
 const empty=encodedGearBytes(withGearCount(base,0),SAVE_FORMAT_VERSION).bytes;
 const one=encodedGearBytes(withGearCount(base,1),SAVE_FORMAT_VERSION).bytes;
 const currentOne=encodedGearBytes(withGearCount(base,1),35).bytes;
 const currentEmpty=encodedGearBytes(withGearCount(base,0),35).bytes;
 const pastRoster=base.dinos.length+1;
 return {rows,maxWithHeadroom:best,maxBytes:bestBytes,limit:GEAR_CLOUD_LIMIT,headroom:GEAR_HEADROOM_BYTES,roster:base.dinos.length,
  perEquippedItem:{current:currentOne-currentEmpty,next:one-empty},
  perStoredItem:{current:encodedGearBytes(withGearCount(base,pastRoster+1),35).bytes-encodedGearBytes(withGearCount(base,pastRoster),35).bytes,
   next:encodedGearBytes(withGearCount(base,pastRoster+1),SAVE_FORMAT_VERSION).bytes-encodedGearBytes(withGearCount(base,pastRoster),SAVE_FORMAT_VERSION).bytes}};
}
