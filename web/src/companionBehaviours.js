import {specialisationSchema} from './fieldSpecialisationState.js';
import {speciesForDino} from './game.js';
import {specialisationReason,SPECIALISATION_ROLES} from './specialisationState.js';
import {BEHAVIOURS} from './behaviourState.js';
export function behaviourOf(dino){return BEHAVIOURS.includes(dino?.behaviour)?dino.behaviour:'instinctive';}
export const COMPANION_BEHAVIOURS=[
 {id:'instinctive',name:'Instinctive',description:'Existing instincts. Normal damage and lowest-health-percentage healing priority.'},
 {id:'bold',name:'Bold',description:'Deal 5% more damage and take 5% more damage. A riskier approach; base Attack and Health stay the same.'},
 {id:'watchful',name:'Watchful',description:'Deal 5% less damage and take 5% less damage. Safer hits, slower fights; base Attack and Health stay the same.'},
 {id:'sentinel',name:'Sentinel',description:'Guard roles at 25% natural Growth: take 10% less damage in Frontline, but deal 5% less damage in every position.'},
 {id:'finisher',name:'Finisher',description:'Hunting roles at 25% natural Growth: deal 12% more damage when the enemy has 35% Health or less, but 5% less above it.'},
 {id:'triage',name:'Triage specialist',description:'Support roles at 25% natural Growth: existing healing restores 15% more below half Health, but 10% less otherwise. Grants no healing.'},
 {id:'herbalist',name:'Herbalist',description:'Support roles at 25% natural Growth: Sanctuary Mission Herbs +10%, Stone -10%. Field-only; no combat bonus. Each field focus counts once per crew.'},
 {id:'excavator',name:'Excavator',description:'Guard roles at 25% natural Growth: Sanctuary Mission Stone +10%, Bones -10%. Field-only; no combat bonus. Each field focus counts once per crew.'},
 {id:'quartermaster',name:'Quartermaster',description:'Hunting roles at 25% natural Growth: Sanctuary Mission Bones +10%, Herbs -10%. Field-only; no combat bonus. Each field focus counts once per crew.'},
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
 if(SPECIALISATION_ROLES[choice]&&(save.version??0)<specialisationSchema(choice))return {ok:false,reason:'Update this save before choosing a specialisation.'};
 if(!BEHAVIOURS.includes(choice))return {ok:false,reason:'Choose an available behaviour.'};
 const member=save.dinos.find(d=>d.id===id),gate=specialisationReason(member,choice,speciesForDino);if(gate)return {ok:false,reason:gate};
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

export const behaviourIncomingMultiplier=unit=>behaviourDamageMultiplier(unit.behaviour)*(unit.behaviour==='sentinel'&&unit.position==='frontline'?.9:1);
export const behaviourOutgoingMultiplier=(unit,fraction)=>unit.behaviour==='sentinel'?.95:unit.behaviour==='finisher'?(fraction<=.35?1.12:.95):behaviourDamageMultiplier(unit.behaviour);
export const behaviourHealingMultiplier=(unit,target)=>unit.behaviour==='triage'?(target.hp/target.max<.5?1.15:.9):1;

export const combatSpecialisationReason=dino=>specialisationReason(dino,dino?.behaviour,speciesForDino);
