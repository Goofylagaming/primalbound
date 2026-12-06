/** Format-32 additive progression. Invalid investments are rejected, never reset. */
export const PROGRESSION_GOAL_IDS=['legacy-two-expeditions','legacy-thousand-wins','legacy-rift-ten','mastery-first-tracker','mastery-three-veterans','mastery-first-legend','habitat-first-decoration','habitat-three-decorations','habitat-all-decorations','lineage-five-hatches','lineage-third-generation','lineage-twenty-hatches','collection-fifty-species','collection-hundred-species','collection-six-hybrids'];
export const emptyProgressionPerks=()=>({version:1,legacy:[0,0,0],species:{},habitats:[0,0,0,0,0]});
const int=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const object=x=>x&&typeof x==='object'&&!Array.isArray(x);
export const masteryPoints=wins=>[10,25,50,100,250].filter(n=>Number.isSafeInteger(wins)&&wins>=n).length;
export const pointsUsed=mask=>{let n=0;for(let i=0;i<9;i++)n+=(mask>>i)&1;return n;};
export function legacyPoints(save){
 const j=save?.journey,ids=[...(Array.isArray(j?.earned)?j.earned:[]),...(Array.isArray(j?.claimed)?j.claimed:[])];
 return new Set(ids.filter(id=>PROGRESSION_GOAL_IDS.includes(id))).size;
}
export function validateProgressionPerks(save,catalog){
 const raw=save?.progressionPerks;if(raw===undefined)return;
 const fail=()=>{throw Error('Invalid progression investments. The original save was kept.');};
 if(save.version<32||!object(raw)||Object.keys(raw).sort().join(',')!=='habitats,legacy,species,version'||raw.version!==1||
  !Array.isArray(raw.legacy)||raw.legacy.length!==3||!raw.legacy.every(n=>int(n,5))||raw.legacy.reduce((a,b)=>a+b,0)>legacyPoints(save)||
  !Array.isArray(raw.habitats)||raw.habitats.length!==5||!raw.habitats.every(n=>int(n,3))||!object(raw.species))return fail();
 const allowed=new Set(catalog.filter(s=>s.group!=='Hybrids').map(s=>s.id));
 for(const [id,mask] of Object.entries(raw.species)){
  if(!allowed.has(id)||!int(mask,511)||!mask||pointsUsed(mask)>masteryPoints(save.speciesMastery?.[id]))return fail();
  for(const i of [1,2,4,5,7,8])if((mask&(1<<i))&&!(mask&(1<<(i-1))))return fail();
 }
}
export function savedProgressionPerks(save,catalog){
 validateProgressionPerks(save,catalog);const p=save?.progressionPerks;
 return p?{progressionPerks:{version:1,legacy:[...p.legacy],species:{...p.species},habitats:[...p.habitats]}}:{};
}
/** Battle-only multipliers. Base dinosaur stats and equipment identities never change. */
export function progressionBonuses(dino,save){
 const p=save?.progressionPerks;if(!p)return {attack:1,hp:1};
 const mask=p.species?.[dino?.speciesId||dino?.id]||0;
 const attack=[2,3,4,0,0,0,1,2,3],hp=[0,0,0,3,4,6,1,2,3];
 let a=p.legacy?.[0]||0,h=p.legacy?.[1]||0;
 for(let i=0;i<9;i++)if(mask&(1<<i)){a+=attack[i];h+=hp[i];}
 return {attack:1+a/100,hp:1+h/100};
}
/** Freeze only the selected species' perks with existing expedition snapshots. */
export function snapshotProgression(save,crew){
 if(!save?.progressionPerks)return {};
 const p=save.progressionPerks,ids=new Set(crew.map(id=>{const d=save.dinos?.find(d=>d.id===id);return d?.speciesId||id;}));
 return {progressionPerks:{version:1,legacy:[...p.legacy],species:Object.fromEntries(Object.entries(p.species).filter(([id])=>ids.has(id))),habitats:[...p.habitats]}};
}
