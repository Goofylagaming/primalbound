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
export function trainGrowth(save,dinoId){
 const d=save.dinos?.find(x=>x.id===dinoId);
 if(!d?.owned)return {ok:false,reason:"Recruit this dinosaur first."};
 if(growthPercent(d)>=MAX_GROWTH)return {ok:false,reason:"Fully grown at 100%."};
 const cost=growthCost(d);
 if(save.bones<cost)return {ok:false,reason:"Requires "+cost.toLocaleString("en-AU")+" Bones."};
 const from=growthPercent(d),to=from+1;
 const unlocked=GROWTH_BOOSTS.filter(x=>x.at>from&&x.at<=to);
 return {ok:true,cost,unlocked,save:{...save,bones:save.bones-cost,
  dinos:save.dinos.map(x=>x.id===dinoId?{...x,level:to,atk:x.atk+6,hp:x.hp+35}:x)}};
}
/**
 * Preview a growth purchase without mutating the save. "All" purchases apply
 * the requested +1% or +10% to EVERY owned dinosaur that is not fully grown.
 * Total cost reflects each intermediate growth level, capped at 100%.
 */
export function quoteGrowth(save,dinoIds,steps=1){
 if(![1,10].includes(steps))return {ok:false,reason:"Growth increments must be +1% or +10%."};
 const ids=new Set(Array.isArray(dinoIds)?dinoIds:[dinoIds]);
 const chosen=(save.dinos||[]).filter(d=>ids.has(d.id)&&d.owned);
 if(chosen.length===0)return {ok:false,reason:"Select a recruited dinosaur."};
 let total=0,levels=0;
 const changes=chosen.map(d=>{
  const from=growthPercent(d),count=Math.min(steps,MAX_GROWTH-from);
  const cost=count*110*(2*from+count-1)/2;
  total+=cost;levels+=count;
  return {id:d.id,from,to:from+count,count,cost};
 }).filter(x=>x.count>0);
 if(levels===0)return {ok:false,reason:"These dinosaurs are already fully grown.",cost:0,changes:[]};
 return {ok:true,affordable:(Number(save.bones)||0)>=total,cost:total,levels,changes};
}
/** Atomic purchase: if total Bones are insufficient, nobody gets a partial upgrade. */
export function trainGrowthBulk(save,dinoIds,steps=1){
 const quote=quoteGrowth(save,dinoIds,steps);
 if(!quote.ok)return quote;
 if(!quote.affordable)return {ok:false,reason:"Requires "+quote.cost.toLocaleString("en-AU")+" Bones.",cost:quote.cost};
 const byId=new Map(quote.changes.map(x=>[x.id,x]));
 const unlocked=[];
 const dinos=save.dinos.map(d=>{
  const change=byId.get(d.id);
  if(!change)return d;
  for(const reward of GROWTH_BOOSTS)if(reward.at>change.from&&reward.at<=change.to)unlocked.push({dinoId:d.id,...reward});
  return {...d,level:change.to,atk:d.atk+6*change.count,hp:d.hp+35*change.count};
 });
 return {ok:true,cost:quote.cost,levels:quote.levels,changes:quote.changes,unlocked,
  save:{...save,bones:save.bones-quote.cost,dinos}};
}
export function awakenPrime(save,dinoId){
 const d=save.dinos?.find(x=>x.id===dinoId);
 if(!d?.owned)return {ok:false,reason:"Recruit this dinosaur first."};
 if(growthPercent(d)<PRIME_GROWTH)return {ok:false,reason:"Requires 75% growth before Prime awakening."};
 if(d.prime)return {ok:false,reason:"This dinosaur has already awakened Prime."};
 if(save.essence<PRIME_ESSENCE_COST)return {ok:false,reason:"Requires 10 Prime Essence."};
 return {ok:true,save:{...save,essence:save.essence-PRIME_ESSENCE_COST,
  dinos:save.dinos.map(x=>x.id===dinoId?{...x,prime:true,hp:x.hp+110,atk:x.atk+25}:x)}};
}
