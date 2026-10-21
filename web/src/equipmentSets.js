/** Original Primalbound sets. All bonuses are derived from equipped item IDs;
 * no saved-stat rewrites, account migrations, or retroactive item conversion.
 */
export const EQUIPMENT_SETS = [
 {id:'twinfang',name:'Twinfang',role:'Burst damage',icon:'Swords',bosses:['twin-rex','apex-chimera'],
  two:'+12% equipment Attack',three:'Every third round, strike with +25% Attack damage.',
  attack:.12,hp:0,proc:'barrage'},
 {id:'ironhide',name:'Ironhide',role:'Survival',icon:'Shield',bosses:['ironjaw','abyss-splicer'],
  two:'+15% equipment Health',three:'Take 10% less damage from all enemy attacks.',
  attack:0,hp:.15,proc:'bulwark'},
 {id:'venomheart',name:'Venomheart',role:'Steady damage',icon:'Droplets',bosses:['abyss-splicer','void-stalker'],
  two:'+8% equipment Attack and Health',three:'Each strike adds venom damage equal to 12% of Attack.',
  attack:.08,hp:.08,proc:'venom'},
 {id:'lifebloom',name:'Lifebloom',role:'Pack recovery',icon:'Leaf',bosses:['frosthowl','apex-chimera'],
  two:'+12% equipment Health',three:'After attacking, heal the most injured living pack member for 2% of your maximum Health.',
  attack:0,hp:.12,proc:'bloom'}
];
export const SET_EQUIPMENT = EQUIPMENT_SETS.flatMap(set => Array.from({length:9},(_,i)=>{
 const tier=i+2,scale=Math.round(220*1.75**i),unlock=(tier-1)*1000+1;
 return [
  {slot:'fang',title:'Fangs',attack:scale,hp:Math.round(scale*.3),icon:'⚔'},
  {slot:'hide',title:'Carapace',attack:Math.round(scale*.2),hp:scale*3,icon:'🛡'},
  {slot:'relic',title:'Talisman',attack:Math.round(scale*.55),hp:Math.round(scale*1.1),icon:'✦'}
 ].map(({title,...stats})=>({...stats,id:`set-${set.id}-${tier}-${stats.slot}`,name:`${set.name} ${title} · T${tier}`,
  rarity:'Legendary',unlock,expeditionTier:tier,setId:set.id,
  description:`A ${set.name} set piece recovered from a Tier ${tier} mutant guardian.`}));
}).flat());
const byId=new Map(SET_EQUIPMENT.map(item=>[item.id,item]));
export const setDefinition=id=>EQUIPMENT_SETS.find(set=>set.id===id)||null;
export const setsForBoss=bossId=>EQUIPMENT_SETS.filter(set=>set.bosses.includes(bossId));
/** Pieces must occupy different slots on ONE dinosaur. Mixing tiers is allowed. */
export function setsForItems(items=[]){
 const seen=new Set(),slots=new Map();
 for(const item of items){
  const def=byId.get(item?.baseId);
  if(!def||typeof item.uid!=='string'||seen.has(item.uid))continue;
  seen.add(item.uid);
  if(!slots.has(def.setId))slots.set(def.setId,new Set());
  slots.get(def.setId).add(def.slot);
 }
 return EQUIPMENT_SETS.filter(set=>slots.has(set.id)).map(set=>({...set,count:slots.get(set.id).size}));
}
export function setBonusesForItems(items){
 const sets=setsForItems(items);
 return {sets,attack:sets.reduce((n,s)=>n+(s.count>=2?s.attack:0),0),hp:sets.reduce((n,s)=>n+(s.count>=2?s.hp:0),0),
  proc:sets.find(s=>s.count>=3)?.proc||null};
}
export function activeSetBonuses(sets){
 return sets.flatMap(set=>[2,3].filter(n=>set.count>=n).map(n=>({key:`${set.id}:${n}`,name:set.name,pieces:n,text:n===2?set.two:set.three})));
}
/** Ephemeral campaign-combat effects. Dormant/two-piece sets have no proc. */
export function setTurnEffect(proc,turn,attack,maxHP){
 return {bonus:proc==='barrage'&&(turn+1)%3===0?.25:0,
  venom:proc==='venom'?Math.max(0,Math.round(attack*.12)):0,
  heal:proc==='bloom'?Math.max(1,Math.round(maxHP*.02)):0};
}
export const setIncomingMultiplier=proc=>proc==='bulwark'?.9:1;
/** Pure read-only source finder. Viewing locked stages never unlocks them. */
export function setSources(encounters,setId,tier){
 const set=setDefinition(setId);
 if(!set||!Number.isInteger(tier)||tier<2||tier>10)return [];
 return encounters.filter(e=>e.tier===tier&&e.boss&&set.bosses.includes(e.mutation?.id));
}
