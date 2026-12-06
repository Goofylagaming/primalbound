/** Stable discovery timing primitives, shared by synchronous save validation and
 * on-demand discovery screens without importing the event/reward catalog. */
export const DISCOVERY_EPOCH=1767225600000,DISCOVERY_WINDOW=21600000,SEASON_DURATION=2419200000;
const uint=n=>Number.isSafeInteger(n)&&n>=0;
export function discoverySlot(now){return uint(now)&&now>=DISCOVERY_EPOCH?Math.floor((now-DISCOVERY_EPOCH)/DISCOVERY_WINDOW):-1;}
