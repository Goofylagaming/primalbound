import {credit} from './worldTally.js';
/** Tally credit for work done away from the trail. These load with the pages that do the work. */
const ITEMS=new Set(['reedfin','mosswood-log','cedar-log','basalt-bar','ironstone-bar','grilled-reedfin']);
const MADE=new Set(['scale-guard','razor-claws','iron-kit','lava-kit']);
const DUNGEONS=['fangwood-depths','sunken-catacombs','obsidian-trials'];
const REGIONS=['verdant-expanse','ashen-badlands','drowned-delta'];
export const creditGathered=(save,reward)=>credit(save,{herbs:reward.herbs,stones:reward.stones});
export const creditProduced=(save,produced)=>credit(save,Object.fromEntries(Object.entries(produced||{}).filter(([id])=>ITEMS.has(id))));
export const creditTool=(save,skill)=>credit(save,{['tool-'+skill]:1});
export const creditCrafted=(save,recipe,quantity)=>credit(save,{...(MADE.has(recipe.id)?{['made-'+recipe.id]:quantity}:{}),...(recipe.output==='tonic'?{tonic:quantity}:{})});
/** A trip counts when every stop was cleared, not when the crew came home early. */
export function creditTrip(save,trip){
 const region=REGIONS.indexOf(trip.biomeId);
 if(trip.typeId==='hunt')return credit(save,{'trip-hunt':1});
 return region>=0&&['explore','recover','escort'].includes(trip.typeId)?credit(save,{['trip-'+trip.typeId+'-'+region]:1}):save;
}
export function creditFloor(save,dungeonId,floor){
 const index=DUNGEONS.indexOf(dungeonId);
 return index<0?save:credit(save,{['floor-'+index]:1,...(floor===3?{['guard-'+index]:1}:{})});
}
