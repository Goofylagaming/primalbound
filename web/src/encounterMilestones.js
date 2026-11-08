/**
 * PB-W21.1 expedition milestone identity.
 * Tier-relative identities and combat profiles for the 10,000-stage campaign.
 * Higher-priority milestones take precedence when intervals overlap.
 */
export const EXPEDITION_MILESTONES=Object.freeze([
 Object.freeze({id:"tier-apex",label:"Tier Apex Boss",icon:"🏆",every:1000,
  mechanic:Object.freeze({id:"apex-cycle",name:"Apex Verdict",description:"The apex enters an Ascended phase below 60% health, then accelerates into an Enraged phase below 25%.",warning:"APEX VERDICT",pattern:"apex",period:4}),
  difficulty:Object.freeze({health:1.60,attack:1.32,rewards:1.30,tierHealth:.018,tierAttack:.010})}),
 Object.freeze({id:"biome-guardian",label:"Biome Guardian",icon:"⚜️",every:500,
  mechanic:Object.freeze({id:"faultline",name:"Faultline",description:"Every fifth round the guardian fractures the arena; its pulse leaves a short ground hazard.",warning:"FAULTLINE PULSE",pattern:"faultline",period:5}),
  difficulty:Object.freeze({health:1.40,attack:1.24,rewards:1.20,tierHealth:.016,tierAttack:.009})}),
 Object.freeze({id:"major-boss",label:"Major Boss",icon:"👑",every:100,
  mechanic:Object.freeze({id:"sunder-break",name:"Sunder Break",description:"A warned heavy strike pierces part of pack-wide defence and weakens guard mitigation.",warning:"SUNDER BREAK",pattern:"sunder",period:4}),
  difficulty:Object.freeze({health:1.25,attack:1.16,rewards:1.12,tierHealth:.014,tierAttack:.008})}),
 Object.freeze({id:"mini-boss",label:"Mini-boss",icon:"🛡️",every:50,
  mechanic:Object.freeze({id:"packbreaker",name:"Packbreaker Cleave",description:"A warned cleave hits up to two living companions instead of one.",warning:"PACKBREAKER CLEAVE",pattern:"cleave",period:4}),
  difficulty:Object.freeze({health:1.14,attack:1.10,rewards:1.06,tierHealth:.012,tierAttack:.007})}),
 Object.freeze({id:"elite",label:"Elite Encounter",icon:"⚔️",every:10,
  mechanic:Object.freeze({id:"feral-lunge",name:"Feral Lunge",description:"Every third round the elite telegraphs a harder single-target lunge.",warning:"FERAL LUNGE",pattern:"lunge",period:3}),
  difficulty:Object.freeze({health:1.06,attack:1.06,rewards:1,tierHealth:.010,tierAttack:.006})})
]);
export const REGULAR_ENCOUNTER=Object.freeze({id:"regular",label:"Wilderness Encounter",icon:"🦖",every:1});

const rankById=new Map(EXPEDITION_MILESTONES.map(milestone=>[milestone.id,milestone]));

/** Resolve rank pressure without adding fields to a player save. */
export function bossDifficultyFor(encounter){
 const rankId=encounter?.milestone?.id||(encounter?.boss?"elite":"regular");
 const profile=rankById.get(rankId)?.difficulty;
 if(!encounter?.boss||!profile)return {healthMultiplier:1,attackMultiplier:1,rewardMultiplier:1,tier:1};
 const global=Number(encounter.global);
 const tierValue=Number(encounter.tier);
 const tier=Number.isSafeInteger(tierValue)&&tierValue>0?tierValue:
  Number.isSafeInteger(global)&&global>0?Math.ceil(global/1000):1;
 const tierSteps=Math.min(9,Math.max(0,tier-1));
 return {
  healthMultiplier:Number((profile.health+tierSteps*profile.tierHealth).toFixed(3)),
  attackMultiplier:Number((profile.attack+tierSteps*profile.tierAttack).toFixed(3)),
  rewardMultiplier:tier>1?profile.rewards:1,
  tier
 };
}

/** Describe the rank's signature attack. Legacy boss records use the elite pattern. */
export function bossMechanicFor(encounter){
 const rankId=encounter?.milestone?.id||(encounter?.boss?"elite":"regular");
 return encounter?.boss?encounter.riftGuardian?.mechanic||encounter.ancient?.mechanic||rankById.get(rankId)?.mechanic||EXPEDITION_MILESTONES.at(-1).mechanic:null;
}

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
