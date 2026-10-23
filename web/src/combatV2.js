import {missionAwayIds,missionPartyConflict} from "./sanctuaryMissions.js";
/**
 * Primalbound Combat V2: individual dinosaur health, ability turns, team synergy,
 * targeted retaliation, guardian telegraphs and enrage. Combat state is ephemeral:
 * no changes to cloud save formats or equipped dinosaur statistics.
 */
import {speciesForDino,abilityEffect,expeditionAscension} from "./game.js";
import {growthBonuses,effectiveGrowthStats,isPrimeActive} from "./growth.js";
import {mutationBonus} from "./endgame.js";
import {geneBonuses} from "./geneBonuses.js";
import {talentBonuses,talentRegen,titanPowerBonus} from "./legacySystems.js";
import {equipmentStats,equipmentSetBonuses} from "./equipment.js";

import {setTurnEffect,setIncomingMultiplier} from "./equipmentSets.js";

const integer=value=>Math.max(0,Math.round(value));
const boundedChance=roll=>Math.min(0.999999,Math.max(0,Number(roll())||0));
export function packSynergies(units){
 const roles=units.map(x=>x.role);
 const carnivores=units.filter(x=>x.diet==="Carnivore").length;
 return [
  ...(roles.includes("Tank")&&roles.some(x=>["Striker","Apex","Ambusher","Hunter"].includes(x))?[{id:"frontline",name:"Frontline Assault",description:"Tank protects attackers; +8% pack damage",attack:.08,defence:.05}]:[]),
  ...(roles.some(x=>["Support","Defender","Guardian"].includes(x))&&roles.some(x=>["Tank","Brawler"].includes(x))?[{id:"bulwark",name:"Ancient Bulwark",description:"+12% damage reduction",attack:0,defence:.12}]:[]),
  ...(carnivores>=2?[{id:"pack",name:"Pack Hunters",description:"Carnivore synergy: +7% pack damage",attack:.07,defence:0}]:[])
 ];
}
export function createBattle(encounter,party,save){
 if(party?.some(d=>missionAwayIds(save).has(d.id)))throw Error("An assigned companion must return from its Sanctuary Mission first.");
 if(!encounter||!party?.length)throw Error("Select an eligible dinosaur pack to enter battle.");
 const ascension=expeditionAscension(save.stage);
 const units=party.filter(d=>d.owned).slice(0,3).map(d=>{
  const species=speciesForDino(d),growth=growthBonuses(d),mutations=mutationBonus(d),genes=geneBonuses(d),talents=talentBonuses(d),base=effectiveGrowthStats(d),equipment=equipmentStats(d.id,save.inventory);
  const max=Math.max(1,integer((base.hp*growth.hp*mutations.hp*genes.hp*talents.hp+equipment.hp)*.55*(1+(save.idle?.guard||0)*.12)*ascension));
  const attack=Math.max(1,integer((base.atk*growth.attack*mutations.attack*genes.attack*talents.attack*titanPowerBonus(save.titans)+equipment.attack)*(isPrimeActive(d)?1.35:1)*(1+(save.idle?.claws||0)*.1)*ascension));
  return {id:d.id,name:d.name||species?.name||d.id,speciesId:d.speciesId||d.id,role:species?.role||"Fighter",diet:species?.diet||"Unknown",
   skill:species?.skill||"",ability:species?.ability||"Basic Attack",hp:max,max,attack,prime:isPrimeActive(d),talentRegen:talents.regen||0,setBonus:equipmentSetBonuses(d.id,save.inventory)};
 });
 if(!units.length)throw Error("Battle requires at least one recruited dinosaur.");
 const enemyMax=integer(140+encounter.power*3.2);
 const heroMax=units.reduce((n,u)=>n+u.max,0);
 const synergies=packSynergies(units);
 return {index:encounter.global,units,heroHP:heroMax,heroMax,enemyHP:enemyMax,enemyMax,turn:0,
  synergies,feed:["Your pack enters "+encounter.name,"Enemy approaches: "+encounter.enemy,...synergies.map(x=>"TEAM SYNERGY: "+x.name),...units.flatMap(u=>u.setBonus.sets.filter(s=>s.count>=2).map(s=>u.name+" · "+s.name+" "+s.count+"-piece set active"))],
  ended:false,victory:false,last:null,bossPhase:"NORMAL",mutationPhase:encounter.mutation?"GUARDING":null,telegraph:false,autoNext:null,lootDrops:[]};
}
export function advanceBattle(combat,encounter,random=Math.random){
 if(!combat||combat.ended)return combat;
 if(!Array.isArray(combat.units)||!combat.units.length)throw Error("Invalid combat units");
 let units=combat.units.map(u=>({...u}));
 let enemyHP=combat.enemyHP,damage=0,heal=0,stunned=false;
 const log=[],attacks=[];
 const attackBonus=(combat.synergies||[]).reduce((n,x)=>n+(x.attack||0),0);
 const defence=Math.min(.65,(combat.synergies||[]).reduce((n,x)=>n+(x.defence||0),0));
 const turn=combat.turn;
 const mutation=encounter.mutation||null;
 const camouflage=mutation?.special==="camouflage"&&turn%4===0;
 const carapace=mutation?.special==="iron-carapace"&&enemyHP/combat.enemyMax>.4;
 if(camouflage)log.push(mutation.name+" faded into the mist — incoming damage reduced!");
 for(const u of units){
  if(u.hp<=0||enemyHP<=0)continue;
  const effect=abilityEffect(u.skill,turn,enemyHP/combat.enemyMax);
  const setEffect=setTurnEffect(u.setBonus?.proc,turn,u.attack,u.max);
  const roll=.78+boundedChance(random)*.42;
  const dealt=Math.max(1,integer((u.attack*(1+(effect.bonus||0)+attackBonus+setEffect.bonus)*roll+(effect.dot||0)+setEffect.venom)*(camouflage?.64:carapace?.8:1)));
  enemyHP=Math.max(0,enemyHP-dealt);
  damage+=dealt;
  const useAbility=Boolean(effect.stun||effect.heal||(effect.bonus||0)>.19||(effect.dot||0)>0||(turn%3===0&&["guard","rally","thorns","dodge","regen"].includes(u.skill)));
  attacks.push({id:u.id,name:u.name,damage:dealt,ability:useAbility?u.ability:null});
  log.push(u.name+(useAbility?" used "+u.ability:" strikes")+" · "+dealt+" damage"+(setEffect.bonus?" · TWINFANG BARRAGE":setEffect.venom?" · VENOMHEART":""));
  if(effect.stun&&enemyHP>0)stunned=true;
  const healing=setEffect.heal+(effect.heal||0)+(turn%4===3?(u.talentRegen||0):0);
  if(healing>0){
   const targets=units.filter(v=>v.hp>0&&v.hp<v.max).sort((a,b)=>a.hp/a.max-b.hp/b.max);
   const target=targets[0];
   if(target){const actual=Math.min(healing,target.max-target.hp);target.hp+=actual;heal+=actual;if(actual>0)log.push(u.name+" healed "+target.name+" for "+integer(actual)+(setEffect.heal?" · LIFEBLOOM":""));}
  }
 }
 const hpRatio=enemyHP/combat.enemyMax;
 const phase=encounter.boss&&hpRatio<=.4?"ENRAGED":"NORMAL";
 const mutationPhase=mutation?(hpRatio>.70?"GUARDING":hpRatio>.40?"FRACTURED":"ENRAGED"):null;
 if(mutationPhase&&combat.mutationPhase!==mutationPhase)log.push(encounter.enemy+" mutation phase: "+mutationPhase+"!");
 let telegraph=false,reply=0,targetId=null,aoe=false,mutationAbility=null;
 if(enemyHP>0){
  const round=turn+1;
  const heavy=Boolean(encounter.boss&&round%4===0);
  telegraph=Boolean(encounter.boss&&round%4===3);
  if(stunned){log.push(encounter.enemy+" was stunned!");}
  else if(heavy){
   aoe=true;
   const living=units.filter(u=>u.hp>0);
   const total=Math.max(1,integer(encounter.power*(.35+.12*boundedChance(random))*(phase==="ENRAGED"?1.35:1)*(1-defence)));
   for(const u of living){
    const mitigation=["Tank","Defender","Guardian"].includes(u.role)?.72:1;
    const dealt=Math.max(1,integer(total*mitigation*setIncomingMultiplier(u.setBonus?.proc)/Math.max(1,living.length)));
    const hit=Math.min(dealt,u.hp);u.hp-=hit;reply+=hit;
   }
   log.push(encounter.enemy+" unleashed "+(phase==="ENRAGED"?"ENRAGED ":"")+"GUARDIAN SWEEP · "+reply+" damage");
  }else{
   const living=units.filter(u=>u.hp>0);
   const tanks=living.filter(u=>["Tank","Defender","Guardian"].includes(u.role));
   const pool=tanks.length&&boundedChance(random)<.7?tanks:living;
   const target=pool[Math.floor(boundedChance(random)*pool.length)];
   if(target){
    targetId=target.id;
    const effect=abilityEffect(target.skill,turn,enemyHP/combat.enemyMax);
    const mitigation=["Tank","Defender","Guardian"].includes(target.role)?.84:1;
    const requested=Math.max(1,integer(encounter.power*(.27+boundedChance(random)*.13)*(phase==="ENRAGED"?1.3:1)*(1-defence)*(1-Math.min(.45,effect.guard||0))*mitigation*setIncomingMultiplier(target.setBonus?.proc)));
    const hit=Math.min(target.hp,requested);target.hp-=hit;reply=hit;
    log.push(encounter.enemy+" attacked "+target.name+" for "+hit);
   }
  }
  if(mutation&& !stunned){
   const targets=units.filter(u=>u.hp>0);
   const hurt=(u,requested)=>{
    const applied=Math.min(u.hp,Math.max(1,integer(requested*setIncomingMultiplier(u.setBonus?.proc)*(mutationPhase==="ENRAGED"?1.32:mutationPhase==="FRACTURED"?1.12:1))));
    u.hp-=applied;reply+=applied;
    return applied;
   };
   if(mutation.special==="twin-jaws"&&round%3===2&&targets.length){
    // Both heads retaliate independently against up to two pack members.
    for(const u of targets.slice(0,2))hurt(u,encounter.power*.16*(1-defence));
    mutationAbility=mutation.attackName;aoe=true;
   }else if(mutation.special==="venom-flood"&&round%3===0&&targets.length){
    for(const u of targets)hurt(u,u.max*.085);
    mutationAbility=mutation.attackName;aoe=true;
   }else if(mutation.special==="iron-carapace"&&round%4===2&&targets.length){
    for(const u of targets)hurt(u,encounter.power*.12*(1-defence)/targets.length);
    mutationAbility=mutation.attackName;aoe=true;
   }else if(mutation.special==="predator-frenzy"&&round%3===1&&targets.length){
    hurt(targets[0],encounter.power*.24*(phase==="ENRAGED"?1.5:1)*(1-defence));
    mutationAbility=mutation.attackName;
   }else if(mutation.special==="frost-howl"&&round%4===2&&targets.length){
    for(const u of targets)hurt(u,u.max*.11);
    mutationAbility=mutation.attackName;aoe=true;
   }else if(camouflage){
    mutationAbility=mutation.attackName;
   }
   if(mutationAbility)log.push(mutation.name+" unleashed "+mutationAbility+"!");
  }
  if(telegraph)log.push("WARNING: Guardian sweep incoming next round!");
  if(phase==="ENRAGED"&&combat.bossPhase!=="ENRAGED")log.push("BOSS ENRAGED! Attacks deal more damage.");
 }
 const heroHP=units.reduce((n,u)=>n+u.hp,0),won=enemyHP===0,lost=heroHP===0;
 if(won)log.push("VICTORY — rewards collected!");
 if(lost)log.push("DEFEAT — upgrade your party");
 return {...combat,turn:turn+1,units,heroHP,enemyHP,ended:won||lost,victory:won,bossPhase:phase,mutationPhase,telegraph,
   feed:[...combat.feed,...log].slice(-8),
   last:{damage,reply,heal,stunned,lead:attacks.at(-1)?.id||null,targetId,aoe,attacks,telegraph,phase,mutationAbility}};
}
