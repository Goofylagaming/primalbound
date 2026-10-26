/**
 * Fictional Primalbound genetic anomalies. Their combinations, names, profiles
 * and attack mechanics are original to this project (not imported ARK assets).
 * Tier 1 keeps its existing enemies exactly; new mutations start in Tier 2.
 */
export const MUTANT_BOSSES=[
 {id:"twin-rex",name:"THE TWO-HEADED TYRANT",kind:"Twin-headed Tyrannosaurus",parts:["rex","rex"],portrait:"rex",
  special:"twin-jaws",attackName:"Twin Fang Barrage",description:"Two independent Rex jaws strike different targets.",threat:1.42,bonus:1.48},
 {id:"apex-chimera",name:"THE REX-RAPTOR CHIMERA",kind:"Rex + Raptor hybrid",parts:["rex","raptor"],portrait:"rex",
  special:"camouflage",attackName:"Predator Veil",description:"Raptor agility and Rex power combine with camouflage.",threat:1.49,bonus:1.55},
 {id:"abyss-splicer",name:"THE ABYSS SPLICER",kind:"Spinosaurus + Deinosuchus",parts:["spino","deino"],portrait:"spino",
  special:"venom-flood",attackName:"Venom Tide",description:"Caustic aquatic attacks damage the entire pack.",threat:1.46,bonus:1.5},
 {id:"ironjaw",name:"THE IRONJAW ABOMINATION",kind:"Ankylosaurus + Tyrannosaurus",parts:["anky","rex"],portrait:"anky",
  special:"iron-carapace",attackName:"Iron Carapace",description:"Armoured mutant resists attacks and deals crushing blows.",threat:1.55,bonus:1.63},
 {id:"void-stalker",name:"THE VOID STALKER",kind:"Giganotosaurus + Troodon",parts:["giga","troodon"],portrait:"giga",
  special:"predator-frenzy",attackName:"Rift Frenzy",description:"Rapid savage strikes grow stronger in the final phase.",threat:1.48,bonus:1.51},
 {id:"frosthowl",name:"THE FROSTHOWL LEVIATHAN",kind:"Yutyrannus + Tyrannosaurus",parts:["ark-yutyrannus","rex"],portrait:"ark-yutyrannus",
  special:"frost-howl",attackName:"Shattering Howl",description:"A deafening cry fractures the pack's defences.",threat:1.52,bonus:1.57}
];
export function mutantForStage(tierIndex,biomeIndex,level){
 // Every tier has a mix of normal guardians and mutations; keep Tier 10's
 // stage 10,000 Primalbound Emperor as the named final story encounter.
 if(!Number.isInteger(tierIndex)||tierIndex<1||tierIndex>=10)return null;
 if(!Number.isInteger(biomeIndex)||biomeIndex<0||biomeIndex>=20)return null;
 if(![20,40,50].includes(level))return null;
 if(level===50&&biomeIndex%4!==0)return null;
 if(tierIndex===9&&biomeIndex===19&&level===50)return null;
 return MUTANT_BOSSES[(tierIndex*7+biomeIndex*3+level/10)%MUTANT_BOSSES.length];
}
