/**
 * PB-W21.1 expedition milestone identity.
 * Pure metadata: no changes to stage IDs, existing boss flags, combat scaling,
 * first-clear rewards, cloud saves or the 10,000-stage campaign.
 * Higher-priority milestones take precedence when intervals overlap.
 */
export const EXPEDITION_MILESTONES=Object.freeze([
 Object.freeze({id:"tier-apex",label:"Tier Apex Boss",icon:"🏆",every:1000}),
 Object.freeze({id:"biome-guardian",label:"Biome Guardian",icon:"⚜️",every:500}),
 Object.freeze({id:"major-boss",label:"Major Boss",icon:"👑",every:100}),
 Object.freeze({id:"mini-boss",label:"Mini-boss",icon:"🛡️",every:50}),
 Object.freeze({id:"elite",label:"Elite Encounter",icon:"⚔️",every:10})
]);
export const REGULAR_ENCOUNTER=Object.freeze({id:"regular",label:"Wilderness Encounter",icon:"🦖",every:1});

/** Tier-relative 1..1000. Never classify by global stage (tier boundaries matter). */
export function encounterMilestone(tierLevel){
 if(!Number.isSafeInteger(tierLevel)||tierLevel<1||tierLevel>1000)return null;
 return EXPEDITION_MILESTONES.find(rank=>tierLevel%rank.every===0)||REGULAR_ENCOUNTER;
}

/** Next encounter of any milestone class from a selected tier-relative level. */
export function nextExpeditionMilestone(tierLevel){
 if(!Number.isSafeInteger(tierLevel)||tierLevel<1||tierLevel>1000)return null;
 for(let level=tierLevel;level<=1000;level++){
  const milestone=encounterMilestone(level);
  if(milestone.id!=="regular")return {tierLevel:level,milestone};
 }
 return null;
}
