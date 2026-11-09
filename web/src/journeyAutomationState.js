/** Optional W62 limits; old format-30 saves keep their original defaults. */
export const JOURNEY_LIMITS=Object.freeze({journeyStopStage:10000,journeyPowerMargin:100,journeyRunLimit:100,journeyStoragePercent:100});
export function normalizeJourneyLimits(value){
 const result={};
 for(const [key,max] of Object.entries(JOURNEY_LIMITS))if(Number.isSafeInteger(value?.[key])&&value[key]>0&&value[key]<=max)result[key]=value[key];
 return result;
}
