/** Two diploid loci, stored as counts of recessive alleles: 0=AA, 1=Aa, 2=aa. */
export function readRecessiveGenome(raw){
 if(raw===undefined)return undefined;
 if(!Array.isArray(raw)||raw.length!==2||!raw.every(n=>Number.isInteger(n)&&n>=0&&n<=2))throw Error('Invalid recessive genome. The original save was kept.');
 return [...raw];
}
export function savedRecessiveGenome(dino){const g=readRecessiveGenome(dino?.recessiveGenome);return g?{recessiveGenome:g}:{};}
export function validateRecessiveSave(save){
 for(const d of [...(Array.isArray(save.dinos)?save.dinos:[]),...(Array.isArray(save.hatchery?.eggs)?save.hatchery.eggs:[])]){
  if(d?.recessiveGenome!==undefined&&save.version<32)throw Error('Recessive genomes require save format 32. The original save was kept.');
  readRecessiveGenome(d?.recessiveGenome);
 }
}
export const recessiveBonuses=d=>({attack:d?.recessiveGenome?.[0]===2?.02:0,hp:d?.recessiveGenome?.[1]===2?.03:0});
