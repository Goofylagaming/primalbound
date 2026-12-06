export const TROPHY_DISPLAY_LIMIT=6;
export const freshTrophyHall=()=>({display:[]});
const validId=id=>typeof id==='string'&&/^[a-z0-9][a-z0-9:-]{0,99}$/.test(id);
export function normalizeTrophyHall(raw){
 const display=Array.isArray(raw?.display)?raw.display:[];
 return {display:[...new Set(display.filter(validId))].slice(0,TROPHY_DISPLAY_LIMIT)};
}
export const trophyDisplayToken=raw=>JSON.stringify(normalizeTrophyHall(raw).display);
