/** Small shared facility state; costs and the building UI stay in the lazy Camp screen. */
export const FACILITY_IDS=['storehouse','workbench','nursery'];
export const FACILITY_MAX_LEVEL=3;
export const BASE_GEAR_CAPACITY=120;
export const MAX_GEAR_CAPACITY=180;
const level=n=>Number.isSafeInteger(n)&&n>=0&&n<=FACILITY_MAX_LEVEL?n:0;
export function normalizeFacilities(raw){
 const source=raw?.version===1?raw.levels:null;
 return {version:1,levels:Object.fromEntries(FACILITY_IDS.map(id=>[id,level(source?.[id])]))};
}
export const freshFacilities=()=>normalizeFacilities(null);
export const facilityLevel=(save,id)=>FACILITY_IDS.includes(id)&&save?.facilities?.version===1?level(save.facilities.levels?.[id]):0;
export const inventoryCapacity=save=>BASE_GEAR_CAPACITY+20*facilityLevel(save,'storehouse');
export const workshopReduction=save=>5*facilityLevel(save,'workbench');
export const nurseryReduction=save=>10*facilityLevel(save,'nursery');
export const facilityTotal=save=>FACILITY_IDS.reduce((total,id)=>total+facilityLevel(save,id),0);
/** Multiplicative reductions, rounded up to a whole millisecond. Never instant work. */
export const craftingDuration=(baseMs,masteryPercent,benchLevel=0)=>Math.ceil(baseMs*(100-masteryPercent)/100*(100-5*benchLevel)/100);
