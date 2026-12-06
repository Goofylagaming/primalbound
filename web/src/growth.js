/**
 * Dinosaur lifecycle, independent of campaign stage progression.
 * One purchased level = one percentage point of growth, up to 100%.
 * Web Prime unlocks are inactive below 75% growth; imported Floot awakenings remain active.
 */
export const MAX_GROWTH=100;
export const MAX_PRIME_GROWTH=100;
export const PRIME_GROWTH_TIER_STEP=25;
export const PRIME_GROWTH=75;
export const PRIME_ESSENCE_COST=10;
export const GROWTH_BOOSTS=[
 {at:10,name:"Young Hunter",kind:"BOOST",attack:.04,hp:0,description:"+4% Attack"},
 {at:20,name:"Hardened Scales",kind:"BOOST",attack:0,hp:.05,description:"+5% Health"},
 {at:25,name:"Juvenile Resilience",kind:"PASSIVE",attack:0,hp:.12,description:"Permanent passive: +12% Health"},
 {at:35,name:"Refined Claws",kind:"BOOST",attack:.04,hp:0,description:"+4% Attack"},
 {at:45,name:"Vital Endurance",kind:"BOOST",attack:0,hp:.05,description:"+5% Health"},
 {at:50,name:"Mature Ferocity",kind:"PASSIVE",attack:.12,hp:0,description:"Permanent passive: +12% Attack"},
 {at:60,name:"Instinctive Precision",kind:"BOOST",attack:.04,hp:0,description:"+4% Attack"},
 {at:70,name:"Ancient Constitution",kind:"BOOST",attack:0,hp:.05,description:"+5% Health"},
 {at:75,name:"Elder Instinct",kind:"PASSIVE",attack:.08,hp:.08,description:"Permanent passive: +8% Attack and +8% Health; enables Prime awakening"},
 {at:85,name:"Apex Reflexes",kind:"BOOST",attack:.05,hp:0,description:"+5% Attack"},
 {at:95,name:"Titanic Vitality",kind:"BOOST",attack:0,hp:.06,description:"+6% Health"},
 {at:100,name:"Fully Grown",kind:"PASSIVE",attack:.1,hp:.1,description:"Permanent mastery: +10% Attack and +10% Health"}
];
export function growthPercent(dino){
 return Math.max(1,Math.min(MAX_GROWTH,Math.floor(Number(dino?.level)||1)));
}
export function primeGrowthPercent(dino){
 if(!isPrimeActive(dino)||growthPercent(dino)<MAX_GROWTH)return 0;
 return Math.max(0,Math.min(MAX_PRIME_GROWTH,Math.floor(Number(dino?.primeGrowth)||0)));
}
export function totalGrowthPercent(dino){
 return growthPercent(dino)+primeGrowthPercent(dino);
}
export function isPrimeActive(dino){
 return Boolean(dino?.prime)&&(dino?.legacyPrime===true||growthPercent(dino)>=PRIME_GROWTH);
}
export function effectiveGrowthStats(dino){
 const dormant=Boolean(dino?.prime)&&!isPrimeActive(dino);
 return {atk:Math.max(1,(Number(dino?.atk)||1)-(dormant?25:0)),
         hp:Math.max(1,(Number(dino?.hp)||1)-(dormant?110:0))};
}
export function growthBonuses(dino){
 const growth=growthPercent(dino);
 const bonuses=GROWTH_BOOSTS.reduce((tot,boost)=>{
   if(growth>=boost.at){tot.attack+=boost.attack;tot.hp+=boost.hp;}
   return tot;
 },{attack:1,hp:1});
 const primeTiers=Math.floor(primeGrowthPercent(dino)/PRIME_GROWTH_TIER_STEP);
 const primeBonus=primeTiers*.05;
 return {attack:bonuses.attack+primeBonus,hp:bonuses.hp+primeBonus};
}
export function nextGrowthReward(dino){
 return GROWTH_BOOSTS.find(boost=>boost.at>growthPercent(dino))||null;
}
export function growthCost(dino){
 return growthPercent(dino)*110;
}
