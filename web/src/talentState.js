import {validCompanionName} from './companionName.js';
export const TALENT_BRANCHES=[
 {id:"ferocity",name:"Ferocity",icon:"⚔️",perRank:"+6% attack",description:"Train lethal strikes and relentless hunting",maxRank:5},
 {id:"fortitude",name:"Fortitude",icon:"🛡️",perRank:"+8% health",description:"Protect your pack with rugged endurance",maxRank:5},
 {id:"instinct",name:"Survival Instinct",icon:"✨",perRank:"+3% attack & health; periodic recovery",description:"Adapt, outlast and regenerate every four rounds",maxRank:5}
];

const safeInt=(n,max=1000000)=>Math.min(max,Math.max(0,Math.floor(Number(n)||0)));
export function normalizeTalents(raw,maxPoints=10){
 const entries=raw&&typeof raw==="object"?raw:{};
 let remaining=safeInt(maxPoints,10);
 const result={};
 for(const branch of TALENT_BRANCHES){
  const rank=Math.min(safeInt(entries[branch.id],branch.maxRank),remaining);
  result[branch.id]=rank;
  remaining-=rank;
 }
 return result;
}
export const TALENT_BUILD_LIMIT=3;
export const talentRanks=raw=>{const normalized=normalizeTalents(raw);return TALENT_BRANCHES.map(b=>normalized[b.id]);};
export const validTalentRanks=ranks=>Array.isArray(ranks)&&ranks.length===TALENT_BRANCHES.length&&ranks.every((rank,i)=>Number.isSafeInteger(rank)&&rank>=0&&rank<=TALENT_BRANCHES[i].maxRank)&&ranks.reduce((a,b)=>a+b,0)<=10;
export const ranksToTalents=ranks=>Object.fromEntries(TALENT_BRANCHES.map((b,i)=>[b.id,ranks[i]]));
export const talentBuildToken=build=>build?JSON.stringify([build.slot,build.name,build.ranks]):null;
export function normalizeTalentBuilds(raw){
 const slots=new Set();return (Array.isArray(raw)?raw:[]).filter(build=>{
  if(!build||!Number.isSafeInteger(build.slot)||build.slot<0||build.slot>=TALENT_BUILD_LIMIT||slots.has(build.slot)||!validCompanionName(build.name)||!validTalentRanks(build.ranks))return false;
  slots.add(build.slot);return true;
 }).slice(0,TALENT_BUILD_LIMIT).map(build=>({slot:build.slot,name:build.name,ranks:[...build.ranks]})).sort((a,b)=>a.slot-b.slot);
}
