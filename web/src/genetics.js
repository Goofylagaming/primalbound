import {MUTANT_BOSSES} from "./mutantBosses.js";
const profiles=[
 ["twin-rex","Two-Headed Tyrant","Bicephalon","Apex","twin-jaws",380,69,1001],
 ["apex-chimera","Rex–Raptor Chimera","Veilstalker","Ambusher","camouflage",285,82,1001],
 ["abyss-splicer","Abyss Splicer","Tidefang","Tank","venom-flood",510,78,2001],
 ["ironjaw","Ironjaw Abomination","Ironhide","Guardian","iron-carapace",640,91,3001],
 ["void-stalker","Void Stalker","Nightfall","Apex","predator-frenzy",530,115,4001],
 ["frosthowl","Frosthowl Leviathan","Frostbane","Support","frost-howl",690,102,5001]
];
export const HYBRID_SPECIES=profiles.map(([bossId,species,name,role,skill,hp,atk,unlock])=>({
 id:"hybrid-"+bossId,bossId,species,name,role,skill,hp,atk,unlock,diet:"Carnivore",
 ability:MUTANT_BOSSES.find(x=>x.id===bossId)?.attackName||"Hybrid Strike",
 rarity:"Legendary",group:"Hybrids",origin:"Primalbound"
}));
const safeInt=n=>Number.isFinite(Number(n))?Math.max(0,Math.min(100000,Math.floor(Number(n)))):0;
export function normalizeGenetics(raw){
 const dna={};for(const boss of MUTANT_BOSSES)dna[boss.id]=safeInt(raw?.dna?.[boss.id]);return {dna};
}
export const dnaKey=e=>"dna-firstclear-"+e.global;
export const dnaAmount=e=>2+Math.floor(Math.max(0,(e?.tier||2)-2)/2);
export function grantMutantDNA(save,encounter){
 if(!encounter?.mutation||!encounter.boss||!Number.isSafeInteger(encounter.global)||
   !Number.isSafeInteger(save?.stage)||save.stage<=encounter.global)
   return {ok:false,reason:"Defeat this mutant guardian to recover DNA."};
 const claimed=Array.isArray(save.claimed)?save.claimed:[];
 const key=dnaKey(encounter);
 if(claimed.includes(key))return {ok:false,reason:"DNA from this guardian already recovered."};
 const genetics=normalizeGenetics(save.genetics),bossId=encounter.mutation.id,amount=dnaAmount(encounter);
 return {ok:true,bossId,amount,save:{...save,claimed:[...claimed,key],
    genetics:{dna:{...genetics.dna,[bossId]:genetics.dna[bossId]+amount}}}};
}
export function eligibleDNAStages(save,encounters){
 const claimed=new Set(save.claimed||[]);
 return encounters.filter(e=>e.mutation&&e.global<save.stage&&!claimed.has(dnaKey(e))).length;
}
export function hybridCost(hybrid){
 const index=HYBRID_SPECIES.findIndex(x=>x.id===hybrid?.id);
 return index<0?null:{dna:6+index*2,shards:20+index*15,bones:120000*Math.pow(3,index)};
}
