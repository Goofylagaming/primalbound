import {TALENT_BUILD_LIMIT,talentRanks,validTalentRanks,ranksToTalents,talentBuildToken,normalizeTalentBuilds} from './talentState.js';
import {earnedTalentPoints,talentBonuses} from './legacySystems.js';
import {validCompanionName} from './companionName.js';
import {normalizeChronicle} from './companionChronicle.js';
export {talentBuildToken};
export const TALENT_TEMPLATES=[{id:'striker',name:'Striker',description:'Ferocity first, then Survival Instinct.'},{id:'bulwark',name:'Bulwark',description:'Fortitude first, then Survival Instinct.'},{id:'balanced',name:'Balanced',description:'Spread earned points across all three branches.'}];
const owned=(save,id)=>save?.dinos?.find(d=>d.id===id&&d.owned);
const list=x=>Array.isArray(x)?x:[];
export function talentEditReason(save,id,context={}){
 if(!owned(save,id))return 'Choose an owned companion.';
 if(context.battleActive||context.battlePreparing)return 'Close the current battle before reallocating talents.';
 if(list(save.missions?.active).some(j=>list(j.members).includes(id)))return 'Collect or recall this companion’s Sanctuary Mission first.';
 if(list(save.operations?.active?.crew).includes(id)||list(save.dungeons?.active?.crew).includes(id)||list(save.ancientHunts?.active?.snapshot?.crew).includes(id))return 'Finish and collect this companion’s frozen assignment before reallocating talents.';
 return null;
}
const buildsFor=(save,id)=>normalizeTalentBuilds(save.companionChronicle?.records?.[id]?.builds);
function writeBuilds(save,id,builds){const state=normalizeChronicle(save.companionChronicle,save.dinos);return {...save,companionChronicle:{...state,records:{...state.records,[id]:{...state.records?.[id],builds}}}};}
export function saveCurrentTalentBuild(save,id,slot,rawName,expected){
 const dino=owned(save,id);if(!dino)return {ok:false,reason:'Choose an owned companion.'};
 if(!Number.isSafeInteger(slot)||slot<0||slot>=TALENT_BUILD_LIMIT)return {ok:false,reason:'Choose one of the three saved-build slots.'};
 const name=typeof rawName==='string'?rawName.trim().replace(/\s+/g,' '):'';if(!validCompanionName(name))return {ok:false,reason:'Use a build name of 2–24 characters without angle brackets or control characters.'};
 const builds=buildsFor(save,id),old=builds.find(b=>b.slot===slot);if(expected!==talentBuildToken(old))return {ok:false,reason:'This saved build changed. Review its slot again.'};
 const build={slot,name,ranks:talentRanks(dino.talents)};
 return {ok:true,save:writeBuilds(save,id,[...builds.filter(b=>b.slot!==slot),build].sort((a,b)=>a.slot-b.slot))};
}
export function removeTalentBuild(save,id,slot,expected){
 if(!owned(save,id))return {ok:false,reason:'Choose an owned companion.'};const builds=buildsFor(save,id),old=builds.find(b=>b.slot===slot);
 if(!old||expected!==talentBuildToken(old))return {ok:false,reason:'This saved build changed. Review its slot again.'};
 return {ok:true,save:writeBuilds(save,id,builds.filter(b=>b.slot!==slot))};
}
function templateRanks(id,points){
 if(!TALENT_TEMPLATES.some(t=>t.id===id))return null;const ranks=[0,0,0];
 for(let n=0;n<points;n++){const i=id==='balanced'?n%3:id==='striker'?(n<5?0:2):(n<5?1:2);ranks[i]++;}return ranks;
}
export function reviewTalentBuild(save,id,choice,context={}){
 const reason=talentEditReason(save,id,context);if(reason)return {ok:false,reason};
 const dino=owned(save,id),earned=earnedTalentPoints(dino),before=talentRanks(dino.talents);let ranks,canonical,name,source=null;
 if(choice?.kind==='custom'){ranks=choice.ranks;canonical={kind:'custom',ranks:Array.isArray(ranks)?[...ranks]:ranks};name='Custom allocation';}
 else if(choice?.kind==='template'){ranks=templateRanks(choice.id,earned);canonical={kind:'template',id:choice.id};name=TALENT_TEMPLATES.find(t=>t.id===choice.id)?.name;}
 else if(choice?.kind==='saved'){const build=buildsFor(save,id).find(b=>b.slot===choice.slot);if(!build)return {ok:false,reason:'That saved build is no longer available.'};ranks=build.ranks;canonical={kind:'saved',slot:build.slot};name=build.name;source=talentBuildToken(build);}
 if(!validTalentRanks(ranks))return {ok:false,reason:'Choose valid ranks, with no more than five per branch and ten points overall.'};
 const spent=ranks.reduce((a,b)=>a+b,0);if(spent>earned)return {ok:false,reason:'This build needs '+spent+' talent point'+(spent===1?'':'s')+'; this companion has earned '+earned+'.'};
 const token=JSON.stringify([id,before,earned,canonical,ranks,source]),after=ranksToTalents(ranks);
 return {ok:true,review:{id,name,choice:canonical,ranks:[...ranks],before:ranksToTalents(before),after,earned,spent,unspent:earned-spent,beforeBonus:talentBonuses(dino),afterBonus:talentBonuses({...dino,talents:after}),token}};
}
export function applyTalentBuild(save,planned,context={}){
 if(!planned?.ok||!planned.review)return {ok:false,reason:'Review the talent changes before applying them.'};
 const expected=planned.review,latest=reviewTalentBuild(save,expected.id,expected.choice,context);if(!latest.ok)return latest;
 if(latest.review.token!==expected.token||JSON.stringify(latest.review.ranks)!==JSON.stringify(expected.ranks))return {ok:false,reason:'This companion or saved build changed. Review the allocation again.'};
 return {ok:true,review:latest.review,save:{...save,dinos:save.dinos.map(d=>d.id===expected.id?{...d,talents:{...latest.review.after}}:d)}};
}
export function talentBuildAction({action,readSave,readContext=()=>({}),setSave}){
 const apply=current=>action.type==='save'?saveCurrentTalentBuild(current,action.id,action.slot,action.name,action.expected):action.type==='remove'?removeTalentBuild(current,action.id,action.slot,action.expected):action.type==='apply'&&action.planned?.review?.id===action.id?applyTalentBuild(current,action.planned,readContext()):{ok:false,reason:'Unknown or mismatched talent build action.'};
 const result=apply(readSave());if(!result.ok)return result;
 setSave(previous=>{const next=apply(previous);return next.ok?next.save:previous;});return result;
}
