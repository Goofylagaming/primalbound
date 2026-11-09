import {recessiveBonuses} from './recessiveState.js';
/** Tiny gene-stat helpers shared by startup combat without loading the Hatchery engine. */
const GENES=Object.freeze({
 apex:{attack:.08,hp:0},
 shell:{attack:0,hp:.10},
 adapt:{attack:.04,hp:.04}
});
export const speciesIdOf=dino=>dino?.speciesId||dino?.id;
export function geneBonuses(dino){
 const inherited=recessiveBonuses(dino);
 const genes=Array.isArray(dino?.genes)?dino.genes:[];
 return genes.reduce((acc,id)=>{const gene=GENES[id];if(gene){acc.attack+=gene.attack;acc.hp+=gene.hp;}return acc;},{attack:1+inherited.attack,hp:1+inherited.hp});
}
/** Bred hatchlings gain +2% Attack at each 10% growth milestone, with maturity bonuses at 75% and 100%. */
export function hatchlingAttackBonus(dino){
 if(typeof dino?.id!=="string"||!dino.id.startsWith("bred-"))return 0;
 const growth=Math.max(1,Math.min(100,Math.floor(Number(dino.level)||1)));
 const maturity=growth>=100?10:growth>=75?5:0;
 return (Math.floor(growth/10)*2+maturity)/100;
}
