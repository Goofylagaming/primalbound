import {normalizeWorld} from './worldState.js';
/**
 * Counts what World's quests and town jobs ask for, at the moment it is earned. Nothing is paid here.
 * Only the keys below are kept, so the save stays small.
 */
const SINGLE=new Set(['Wild Compys','Thicket Stalkers','Searing Raptor','Ashen Diabloceratops','Scorched Ceratosaurus','Marsh Troodon','Baryonyx Hunter','Glacial Pachyrhinosaurus','Obsidian Hornbeast','Crystal Troodon','Dust Gallimimus','Cliffside Pteranodon','Stormhorn Styracosaurus','Bog Beipiaosaurus','Dustborn Pachyrhinosaurus','Starlit Parasaurolophus','Deepforest Omniraptor','Coralback Kentrosaurus','Riftguard Triceratops','Resin Raptor','Barkshield Ankylosaurus','Venomous Troodon','Mooncrest Parasaurolophus','Thronebound Raptor']);
const GROUPS=[
 ['thicket',/^(Raptor Pack|Thicket Stalkers)$/],
 ['raptors',/raptor|^Thicket Stalkers$/i],
 ['river',/^River Stalkers$|deinosuchus/i],
 ['horn-and-tooth',/^(Scorched Ceratosaurus|Cinder Carnotaurus)$/]
];
const MAX=1e9;
export function credit(save,adds){
 const entries=Object.entries(adds).filter(([,n])=>Number.isFinite(n)&&n>0);
 if(!entries.length)return save;
 const world=normalizeWorld(save.world),tally={...world.tally};
 for(const [key,n] of entries)tally[key]=Math.min(MAX,(tally[key]||0)+Math.floor(n));
 return {...save,world:{...world,tally}};
}
/** Campaign victories, sweeps included. Only a real fight can be won alone, so sweeps pass no pack. */
export function creditBattles(save,encounter,count=1,packSize=0){
 const adds={},enemy=encounter?.enemy||'';
 if(!encounter?.mutation){
  if(SINGLE.has(enemy))adds['foe-'+enemy.toLowerCase().replaceAll(' ','-')]=count;
  for(const [key,match] of GROUPS)if(match.test(enemy))adds['foe-'+key]=count;
 }
 if(packSize===1){
  adds.solo=count;
  if(encounter.global>50)adds.ring=count;
  if(enemy==='Beipiaosaurus Flock')adds['solo-flock']=count;
 }
 return credit(save,adds);
}
