import {species} from './game.js';
import {observeJourney} from './journeyState.js';
import {HABITATS,habitatReserves} from './sanctuaryHabitats.js';
import {emptyProgressionPerks,legacyPoints,masteryPoints,pointsUsed,validateProgressionPerks,progressionBonuses} from './progressionPerkState.js';
import {sequenceGenome,RECESSIVE_TRAITS,genotypeLabel} from './recessiveGenetics.js';
export const LEGACY_TRACKS=[{id:'ferocity',name:'Expedition Ferocity',description:'+1% innate Attack per point for every companion in battle.'},{id:'vitality',name:'Expedition Vitality',description:'+1% innate Health per point for every companion in battle.'},{id:'nursery',name:'Nursery Knowledge',description:'1% shorter incubation per point for newly created eggs; the 15-minute floor remains.'}];
export const MASTERY_NODES=[
 {id:'fang',name:'Predator',effect:'+2% innate Attack',parent:null},
 {id:'pursuit',name:'Pursuit',effect:'+3% innate Attack',parent:0},
 {id:'apex',name:'Apex Focus',effect:'+4% innate Attack',parent:1},
 {id:'hide',name:'Warden',effect:'+3% innate Health',parent:null},
 {id:'bulwark',name:'Bulwark',effect:'+4% innate Health',parent:3},
 {id:'ancient',name:'Ancient Guard',effect:'+6% innate Health',parent:4},
 {id:'instinct',name:'Adaptation',effect:'+1% innate Attack and Health',parent:null},
 {id:'adapt',name:'Versatility',effect:'+2% innate Attack and Health',parent:6},
 {id:'balance',name:'Natural Balance',effect:'+3% innate Attack and Health',parent:7}
];
export const HABITAT_UPGRADE_COSTS=[{bones:2000,stones:10},{bones:6000,stones:30},{bones:12000,stones:60}];
export function progressionEditReason(save,context={}){
 if(context.battleActive||context.battlePreparing)return 'Close the current battle before changing progression.';
 if(save.offlineJourney)return 'Resolve or cancel the prepared Offline Journey first.';
 if(save.primeAscent?.active||save.ancientRift?.active||save.operations?.active||save.dungeons?.active||save.ancientHunts?.active||save.missions?.active?.length)return 'Finish and collect active missions, expeditions, hunts, Rift or Ascent sessions before changing progression.';
 return null;
}
export function progressionPerksView(save){
 const current=observeJourney(save);validateProgressionPerks(current,species);
 const p=current.progressionPerks||emptyProgressionPerks(),earned=legacyPoints(current),reserves=habitatReserves(current);
 return {perks:p,legacy:{earned,used:p.legacy.reduce((a,b)=>a+b,0)},habitats:HABITATS.map((id,i)=>({id,level:p.habitats[i],residents:reserves.filter(d=>current.sanctuaryHabitats?.[d.id]===id).length,cost:HABITAT_UPGRADE_COSTS[p.habitats[i]]||null}))};
}
const fail=reason=>({ok:false,reason});
export function reviewProgressionAction(save,request,context={}){
 const reason=progressionEditReason(save,context);if(reason)return fail(reason);
 let current;try{current=observeJourney(save);validateProgressionPerks(current,species);}catch(error){return fail(error.message);}
 const before=current.progressionPerks||emptyProgressionPerks(),after=structuredClone(before),cost={bones:0,stones:0};
 const {kind,key}=request||{};let choice={kind,key},summary='',genome=null,budget=null;
 if(kind==='legacy'){
  const index=LEGACY_TRACKS.findIndex(t=>t.id===key);if(index<0)return fail('Choose a Legacy track.');
  const earned=legacyPoints(current),used=before.legacy.reduce((a,b)=>a+b,0);budget={earned,used};
  if(before.legacy[index]>=5)return fail('This Legacy track is already at its five-point cap.');
  if(used>=earned)return fail('Earn another progression milestone before investing a Legacy point.');
  after.legacy[index]++;summary=LEGACY_TRACKS[index].name+': '+before.legacy[index]+' → '+after.legacy[index]+'. One Legacy point is allocated.';
 }else if(kind==='legacy-reset'){
  choice={kind};if(!before.legacy.some(Boolean))return fail('No Legacy points are allocated.');after.legacy=[0,0,0];summary='Refund all allocated Legacy points. Earned milestones and their rewards are unchanged.';
 }else if(kind==='mastery'||kind==='mastery-reset'){
  const def=species.find(s=>s.id===key&&s.group!=='Hybrids');
  if(!def||!current.dinos.some(d=>d.owned&&(d.speciesId||d.id)===key))return fail('Choose an owned non-hybrid species.');
  const mask=before.species[key]||0,earned=masteryPoints(current.speciesMastery?.[key]),used=pointsUsed(mask);budget={earned,used};
  if(kind==='mastery-reset'){if(!mask)return fail('No mastery nodes are allocated for this species.');delete after.species[key];summary='Refund the '+def.species+' mastery tree. Recorded wins stay unchanged.';}
  else{
   const index=MASTERY_NODES.findIndex(n=>n.id===request.node);if(index<0)return fail('Choose a mastery node.');
   const node=MASTERY_NODES[index];choice.node=node.id;
   if(mask&(1<<index))return fail('This mastery node is already learned.');
   if(node.parent!==null&&!(mask&(1<<node.parent)))return fail('Learn '+MASTERY_NODES[node.parent].name+' first.');
   if(used>=earned)return fail('Reach the next species mastery rank before spending another point.');
   after.species[key]=mask|(1<<index);summary=def.species+' learns '+node.name+': '+node.effect+'. Applies to every individual of this species.';
  }
 }else if(kind==='habitat'){
  const index=HABITATS.indexOf(key);if(index<0)return fail('Choose a habitat.');
  const level=before.habitats[index];if(level>=3)return fail('This habitat is fully upgraded.');
  const residents=habitatReserves(current).filter(d=>current.sanctuaryHabitats?.[d.id]===key).length;
  if(residents<3)return fail('Assign three available reserve residents to this habitat before upgrading it.');
  Object.assign(cost,HABITAT_UPGRADE_COSTS[level]);budget={residents};after.habitats[index]++;
  summary=key+' habitat: level '+level+' → '+(level+1)+'. Each level reduces new-egg incubation by 1% while three reserve residents are available.';
 }else if(kind==='sequence'){
  const d=current.dinos.find(d=>d.id===key&&d.owned);if(!d||d.retired)return fail('Choose an owned, non-retired companion.');
  if(d.level<25)return fail('Reach 25% natural Growth before sequencing this companion.');
  if(d.recessiveGenome!==undefined)return fail('This companion is already sequenced. Its inherited genome cannot be rerolled.');
  genome=sequenceGenome(d);summary='Record '+(d.name||species.find(s=>s.id===(d.speciesId||d.id))?.name||d.id)+': '+RECESSIVE_TRAITS.map((t,i)=>t.name+' '+genotypeLabel(genome[i],t.allele)).join(' · ')+'. Sequencing is free and never rerolls an existing genome.';
  budget={id:d.id,name:d.name||null,level:d.level,owned:d.owned,retired:!!d.retired};
 }else return fail('Unknown progression action.');
 for(const [key,amount] of Object.entries(cost)){const balance=key==='bones'?current.bones:current.idle?.stones;if(amount&&(!Number.isSafeInteger(balance)||balance<amount))return fail('Not enough '+(key==='bones'?'Bones':'Stone')+'. Nothing changed.');}
 const review={choice,before,after,cost,summary,genome,budget};
 return {ok:true,review:{...review,token:JSON.stringify(review)}};
}
/** Rebuild at confirmation. Wallet accrual is never copied from an old quote. */
export function applyProgressionAction(save,planned,context={}){
 if(!planned?.ok||!planned.review)return fail('Review this progression change first.');
 const latest=reviewProgressionAction(save,planned.review.choice,context);if(!latest.ok)return latest;
 if(JSON.stringify(latest.review)!==JSON.stringify(planned.review))return fail('Progression or eligibility changed. Review it again.');
 const current=observeJourney(save),r=latest.review;
 if(r.choice.kind==='sequence')return {ok:true,save:{...current,dinos:current.dinos.map(d=>d.id===r.choice.key?{...d,recessiveGenome:[...r.genome]}:d)},review:r};
 const result={...current,progressionPerks:structuredClone(r.after)};
 if(r.cost.bones)result.bones=current.bones-r.cost.bones;
 if(r.cost.stones)result.idle={...current.idle,stones:current.idle.stones-r.cost.stones};
 return {ok:true,save:result,review:r};
}
export {progressionBonuses};
