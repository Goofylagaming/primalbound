/** Small shared facility state; costs and the building UI stay in the lazy Camp screen. */
export const FACILITY_IDS=['storehouse','workbench','nursery'];
export const FACILITY_MAX_LEVEL=3;
export const BASE_GEAR_CAPACITY=120;
/**
 * Campaign racks. Cleared stages are save.stage - 1. Milestone n is earned at
 * n*100 cleared (stage >= n*100+1). Its tier is the expedition tier of that
 * cleared stage, using the same 1,000-stage bands as expeditionTier() in game.js.
 * Grant = 100 + round(50*(tier-1)/9): 100 in tier 1 through 150 in tier 10.
 * The total is clamped. One extra slot is all that still fits a dense cloud save;
 * see docs/CAMPAIGN_RACKS_CAPACITY.md. No slot count is stored.
 */
export const CAMPAIGN_RACK_CAP=1;
export const MAX_GEAR_CAPACITY=BASE_GEAR_CAPACITY+20*FACILITY_MAX_LEVEL+CAMPAIGN_RACK_CAP;
const level=n=>Number.isSafeInteger(n)&&n>=0&&n<=FACILITY_MAX_LEVEL?n:0;
/** Equal to the clamped tier formula while the first grant is at least this cap. */
export const campaignRackBonus=stage=>Number.isSafeInteger(Math.floor(Number(stage)))&&Math.floor(Number(stage))>100?CAMPAIGN_RACK_CAP:0;
export function normalizeFacilities(raw){
 const source=raw?.version===1?raw.levels:null;
 return {version:1,levels:Object.fromEntries(FACILITY_IDS.map(id=>[id,level(source?.[id])]))};
}
export const freshFacilities=()=>normalizeFacilities(null);
export const facilityLevel=(save,id)=>FACILITY_IDS.includes(id)&&save?.facilities?.version===1?level(save.facilities.levels?.[id]):0;
export const inventoryCapacity=save=>BASE_GEAR_CAPACITY+20*facilityLevel(save,'storehouse')+campaignRackBonus(save?.stage);
export const workshopReduction=save=>5*facilityLevel(save,'workbench');
export const nurseryReduction=save=>10*facilityLevel(save,'nursery');
export const facilityTotal=save=>FACILITY_IDS.reduce((total,id)=>total+facilityLevel(save,id),0);
/** Multiplicative reductions, rounded up to a whole millisecond. Never instant work. */
export const craftingDuration=(baseMs,masteryPercent,benchLevel=0)=>Math.ceil(baseMs*(100-masteryPercent)/100*(100-5*benchLevel)/100);
