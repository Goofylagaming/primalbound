import {DUNGEON_IDS} from "./dungeonIds.js";
const object=value=>value&&typeof value==="object"&&!Array.isArray(value);
const count=(value,max=Number.MAX_SAFE_INTEGER)=>Number.isFinite(Number(value))?Math.max(0,Math.min(max,Math.floor(Number(value)))):0;
const rewards=value=>({bones:count(value?.bones,1e12),essence:count(value?.essence,1e9),shards:count(value?.shards,1e9)});
export const freshDungeons=()=>({runs:0,clears:{},best:{},nextId:1,active:null,lastResult:null});

/** Recovery happens only on save loading. Live floor state must not be normalized. */
export function normalizeDungeons(raw){
 const state=freshDungeons();if(!object(raw))return state;
 state.runs=count(raw.runs);state.nextId=Math.max(1,count(raw.nextId));
 for(const id of DUNGEON_IDS){
  if(raw.clears?.[id])state.clears[id]=count(raw.clears[id]);
  if(raw.best?.[id])state.best[id]=count(raw.best[id],5);
 }
 const a=raw.active,party=a?.snapshot?.party,crew=a?.crew;
 if(object(a)&&DUNGEON_IDS.includes(a.dungeonId)&&typeof a.id==="string"&&/^dungeon-[a-z0-9-]{1,100}$/.test(a.id)&&
  Array.isArray(crew)&&crew.length>0&&crew.length<=3&&new Set(crew).size===crew.length&&crew.every(id=>typeof id==="string")&&
  Array.isArray(party)&&party.length===crew.length&&party.every((d,i)=>object(d)&&d.id===crew[i]&&d.owned&&Number.isFinite(d.atk)&&Number.isFinite(d.hp))&&
  object(a.snapshot.save)&&Number.isFinite(a.snapshot.save.stage)&&Array.isArray(a.encounters)&&a.encounters.length===5&&
  a.encounters.every(e=>object(e)&&typeof e.creature==="string"&&Number.isFinite(e.power)&&e.power>0)){
  const cleared=count(a.cleared,5),status=a.floorStarted?"interrupted":cleared===5?"ready":["failed","interrupted"].includes(a.status)?a.status:"active";
  state.active={...a,crew:[...crew],cleared,status,floorStarted:false,reward:rewards(a.reward),
   loot:Array.isArray(a.loot)?a.loot.filter(item=>object(item)&&typeof item.uid==="string"&&typeof item.baseId==="string").slice(0,1):[],
   health:Array.isArray(a.health)?a.health.filter(h=>object(h)&&crew.includes(h.id)&&Number.isFinite(h.hp)&&Number.isFinite(h.max)&&h.max>0).map(h=>({id:h.id,max:h.max,hp:Math.max(0,Math.min(h.max,h.hp))})):null};
 }
 if(state.active&&state.active.cleared>0&&state.active.cleared<5&&(!state.active.health||state.active.health.length!==crew.length||new Set(state.active.health.map(h=>h.id)).size!==crew.length))state.active.status="interrupted";
 if(object(raw.lastResult)&&DUNGEON_IDS.includes(raw.lastResult.dungeonId))state.lastResult={...raw.lastResult,victory:raw.lastResult.victory===true,cleared:count(raw.lastResult.cleared,5),reward:rewards(raw.lastResult.reward),loot:Array.isArray(raw.lastResult.loot)?raw.lastResult.loot.filter(x=>object(x)&&typeof x.baseId==="string").slice(0,1):[]};
 return state;
}
