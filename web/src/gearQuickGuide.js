import {GEAR_MAX_LEVEL,GEAR_STAT_PER_LEVEL,REGULAR_ENCOUNTER_GEAR_CHANCE,GEAR_UPGRADE_BONES_PER_LEVEL,GEAR_UPGRADE_STONE_PER_LEVEL} from './equipmentCatalog.js';

export const GEAR_QUICK_GUIDE=Object.freeze([
 {id:'fights',title:'Win fights for drops',text:`Regular campaign encounters have a ${Math.round(REGULAR_ENCOUNTER_GEAR_CHANCE*100)}% gear drop chance per run; bosses always drop gear. The loot pool only includes items unlocked by the stage you beat.`,action:'fight'},
 {id:'guardians',title:'Target guardian gear',text:'Tier 2–10 mutant guardian bosses drop pieces from their linked sets. A first clear also awards a one-time tier artifact. The Set Field Guide lists the source stages.',action:'sets'},
 {id:'improve',title:'Craft and upgrade',text:`Craft standard equipment in the Workshop. Each upgrade adds ${Math.round(GEAR_STAT_PER_LEVEL*100)}% of the item’s base stats, costs ${GEAR_UPGRADE_BONES_PER_LEVEL} Bones and ${GEAR_UPGRADE_STONE_PER_LEVEL} Stone per current level, and stops at level ${GEAR_MAX_LEVEL}.`,action:'camp'},
 {id:'pack-prep',title:'Prepare the whole pack for Apex fights',text:'Invest earned talent points, then collect Razor Claws and Scale Guard orders in the Workshop. Each tier adds +10% pack Attack or +12% pack Health. These permanent upgrades work alongside equipment and Growth; use Training Grounds to practise before retrying a boss.',action:'camp'},
 {id:'manage',title:'Compare and protect',text:'Compare the item with your selected dinosaur, use Auto Equip, and lock good pieces against breakdown. Unequipped unlocked extras can be broken down for Bones and Stone.',action:'inventory'}
]);
