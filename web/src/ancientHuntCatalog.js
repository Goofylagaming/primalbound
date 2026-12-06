const profile=(id,name,pattern,period,warning,description)=>Object.freeze({id,name,pattern,period,warning,description});
export const ANCIENT_HUNTS=Object.freeze([
 {id:'moss-crowned-colossus',name:'Moss-Crowned Colossus',biomeId:'verdant-expanse',creature:'brachio',minStage:1001,research:1,fossils:5,analysisCost:5,stamina:25,insight:8,health:3,
  trophy:'Moss-Crowned Crest',relic:'ancient-moss-relic',weakness:'Brace turns shelter the Colossus. Its flank opens before the fourth-round trample; a living frontline guard softens the impact.',
  mechanic:profile('ancient-rootfall','Rootfall Trample','ancient-moss',4,'ROOTFALL TRAMPLE','The Colossus shelters behind root cover, then tramples two companions and leaves unstable ground.')},
 {id:'ashmaw',name:'Ashmaw',biomeId:'ashen-badlands',creature:'giga',minStage:2501,research:1,fossils:15,analysisCost:8,stamina:30,insight:12,health:3,
  trophy:'Ashmaw Ember Crest',relic:'ancient-ash-relic',weakness:'A fourth-round eruption strikes the pack. Ashmaw exhausts itself on the next turn: damage rises and retaliation weakens.',
  mechanic:profile('ancient-eruption','Ashen Eruption','ancient-ash',4,'ASHEN ERUPTION','An eruption hits every living companion. The following turn leaves Ashmaw exhausted and exposed.')},
 {id:'drowned-monarch',name:'Drowned Monarch',biomeId:'drowned-delta',creature:'deino',minStage:4501,research:2,fossils:30,analysisCost:12,stamina:35,insight:18,health:5.5,
  trophy:'Drowned Monarch Crown',relic:'ancient-tidal-relic',weakness:'The Monarch alternates submerged cover with exposed land turns. Its fourth-round ambush targets the most wounded survivor; protect and heal that companion.',
  mechanic:profile('ancient-ambush','Monarch Ambush','ancient-tide',4,'MONARCH AMBUSH','The Monarch alternates water and land pressure and ambushes the most wounded living companion.')},
 {id:'pale-thunderer',name:'Pale Thunderer',biomeId:'frostfang-reach',creature:'ark-mammoth',minStage:6501,research:2,fossils:45,analysisCost:16,stamina:40,insight:24,health:14,
  trophy:'Pale Thunderer Storm Crest',relic:'ancient-storm-relic',weakness:'A frontline Tank or Guardian intercepts the fourth-round charge. After charging, the Thunderer opens a damage window. Scouts in Centre/Rear reveal warnings earlier.',
  mechanic:profile('ancient-charge','Thunder Charge','ancient-storm',4,'THUNDER CHARGE','A devastating charge punishes an unguarded frontline and exposes the Thunderer on the following turn.')},
 {id:'riftback-sovereign',name:'Riftback Sovereign',biomeId:'eternal-prime-rift',creature:'giga',minStage:9001,research:3,fossils:60,analysisCost:24,stamina:45,insight:30,health:24,
  trophy:'Riftback Sovereign Crest',relic:'ancient-rift-relic',weakness:'Every third-round pulse pierces guard and disorients the pack. A living Centre Support, Scout or Defender anchors the formation and prevents disorientation.',
  mechanic:profile('ancient-rift-pulse','Riftback Pulse','ancient-rift',3,'RIFTBACK PULSE','A piercing pulse disorients the pack unless a living central support, scout or defender anchors its position.')}
].map(Object.freeze));
export const ancientHuntOf=id=>ANCIENT_HUNTS.find(hunt=>hunt.id===id)||null;
