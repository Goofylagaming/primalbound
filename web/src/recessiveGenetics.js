import {readRecessiveGenome} from './recessiveState.js';
export const RECESSIVE_TRAITS=[
 {id:'keen',name:'Keen Instinct',allele:'K',effect:'+2% innate Attack',index:0},
 {id:'vigor',name:'Deep Vitality',allele:'V',effect:'+3% innate Health',index:1}
];
export function genotypeLabel(count,allele){return count===2?allele.toLowerCase().repeat(2):count===1?allele+allele.toLowerCase():allele.repeat(2);}
/** Sequencing records a stable founder/carrier result, never a reroll or an expressed bonus. */
export function sequenceGenome(dino){
 const old=readRecessiveGenome(dino?.recessiveGenome);if(old)return old;
 if(typeof dino?.id!=='string'||!dino.id)throw Error('Choose an individual companion.');
 return RECESSIVE_TRAITS.map(trait=>{let h=2166136261;for(const c of 'pb-recessive-v1:'+trait.id+':'+dino.id){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0)%2;});
}
export function recessiveForecast(a,b){
 const first=readRecessiveGenome(a?.recessiveGenome)||[0,0],second=readRecessiveGenome(b?.recessiveGenome)||[0,0];
 return RECESSIVE_TRAITS.map((t,i)=>{const p=first[i]/2,q=second[i]/2;return {...t,first:genotypeLabel(first[i],t.allele),second:genotypeLabel(second[i],t.allele),unsequenced:a?.recessiveGenome===undefined||b?.recessiveGenome===undefined,
  outcomes:[{copies:0,chance:(1-p)*(1-q)},{copies:1,chance:p*(1-q)+(1-p)*q},{copies:2,chance:p*q}]};});
}
export function inheritedRecessives(a,b,random=Math.random){
 if(a?.recessiveGenome===undefined&&b?.recessiveGenome===undefined)return {};
 const parents=[readRecessiveGenome(a?.recessiveGenome)||[0,0],readRecessiveGenome(b?.recessiveGenome)||[0,0]];
 const draw=()=>{const n=random();if(!Number.isFinite(n)||n<0||n>=1)throw Error('A valid inheritance roll is required.');return n;};
 return {recessiveGenome:[0,1].map(i=>parents.reduce((sum,p)=>sum+Number(draw()<p[i]/2),0))};
}
