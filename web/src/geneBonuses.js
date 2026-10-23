/** Tiny gene-stat helpers shared by startup combat without loading the Hatchery engine. */
const GENES=Object.freeze({
 apex:{attack:.08,hp:0},
 shell:{attack:0,hp:.10},
 adapt:{attack:.04,hp:.04}
});
export const speciesIdOf=dino=>dino?.speciesId||dino?.id;
export function geneBonuses(dino){
 const genes=Array.isArray(dino?.genes)?dino.genes:[];
 return genes.reduce((acc,id)=>{const gene=GENES[id];if(gene){acc.attack+=gene.attack;acc.hp+=gene.hp;}return acc;},{attack:1,hp:1});
}
