import {autoJourneyNext,settleStamina} from "./progression.js";
import {inventoryCapacity} from "./facilityState.js";
import {savedBehaviour} from './behaviourState.js';
import {combatSpecialisationReason,behaviourIncomingMultiplier,behaviourOutgoingMultiplier,behaviourHealingMultiplier,behaviourHealingTarget} from './companionBehaviours.js';
import {ancientCombatContext,ancientSignature} from './ancientCombat.js';
import {missionAwayIds,missionPartyConflict} from "./missionState.js";
import {enemyAffinity,statusAffinityMultiplier} from "./enemyAffinities.js";
/**
 * Primalbound Combat V2: individual dinosaur health, ability turns, team synergy,
 * targeted retaliation, guardian telegraphs and enrage. Combat state is ephemeral:
 * behaviour choices are copied into each battle; base equipment statistics remain unchanged.
 */
import {speciesForDino,abilityEffect,expeditionAscension,STAGES_PER_TIER} from "./game.js";
import {bossDifficultyFor,bossMechanicFor} from "./encounterMilestones.js";
import {growthBonuses,effectiveGrowthStats,isPrimeActive} from "./growth.js";
import {mutationBonus} from "./endgame.js";
import {geneBonuses,hatchlingAttackBonus} from "./geneBonuses.js";
import {talentBonuses,talentRegen,titanPowerBonus} from "./legacySystems.js";
import {equipmentStats,equipmentSetBonuses} from "./equipmentCatalog.js";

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
export function formationPositionBonus(role,position){
 if(position==="frontline"&&["Tank","Guardian"].includes(role))return {id:"intercept",label:"Interception · 6% less damage",incoming:.06};
 if(position==="frontline"&&role==="Brawler")return {id:"opening-drive",label:"Opening drive · +8% first strike",openingAttack:.08};
 if(position==="centre"&&role==="Support")return {id:"field-support",label:"Field support · +10% healing",healing:.10};
 if((position==="centre"||position==="rear")&&role==="Scout")return {id:"scout-warning",label:"Scout · earlier guardian warning",earlyWarning:true};
 if(position==="rear"&&role==="Hunter")return {id:"finisher",label:"Hunter · +10% against weakened foes",woundedAttack:.10};
 if(position==="rear"&&role==="Ambusher")return {id:"ambush-opening",label:"Ambush · +10% first strike",openingAttack:.10};
 if(position==="centre"&&role==="Defender")return {id:"covering-guard",label:"Covering guard · protect adjacent positions",adjacentDefence:.05};
 return null;
}
export function formationSynergyFor(units){
 const at=position=>units.find(unit=>unit.position===position),frontline=at("frontline"),centre=at("centre"),rear=at("rear");
 if(["Tank","Guardian"].includes(frontline?.role)&&["Hunter","Ambusher"].includes(rear?.role))
  return {id:"guarded-hunt",name:"Guarded Hunt",description:"Frontline protection opens a Rear strike · +4% pack damage",attack:.04};
 if(frontline?.role==="Brawler"&&centre?.role==="Support")
  return {id:"rallying-line",name:"Rallying Line",description:"Centre support amplifies frontline pressure · +4% pack damage",attack:.04};
 return null;
}
export function createBattle(encounter,party,save){
 if(party?.some(d=>combatSpecialisationReason(d)))throw Error('This pack contains an ineligible companion specialisation.');
 if(party?.some(d=>d.retired))throw Error('Return retired companions before entering combat or practice.');
 if(party?.some(d=>missionAwayIds(save).has(d.id)))throw Error("An assigned companion must return from its Sanctuary Mission first.");
 if(!encounter||!party?.length)throw Error("Select an eligible dinosaur pack to enter battle.");
 const ascension=expeditionAscension(save.stage);
 const positions=["frontline","centre","rear"];
 const units=party.filter(d=>d.owned).slice(0,3).map((d,index)=>{
  const species=speciesForDino(d),growth=growthBonuses(d),mutations=mutationBonus(d),genes=geneBonuses(d),talents=talentBonuses(d),base=effectiveGrowthStats(d),equipment=equipmentStats(d.id,save.inventory);
  const max=Math.max(1,integer((base.hp*growth.hp*mutations.hp*genes.hp*talents.hp+equipment.hp)*.55*(1+(save.idle?.guard||0)*.12)*ascension));
  const attack=Math.max(1,integer((base.atk*growth.attack*mutations.attack*genes.attack*talents.attack*titanPowerBonus(save.titans)*(1+hatchlingAttackBonus(d))+equipment.attack)*(isPrimeActive(d)?1.35:1)*(1+(save.idle?.claws||0)*.1)*ascension));
  const role=species?.role||"Fighter",position=positions[index];
  return {id:d.id,name:d.name||species?.name||d.id,speciesId:d.speciesId||d.id,role,diet:species?.diet||"Unknown",position,
   ...savedBehaviour(d),...(equipment.ancientRelic?{ancientRelic:equipment.ancientRelic}:{}),positionBonus:formationPositionBonus(role,position),skill:species?.skill||"",ability:species?.ability||"Basic Attack",hp:max,max,attack,prime:isPrimeActive(d),talentRegen:talents.regen||0,setBonus:equipmentSetBonuses(d.id,save.inventory)};
 });
 if(!units.length)throw Error("Battle requires at least one recruited dinosaur.");
 const baseDifficulty=bossDifficultyFor(encounter),trial=encounter?.primeTrial,frontier=encounter?.primeFrontier,challenge=trial||frontier||encounter.primeAscent||encounter.ancient;
 const difficulty=challenge?{...baseDifficulty,healthMultiplier:baseDifficulty.healthMultiplier*challenge.healthMultiplier,attackMultiplier:baseDifficulty.attackMultiplier*challenge.attackMultiplier}:baseDifficulty;
 const mechanic=challenge?.mechanic||bossMechanicFor(encounter);
 const enemyPower=Math.max(1,integer(encounter.power*difficulty.attackMultiplier));
 const enemyMax=integer((140+encounter.power*3.2)*difficulty.healthMultiplier);
 const heroMax=units.reduce((n,u)=>n+u.max,0);
 const synergies=packSynergies(units),formationSynergy=formationSynergyFor(units);
 return {index:encounter.global,units,heroHP:heroMax,heroMax,enemyHP:enemyMax,enemyMax,enemyPower,turn:0,
  mechanic,mechanicName:mechanic?.name||null,difficulty,groundHazardTurns:0,
  ...(encounter.primeAscent?{primeAscentId:encounter.primeAscent.id}:{}),primeTrialId:trial?.id||null,primeFrontierId:frontier?.id||null,primeMastery:trial?save?.primeTrials?.activeMastery||null:null,
  synergies,formationSynergy,feed:["Your pack enters "+encounter.name,"Enemy approaches: "+encounter.enemy,...units.map(u=>u.name+" takes "+u.position.toUpperCase()+" position"+(u.positionBonus?" · "+u.positionBonus.label:"")),...synergies.map(x=>"TEAM SYNERGY: "+x.name),...(formationSynergy?["FORMATION SYNERGY: "+formationSynergy.name]:[]),...units.flatMap(u=>(u.setBonus?.sets||[]).filter(s=>s.count>=2).map(s=>u.name+" · "+s.name+" "+s.count+"-piece set active"))],
  ended:false,victory:false,last:null,bossPhase:"NORMAL",bossPhaseLabel:encounter.milestone?.id==="tier-apex"?"APEX NORMAL":"NORMAL",
  mutationPhase:encounter.mutation?"GUARDING":null,telegraph:false,telegraphLead:0,telegraphLabel:null,autoNext:null,lootDrops:[]};
}
function primeMasteryMitigation(combat,encounter,units,signatureStrike=false){
 if(!encounter?.primeTrial)return 1;
 if(combat.primeMastery==='ward')return .92;
 if(combat.primeMastery==='disruptor'&&signatureStrike)return .82;
 if(combat.primeMastery==='triple-guard'&&units.length===3&&units.every(unit=>unit.hp>0))return .9;
 return 1;
}
export function advanceBattle(combat,encounter,random=Math.random){
 if(!combat||combat.ended)return combat;
 if(!Array.isArray(combat.units)||!combat.units.length)throw Error("Invalid combat units");
 let units=combat.units.map(u=>({...u}));
 let enemyHP=combat.enemyHP,damage=0,heal=0,stunned=false;
 const log=[],attacks=[],mechanicHits=[];
 const enemyStatuses={...combat.enemyStatuses};
 const vulnerableRounds=combat.vulnerableRounds??0;
 let nextVulnerableRounds=Math.max(0,vulnerableRounds-1);
 const affinity=enemyAffinity(encounter);
 for(const [kind,status] of Object.entries(enemyStatuses)){
  const tick=Math.min(enemyHP,Math.ceil(status.damage/status.rounds));
  enemyHP-=tick;
  damage+=tick;
  if(tick)log.push(kind+" dealt "+tick+" damage.");
  if(status.rounds===1||enemyHP===0)delete enemyStatuses[kind];
  else enemyStatuses[kind]={damage:status.damage-tick,rounds:status.rounds-1};
 }
 const attackBonus=(combat.synergies||[]).reduce((n,x)=>n+(x.attack||0),0);
 const formationAttackBonus=combat.formationSynergy?.attack||0;
 const riposteBonus=encounter?.primeTrial&&combat.primeMastery==='riposte'&&combat.telegraph?0.15:0;
 const defence=Math.min(.65,(combat.synergies||[]).reduce((n,x)=>n+(x.defence||0),0));
 const turn=combat.turn,ancientContext=ancientCombatContext(encounter,combat,units);
 if(ancientContext.label&&ancientContext.label!==combat.ancientPhase)log.push(encounter.enemy+" · "+ancientContext.label);
 const mechanic=encounter?.primeTrial?.mechanic||encounter?.primeFrontier?.mechanic||encounter?.primeAscent?.mechanic||bossMechanicFor(encounter)||combat.mechanic||null;
 const enemyPower=Math.max(1,integer(combat.enemyPower??encounter.power));
 const mutation=encounter.mutation||null;
 const camouflage=mutation?.special==="camouflage"&&turn%4===0;
 const carapace=mutation?.special==="iron-carapace"&&enemyHP/combat.enemyMax>.4;
 if(camouflage)log.push(mutation.name+" faded into the mist — incoming damage reduced!");
 for(const u of units){
  if(u.hp<=0||enemyHP<=0)continue;
  const effect=abilityEffect(u.skill,turn,enemyHP/combat.enemyMax);
  const setEffect=setTurnEffect(u.setBonus?.proc,turn,u.attack,u.max);
  const roll=.78+boundedChance(random)*.42;
  const openingAttack=turn===0?(u.positionBonus?.openingAttack||0):0;
  const weakenedAttack=u.positionBonus?.woundedAttack&&enemyHP/combat.enemyMax<=.5?u.positionBonus.woundedAttack:0;
  const rallyBuff=units.some(support=>support.hp>0&&support.position==="centre"&&support.role==="Support"&&support.skill==="rally"&&(abilityEffect(support.skill,turn,enemyHP/combat.enemyMax).bonus||0)>0)?.04:0;
  const statusKind=u.skill==="bleed"?"Bleed":u.skill==="venom"||u.skill==="venom-flood"?"Poison":null;
  const modifier=(camouflage?.64:carapace?.8:1)*ancientContext.outgoing*behaviourOutgoingMultiplier(u,enemyHP/combat.enemyMax);
  const dealt=Math.max(1,integer((u.attack*(1+(effect.bonus||0)+attackBonus+formationAttackBonus+rallyBuff+openingAttack+weakenedAttack+setEffect.bonus+riposteBonus+(u.ancientRelic==='ash'&&combat.telegraph?.08:0)+(u.ancientRelic==='rift'&&combat.bossPhase==='ENRAGED'?.06:0))*roll+(statusKind?0:effect.dot||0)+setEffect.venom)*modifier*(vulnerableRounds?1.15:1)));
  enemyHP=Math.max(0,enemyHP-dealt);
  damage+=dealt;
  const useAbility=Boolean(effect.stun||effect.heal||(effect.bonus||0)>.19||(effect.dot||0)>0||u.skill==="armorBreak"||(turn%3===0&&["guard","rally","thorns","dodge","regen"].includes(u.skill)));
  attacks.push({id:u.id,name:u.name,damage:dealt,ability:useAbility?u.ability:null});
  const statusDamage=statusKind?integer(effect.dot*modifier*statusAffinityMultiplier(affinity,statusKind)):0;
  if(statusDamage>0&&enemyHP>0){
   enemyStatuses[statusKind]={damage:Math.max(statusDamage,enemyStatuses[statusKind]?.damage??0),rounds:3};
  }
  const appliesVulnerable=u.skill==="armorBreak"&&enemyHP>0;
  if(appliesVulnerable)nextVulnerableRounds=2;
  const damageEffect=statusDamage>0&&enemyHP>0?" · "+statusKind+" for 3 rounds":appliesVulnerable?" · Vulnerable for 2 rounds":"";
  log.push(u.name+(useAbility?" used "+u.ability:" strikes")+" · "+dealt+" damage"+damageEffect+(setEffect.bonus?" · TWINFANG BARRAGE":setEffect.venom?" · VENOMHEART":""));
  if(effect.stun&&enemyHP>0)stunned=true;
  const baseHealing=(u.ancientRelic==='moss'&&turn%4===3?u.max*.025:0)+setEffect.heal+(effect.heal||0)+(turn%4===3?(u.talentRegen||0):0);
  const healing=integer(baseHealing*(1+(u.positionBonus?.healing||0))*(encounter?.primeTrial&&combat.primeMastery==='mender'?1.2:1));
  if(healing>0){
   const target=behaviourHealingTarget(u,units);
   if(target){const actual=Math.min(integer(healing*behaviourHealingMultiplier(u,target)),target.max-target.hp);target.hp+=actual;heal+=actual;if(actual>0)log.push(u.name+" healed "+target.name+" for "+integer(actual)+(setEffect.heal?" · LIFEBLOOM":""));}
  }
 }
 const hpRatio=enemyHP/combat.enemyMax;
 const apex=mechanic?.pattern==="apex";
 const phase=enemyHP<=0?(combat.bossPhase||"NORMAL"):apex?(hpRatio<=.25?"ENRAGED":hpRatio<=.60?"ASCENDED":"NORMAL"):
  encounter.boss&&hpRatio<=.4?"ENRAGED":"NORMAL";
 const phaseDamage=phase==="ENRAGED"?(apex?1.45:1.35):phase==="ASCENDED"?1.16:1;
 const mutationPhase=mutation?(hpRatio>.70?"GUARDING":hpRatio>.40?"FRACTURED":"ENRAGED"):null;
 if(mutationPhase&&combat.mutationPhase!==mutationPhase)log.push(encounter.enemy+" mutation phase: "+mutationPhase+"!");
 if(phase!=="NORMAL"&&combat.bossPhase!==phase)log.push(encounter.enemy+(phase==="ASCENDED"?" entered ASCENDED phase!":" became ENRAGED!"));
 let telegraph=false,telegraphLead=0,telegraphLabel=null,reply=0,targetId=null,aoe=false,mutationAbility=null,mechanicAbility=null;
 let ancientDisorientation=Math.max(0,(combat.ancientDisorientation||0)-1);
 let groundHazardTurns=Math.max(0,Number(combat.groundHazardTurns)||0),newGroundHazardTurns=0;
 if(enemyHP>0){
  const round=turn+1;
  const period=Math.max(2,Number(mechanic?.period)||4);
  const scoutWarning=units.some(u=>u.hp>0&&(u.positionBonus?.earlyWarning||u.ancientRelic==='storm'));telegraphLead=scoutWarning?Math.min(2,period-1):1;
  telegraph=Boolean(encounter.boss&&mechanic&&round%period===period-telegraphLead&&(!stunned||encounter.primeAscent));
  if(!telegraph)telegraphLead=0;
  telegraphLabel=telegraph?mechanic.warning:null;
  const signatureStrike=Boolean(encounter.boss&&mechanic&&round%period===0);
  const living=()=>units.filter(u=>u.hp>0);
  const pickTarget=()=>{
   const active=living(),tanks=active.filter(u=>["Tank","Defender","Guardian"].includes(u.role)),frontGuards=active.filter(u=>u.position==="frontline"&&["Tank","Guardian"].includes(u.role));
   let pool=active;
   if(frontGuards.length)pool=boundedChance(random)<.75?frontGuards:active;
   else if(tanks.length&&boundedChance(random)<.7)pool=tanks;
   return pool[Math.floor(boundedChance(random)*pool.length)]||null;
  };
  const hitTarget=(target,requested,{defencePierce=0,guardPierce=0,roleMultiplier}={})=>{
   if(!target||target.hp<=0)return 0;
   const effect=abilityEffect(target.skill,turn,hpRatio);
   const role=roleMultiplier??(["Tank","Defender","Guardian"].includes(target.role)?.84:1);
   const masteryMitigation=primeMasteryMitigation(combat,encounter,units,signatureStrike);
   const defender=units.find(u=>u.hp>0&&u.position==="centre"&&u.role==="Defender"),adjacentGuard=defender&&target.position!=="centre"?(defender.positionBonus?.adjacentDefence||0):0;
   const formationGuard=Math.min(.2,(target.positionBonus?.incoming||0)+adjacentGuard);
   const dealt=Math.max(1,integer(requested*ancientContext.incoming*(target.ancientRelic==='tidal'&&target.hp/target.max<.4?.9:1)*(1-defence*(1-defencePierce))*(1-Math.min(.45,(effect.guard||0)*(1-guardPierce)))*(1-formationGuard)*role*setIncomingMultiplier(target.setBonus?.proc)*masteryMitigation*behaviourIncomingMultiplier(target)));
   const hit=Math.min(target.hp,dealt);target.hp-=hit;reply+=hit;
   if(signatureStrike)mechanicHits.push({targetId:target.id,position:target.position,damage:hit});
   return hit;
  };
  if(stunned){log.push(encounter.enemy+" was stunned!");}
  else if(signatureStrike){
   mechanicAbility=mechanic.name;
   if(encounter.ancient){
    const special=ancientSignature({encounter,units,power:enemyPower,phaseDamage,hitTarget,pickTarget});targetId=special.targetId;aoe=special.aoe;newGroundHazardTurns=special.hazard;ancientDisorientation=special.disorientation;
    log.push(encounter.enemy+" used "+mechanic.name+" · "+reply+" damage"+(special.disorientation?" · pack disoriented":encounter.ancient.id==="riftback-sovereign"?" · central anchor held firm":""));
   }else if(mechanic.pattern==="lunge"){
    const target=pickTarget();targetId=target?.id||null;
    hitTarget(target,enemyPower*(.52+.10*boundedChance(random))*phaseDamage);
    log.push(encounter.enemy+" used "+mechanic.name+(target?" on "+target.name:"")+" · "+reply+" damage");
   }else if(mechanic.pattern==="cleave"){
    const active=living(),start=active.length?(round-1)%active.length:0;
    const targets=active.length?Array.from({length:Math.min(2,active.length)},(_,i)=>active[(start+i)%active.length]):[];
    for(const target of targets)hitTarget(target,enemyPower*(.22+.06*boundedChance(random))*phaseDamage);
    targetId=targets[0]?.id||null;aoe=targets.length>1;
    log.push(encounter.enemy+" unleashed "+mechanic.name+" · "+reply+" damage");
   }else if(mechanic.pattern==="sunder"){
    const target=pickTarget();targetId=target?.id||null;
    hitTarget(target,enemyPower*(.56+.10*boundedChance(random))*phaseDamage,{defencePierce:.5,guardPierce:.5});
    log.push(encounter.enemy+" broke through pack guard with "+mechanic.name+(target?" against "+target.name:"")+" · "+reply+" damage");
   }else if(mechanic.pattern==="faultline"){
    aoe=true;
    for(const target of living())hitTarget(target,enemyPower*(.12+.04*boundedChance(random))*phaseDamage,{roleMultiplier:["Tank","Defender","Guardian"].includes(target.role)?.72:1});
    newGroundHazardTurns=2;
    log.push(encounter.enemy+" fractured the arena with "+mechanic.name+" · "+reply+" damage; ground remains unstable");
   }else if(mechanic.pattern==="apex"){
    aoe=true;
    for(const target of living())hitTarget(target,enemyPower*(.18+.05*boundedChance(random))*phaseDamage,{defencePierce:.25,roleMultiplier:["Tank","Defender","Guardian"].includes(target.role)?.72:1});
    log.push(encounter.enemy+" unleashed "+mechanic.name+" · "+reply+" damage");
   }
  }else{
   const target=pickTarget();
   if(target){
    targetId=target.id;
    const normalPhase=phase==="ENRAGED"?(apex?1.45:1.3):phase==="ASCENDED"?1.16:1;
    const hit=hitTarget(target,enemyPower*(.27+boundedChance(random)*.13)*normalPhase);
    log.push(encounter.enemy+" attacked "+target.name+" for "+hit);
   }
  }
  if(mutation&& !stunned){
   const targets=living();
   const hurt=(u,requested)=>{
    const masteryMitigation=primeMasteryMitigation(combat,encounter,units,false);
    const applied=Math.min(u.hp,Math.max(1,integer(requested*(u.ancientRelic==='tidal'&&u.hp/u.max<.4?.9:1)*setIncomingMultiplier(u.setBonus?.proc)*(mutationPhase==="ENRAGED"?1.32:mutationPhase==="FRACTURED"?1.12:1)*masteryMitigation*behaviourIncomingMultiplier(u))));
    u.hp-=applied;reply+=applied;
    return applied;
   };
   if(mutation.special==="twin-jaws"&&round%3===2&&targets.length){
    // Both heads retaliate independently against up to two pack members.
    for(const u of targets.slice(0,2))hurt(u,enemyPower*.16*(1-defence));
    mutationAbility=mutation.attackName;aoe=true;
   }else if(mutation.special==="venom-flood"&&round%3===0&&targets.length){
    for(const u of targets)hurt(u,u.max*.085);
    mutationAbility=mutation.attackName;aoe=true;
   }else if(mutation.special==="iron-carapace"&&round%4===2&&targets.length){
    for(const u of targets)hurt(u,enemyPower*.12*(1-defence)/targets.length);
    mutationAbility=mutation.attackName;aoe=true;
   }else if(mutation.special==="predator-frenzy"&&round%3===1&&targets.length){
    hurt(targets[0],enemyPower*.24*phaseDamage*(1-defence));
    mutationAbility=mutation.attackName;
   }else if(mutation.special==="frost-howl"&&round%4===2&&targets.length){
    for(const u of targets)hurt(u,u.max*.11);
    mutationAbility=mutation.attackName;aoe=true;
   }else if(camouflage){
    mutationAbility=mutation.attackName;
   }
   if(mutationAbility)log.push(mutation.name+" unleashed "+mutationAbility+"!");
  }
  if(enemyHP>0&&groundHazardTurns>0){
   let hazardDamage=0;
   for(const target of living()){
    const masteryMitigation=primeMasteryMitigation(combat,encounter,units,false);
    const hit=Math.min(target.hp,Math.max(1,integer(target.max*.035*(target.ancientRelic==='tidal'&&target.hp/target.max<.4?.9:1)*setIncomingMultiplier(target.setBonus?.proc)*masteryMitigation*behaviourIncomingMultiplier(target))));
    target.hp-=hit;reply+=hit;hazardDamage+=hit;
   }
   groundHazardTurns--;
   log.push("Unstable ground dealt "+hazardDamage+" total damage to the pack.");
  }
  if(newGroundHazardTurns>0)groundHazardTurns=newGroundHazardTurns;
  if(telegraph)log.push("WARNING: "+mechanic.warning+" incoming in "+telegraphLead+" round"+(telegraphLead===1?"!":"s!"));
 }
 const heroHP=units.reduce((n,u)=>n+u.hp,0),won=enemyHP===0,lost=heroHP===0;
 if(won||lost)for(const kind of Object.keys(enemyStatuses))delete enemyStatuses[kind];
 if(won)log.push("VICTORY — rewards collected!");
 if(lost)log.push("DEFEAT — upgrade your party");
 const bossPhaseLabel=apex?(phase==="ASCENDED"?"APEX ASCENDED":phase==="ENRAGED"?"ENRAGED APEX":"APEX NORMAL"):
  phase==="ENRAGED"?"ENRAGED BOSS":"NORMAL";
 return {...combat,turn:turn+1,units,heroHP,enemyHP,ended:won||lost,victory:won,bossPhase:phase,bossPhaseLabel:ancientContext.label?(phase==='ENRAGED'?'ENRAGED · ':'')+ancientContext.label:bossPhaseLabel,...(encounter.ancient?{ancientPhase:ancientContext.label,ancientDisorientation}:{}),mutationPhase,telegraph,telegraphLead,telegraphLabel,groundHazardTurns,
   ...(Object.keys(enemyStatuses).length||combat.enemyStatuses?{enemyStatuses}:{}),
   ...(nextVulnerableRounds||vulnerableRounds?{vulnerableRounds:won||lost?0:nextVulnerableRounds}:{}),
   signatureForecast:telegraph?{label:telegraphLabel,rounds:telegraphLead}:combat.signatureForecast?.rounds>1?{...combat.signatureForecast,rounds:combat.signatureForecast.rounds-1}:null,
   feed:[...combat.feed,...log].slice(-8),
   last:{...(mechanicAbility?{mechanicEvent:{name:mechanicAbility,round:turn+1,hits:mechanicHits}}:{}),damage,reply,heal,stunned,lead:attacks.at(-1)?.id||null,targetId,aoe,attacks,telegraph,telegraphLabel,phase,mutationAbility,mechanicAbility,groundHazardTurns}};
}


export function campaignAutoNext(wonStage,next,packPower,save,now,lootCount=0,units=[]){
 if(save.healthStop&&units.length&&units.reduce((sum,unit)=>sum+unit.hp,0)*100<=units.reduce((sum,unit)=>sum+unit.max,0)*save.healthStop)return null;
 if(save.guardianStop&&next?.boss)return null;
 if(save.tierStop&&wonStage%STAGES_PER_TIER===0)return null;
 if(save.staminaStop&&settleStamina(save.stamina,now).value<=save.staminaStop)return null;
 if(save.storageStop&&(save.inventory?.items?.length??0)+lootCount>=Math.ceil(inventoryCapacity(save)*0.9))return null;
 return autoJourneyNext(wonStage,save.stage,next,packPower,save.autoAdvance,save.autoMode);
}
