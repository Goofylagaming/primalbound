export const HATCHLING_PATTERNS={
 amber:'Amber bands',
 frost:'Frost flecks',
 dusk:'Dusk mottling',
};

export function savedPattern(value){
 return typeof value==='string'&&Object.hasOwn(HATCHLING_PATTERNS,value)?{pattern:value}:{};
}

function cosmeticRoll(id,salt){
 let hash=2166136261;
 for(const char of id+salt)hash=Math.imul(hash^char.charCodeAt(0),16777619);
 return (hash>>>0)/4294967296;
}

export function inheritedPattern(eggId,parents){
 const pool=parents.flatMap(parent=>savedPattern(parent.pattern).pattern??[]);
 return pool.length&&cosmeticRoll(eggId,'inherit')<.25
  ?pool[Math.floor(cosmeticRoll(eggId,'parent')*pool.length)]:null;
}

export function hatchlingPattern(egg){
 const inherited=savedPattern(egg.pattern).pattern;
 if(inherited)return inherited;
 if(!egg.id.startsWith('egg-c1-')||cosmeticRoll(egg.id,'rare')>=.04)return null;
 const patterns=Object.keys(HATCHLING_PATTERNS);
 return patterns[Math.floor(cosmeticRoll(egg.id,'pattern')*patterns.length)];
}
