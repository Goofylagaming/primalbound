import {BEHAVIOURS} from './behaviourState.js';
export function behaviourOf(dino){return BEHAVIOURS.includes(dino?.behaviour)?dino.behaviour:'instinctive';}
export const COMPANION_BEHAVIOURS=[
 {id:'instinctive',name:'Instinctive',description:'Existing instincts. Normal damage and lowest-health-percentage healing priority.'},
 {id:'bold',name:'Bold',description:'Deal 5% more damage and take 5% more damage. A riskier approach; base Attack and Health stay the same.'},
 {id:'watchful',name:'Watchful',description:'Deal 5% less damage and take 5% less damage. Safer hits, slower fights; base Attack and Health stay the same.'},
 {id:'nurturing',name:'Nurturing',description:'Prioritize the living ally missing the most Health when healing. Grants no healing; requires an existing healing effect.'}
];
const list=x=>Array.isArray(x)?x:[];
export function behaviourEditReason(save,id,context={}){
 if(!save.dinos?.some(d=>d.id===id&&d.owned))return 'Choose an owned companion.';
 if(context.battleActive||context.battlePreparing)return 'Close the current battle before changing behaviour.';
 if(list(save.missions?.active).some(j=>list(j.members).includes(id)))return 'Collect or recall this companion’s Sanctuary Mission first.';
 if(list(save.operations?.active?.crew).includes(id)||list(save.dungeons?.active?.crew).includes(id)||list(save.ancientHunts?.active?.snapshot?.crew).includes(id))return 'Finish and collect this companion’s frozen assignment before changing behaviour.';
 return null;
}
export function reviewBehaviour(save,id,choice,context={}){
 const reason=behaviourEditReason(save,id,context);if(reason)return {ok:false,reason};
 if(!BEHAVIOURS.includes(choice))return {ok:false,reason:'Choose an available behaviour.'};
 const before=behaviourOf(save.dinos.find(d=>d.id===id));
 if(before===choice)return {ok:false,reason:'This companion already uses that behaviour.'};
 return {ok:true,review:{id,before,after:choice,token:JSON.stringify([id,before,choice])}};
}
export function applyBehaviour(save,planned,context={}){
 if(!planned?.ok||!planned.review)return {ok:false,reason:'Review a behaviour before applying it.'};
 const old=planned.review,latest=reviewBehaviour(save,old.id,old.after,context);
 if(!latest.ok)return latest;
 if(JSON.stringify(latest.review)!==JSON.stringify(old))return {ok:false,reason:'This companion’s behaviour changed. Review it again.'};
 return {ok:true,save:{...save,dinos:save.dinos.map(d=>{if(d.id!==old.id)return d;const {behaviour,...rest}=d;return old.after==='instinctive'?rest:{...rest,behaviour:old.after};})}};
}
export const behaviourDamageMultiplier=id=>id==='bold'?1.05:id==='watchful'?.95:1;
export function behaviourHealingTarget(unit,units){
 return units.filter(u=>u.hp>0&&u.hp<u.max).sort(unit.behaviour==='nurturing'?(a,b)=>(b.max-b.hp)-(a.max-a.hp):(a,b)=>a.hp/a.max-b.hp/b.max)[0];
}
