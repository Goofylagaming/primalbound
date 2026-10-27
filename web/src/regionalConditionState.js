export const REGIONAL_IDS=Object.freeze(['verdant-expanse','ashen-badlands','drowned-delta','frostfang-reach','obsidian-crown','crystalline-caverns','sunfire-savanna','shattered-coast','thunderhead-highlands','twilight-mangroves','bonegrave-wastes','celestial-plateau','verdigris-abyss','stormscar-archipelago','eternal-prime-rift','amber-temple','ironroot-jungle','sulfur-maw','lunar-basin','primordial-throne']);
export const REGIONAL_STEP_CAP=1000000;
export const freshRegionalConditions=()=>({version:1,steps:{}});
export function normalizeRegionalConditions(raw){
 const source=raw?.steps&&typeof raw.steps==='object'&&!Array.isArray(raw.steps)?raw.steps:{};
 return {version:1,steps:Object.fromEntries(REGIONAL_IDS.filter(id=>Number.isSafeInteger(source[id])&&source[id]>0).map(id=>[id,Math.min(REGIONAL_STEP_CAP,source[id])]))};
}
export const regionalStep=(save,id)=>normalizeRegionalConditions(save?.regionalConditions).steps[id]||0;
