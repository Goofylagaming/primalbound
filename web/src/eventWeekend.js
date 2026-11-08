export const day=86400000;
export const firstSaturday=Date.UTC(2026,10,6,14);
export const rotationLength=6;
export const supplyWeekendIndex=4;

export function isSupplyWeekend(now){
 const elapsed=now-firstSaturday;
 return Math.floor(elapsed/(7*day))%rotationLength===supplyWeekendIndex&&elapsed%(7*day)<2*day;
}

export function isFossilSpotlight(now){
 const elapsed=now-firstSaturday;
 return elapsed>=0&&elapsed%(rotationLength*7*day)<2*day;
}
