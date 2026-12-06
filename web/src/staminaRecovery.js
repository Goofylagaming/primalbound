export const REST_AMOUNT=35, BREW_AMOUNT=25, BREW_HERBS=8, BREW_BONES=250, BREW_COOLDOWN_MS=30*60*1000;
export function normalizeRecovery(raw){
 return {day:typeof raw?.day==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(raw.day)?raw.day:"",
 lastBrew:Number.isFinite(Number(raw?.lastBrew))?Math.max(0,Math.floor(Number(raw.lastBrew))):0};
}
export const brewReadyIn=(save,now=Date.now())=>Math.max(0,normalizeRecovery(save?.recovery).lastBrew+BREW_COOLDOWN_MS-now);
