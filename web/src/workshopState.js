import {ANCIENT_RELIC_RECIPES} from './ancientRelics.js';
import {craftingDuration} from './facilityState.js';
export const CRAFT_QUANTITIES=[1,5,10];
export const RECIPES=[
 {id:'field-tonic',name:'Field Tonic',level:1,stage:1,seconds:30,xp:20,cost:{bones:250,herbs:8,stones:0},output:'tonic'},
 {id:'razor-claws',name:'Razor Claws',level:1,stage:1,seconds:45,xp:20,cost:{bones:220,herbs:0,stones:5},output:'claws'},
 {id:'scale-guard',name:'Scale Guard',level:1,stage:1,seconds:45,xp:20,cost:{bones:180,herbs:8,stones:0},output:'guard'},
 {id:'flint-kit',name:'Flint Fangs',level:1,stage:1,seconds:40,xp:20,cost:{bones:90,herbs:0,stones:3},gear:'flint-fangs'},
 {id:'bone-kit',name:'Bone Claws',level:5,stage:1,seconds:60,xp:30,cost:{bones:140,herbs:0,stones:5},gear:'bone-claws'},
 {id:'stone-kit',name:'Stone Shell',level:5,stage:1,seconds:60,xp:30,cost:{bones:140,herbs:0,stones:6},gear:'stone-shell'},
 {id:'iron-kit',name:'Iron Scales',level:10,stage:10,seconds:90,xp:50,cost:{bones:650,herbs:0,stones:20},gear:'iron-scales'},
 {id:'emblem-kit',name:'Guardian Emblem',level:20,stage:10,seconds:120,xp:70,cost:{bones:800,herbs:12,stones:10},gear:'guardian-emblem'},
 // Standard equipment only: mutant sets and expedition artifacts remain hunt rewards.
 {id:'bark-kit',name:'Bark Plating',level:1,stage:1,seconds:40,xp:20,cost:{bones:90,herbs:6,stones:3},gear:'bark-plating'},
 {id:'amber-kit',name:'Ancient Amber',level:1,stage:1,seconds:45,xp:20,cost:{bones:110,herbs:6,stones:4},gear:'old-amber'},
 {id:'fern-kit',name:'Fern Talisman',level:5,stage:1,seconds:60,xp:30,cost:{bones:125,herbs:8,stones:3},gear:'fern-talisman'},
 {id:'talons-kit',name:'Serrated Talons',level:10,stage:10,seconds:90,xp:50,cost:{bones:650,herbs:4,stones:18},gear:'serrated-blade'},
 {id:'ember-kit',name:'Emberjaw',level:25,stage:55,seconds:180,xp:120,cost:{bones:2200,herbs:20,stones:45},gear:'ember-jaw'},
 {id:'lava-kit',name:'Lava Harness',level:25,stage:55,seconds:180,xp:120,cost:{bones:2200,herbs:20,stones:55},gear:'lava-harness'},
 {id:'heart-kit',name:'Sunken Heart',level:30,stage:80,seconds:240,xp:170,cost:{bones:2800,herbs:45,stones:45},gear:'sunken-heart'},
 {id:'tidal-kit',name:'Tidal Ripper',level:35,stage:100,seconds:300,xp:230,cost:{bones:3600,herbs:30,stones:80},gear:'tidal-ripper'},
 {id:'glacier-kit',name:'Glacier Mail',level:35,stage:125,seconds:300,xp:230,cost:{bones:3600,herbs:35,stones:100},gear:'glacier-mail'},
 {id:'winter-kit',name:'Winter Sigil',level:40,stage:155,seconds:420,xp:320,cost:{bones:4200,herbs:70,stones:80},gear:'winter-sigil'},
 {id:'sovereign-kit',name:'Prime Sovereign Fang',level:45,stage:190,seconds:540,xp:450,cost:{bones:8000,herbs:60,stones:160},gear:'prime-fang'},
 {id:'carapace-kit',name:'Primordial Carapace',level:45,stage:190,seconds:540,xp:450,cost:{bones:8000,herbs:70,stones:200},gear:'primordial-carapace'},
 {id:'crown-kit',name:'Prime Crown',level:50,stage:220,seconds:600,xp:500,cost:{bones:10000,herbs:120,stones:180},gear:'prime-crown'},
 ...ANCIENT_RELIC_RECIPES,
 {id:'archive-tonic',name:'Archive Field Tonic',researchRecipe:true,level:5,stage:1,seconds:45,xp:25,cost:{bones:250,herbs:4,stones:0,insight:2},output:'tonic'}
];
const int=(value,max)=>Number.isSafeInteger(value)&&value>=0?Math.min(max,value):0;
export const CRAFTING_QUEUE_MAX=3;
export const freshWorkshop=()=>({serial:0,tonics:0,job:null,queue:[],goal:null});
function validJob(raw,serialLimit){
 const r=RECIPES.find(x=>x.id===raw?.recipeId);
 if(!r||!CRAFT_QUANTITIES.includes(raw.quantity)||!Number.isSafeInteger(raw.startedAt)||raw.startedAt<0||
  !Number.isSafeInteger(raw.serial)||raw.serial<1||raw.serial>serialLimit)return null;
 const benchLevel=raw.benchLevel===undefined?0:raw.benchLevel;
 if(!Number.isSafeInteger(benchLevel)||benchLevel<0||benchLevel>3)return null;
 const allowed=[0,5,10,15].map(percent=>craftingDuration(r.seconds*1000,percent,benchLevel));
 if(!allowed.includes(raw.unitMs))return null;
 const id='order-'+raw.serial+'-'+raw.startedAt.toString(36);
 if(raw.id!==id||!Number.isSafeInteger(raw.readyAt)||raw.readyAt!==raw.startedAt+raw.unitMs*raw.quantity)return null;
 return {id,serial:raw.serial,recipeId:r.id,quantity:raw.quantity,startedAt:raw.startedAt,unitMs:raw.unitMs,readyAt:raw.readyAt,...(benchLevel?{benchLevel}:{})};
}
export function normalizeWorkshop(raw){
 const result={serial:int(raw?.serial,1000000000),tonics:int(raw?.tonics,1000000),job:null,queue:[],goal:null};
 const goal=raw?.goal;
 if(RECIPES.some(r=>r.id===goal?.recipeId)&&CRAFT_QUANTITIES.includes(goal.quantity))result.goal={recipeId:goal.recipeId,quantity:goal.quantity};
 const hasQueue=Array.isArray(raw?.queue);
 const source=hasQueue?raw.queue:(raw?.job?[raw.job]:[]);
 // The legacy job field remains a tamper-protected alias for queue slot one.
 // If an imported save supplies both and they disagree, discard reward-bearing work.
 if(hasQueue&&raw?.job!==undefined){
  const alias=raw.job===null?null:validJob(raw.job,result.serial);
  const first=source[0]?validJob(source[0],result.serial):null;
  if((raw.job!==null&&!alias)||Boolean(alias)!==Boolean(first)||(alias&&first&&alias.id!==first.id))return result;
 }
 const seen=new Set();
 for(const candidate of source.slice(0,CRAFTING_QUEUE_MAX)){
  const job=validJob(candidate,result.serial);
  if(!job||seen.has(job.serial))continue;
  seen.add(job.serial);result.queue.push(job);
 }
 result.queue.sort((a,b)=>a.serial-b.serial);
 result.job=result.queue[0]||null;
 return result;
}
