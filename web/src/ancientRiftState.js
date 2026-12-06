import {RIFT_PERKS} from './ancientRiftRoutes.js';

const int=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max;
const week=value=>int(value,-604800000,8e15);

export function readAncientRift(value){
 if(value===undefined)return undefined;
 const fail=()=>{throw Error('Invalid Ancient Rift data. The original save was kept.');};
 if(!value||!int(value.next,1,1e9))return fail();
 const {active,weekly,next,bestDepth}=value;
 if(weekly&&(!week(weekly.week)||!int(weekly.depth,0,1e6)))return fail();
 if(bestDepth!==undefined&&!int(bestDepth,0,1e6))return fail();
 if(active!==null){
  if(!active||!int(active.id,1,next-1)||!week(active.week)||!int(active.seed,0,0xffffffff)
   ||!int(active.depth,0,1e6)||!int(active.heldBones,0,active.depth*300)
   ||!['route','perk','defeated'].includes(active.status)||!Array.isArray(active.perks)
   ||active.perks.length>Math.min(24,active.depth)||!active.perks.every(perk=>RIFT_PERKS.includes(perk)))return fail();
  const snapshot=active.snapshot;
  const battle=active.lastBattle;
  if(!snapshot||!Array.isArray(snapshot.crew)||snapshot.crew.length!==3||new Set(snapshot.crew).size!==3
   ||!Array.isArray(snapshot.party)||snapshot.party.length!==3||!snapshot.save?.inventory
   ||!snapshot.party.every((dino,index)=>typeof dino?.id==='string'&&dino.id===snapshot.crew[index]&&dino.owned===true)
   ||(active.health!==null&&(!Array.isArray(active.health)||active.health.length!==3
    ||!active.health.every(hp=>int(hp,0,Number.MAX_SAFE_INTEGER))))
   ||(battle!==undefined&&(!battle||typeof battle.enemy!=='string'||!int(battle.rounds,1,120)||typeof battle.victory!=='boolean'
    ||!Array.isArray(battle.feed)||battle.feed.length>6||!battle.feed.every(line=>typeof line==='string')))
   ||JSON.stringify(active).length>48000)return fail();
 }
 return {next,active,...(weekly?{weekly:{week:weekly.week,depth:weekly.depth}}:{}),...(bestDepth!==undefined?{bestDepth}:{})};
}
