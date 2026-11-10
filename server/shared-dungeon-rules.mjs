/** Pure cooperative simulation. No browser save statistics or submitted rewards. */
import {digest,problem,integer} from './community-rules.mjs';
export const DUNGEON_VERSION=1;
export const ROUND_MS=15000;
export const MAX_ROUNDS=40;
export const VAULT_STACK=10;
export const ITEMS=Object.freeze({ironroot:'Ironroot timber',stone:'Guardian stone',rations:'Field rations',tonic:'Recovery tonic'});
export const ORDERS=Object.freeze(['assault','guard','scout','recover','auto']);
export const CAPACITY=Object.freeze([24,48,72,120]);
export const UPGRADE_COSTS=Object.freeze({storehouse:[{credits:20,ironroot:6},{credits:40,ironroot:12},{credits:80,ironroot:24}],workshop:[{credits:10,ironroot:6}]});
export const RECIPES=Object.freeze({rations:{name:'Two field rations',cost:{ironroot:1,stone:1},output:{rations:2}},tonic:{name:'Recovery tonic',cost:{ironroot:2,stone:1},output:{tonic:1}},charm:{name:'Personal Fang Charm (+2 Attack)',cost:{ironroot:3,stone:2},gear:'charm'},armour:{name:'Personal Hide Wrap (+10 Health)',cost:{ironroot:2,stone:3},gear:'armour'}});
export const EMPTY_ITEMS=()=>Object.fromEntries(Object.keys(ITEMS).map(k=>[k,0]));
export const freshLodge=()=>({version:1,revision:0,credits:0,earned:0,storehouse:0,workshop:0,items:EMPTY_ITEMS(),overflow:EMPTY_ITEMS(),stewards:[],active:null});
export const freshExplorer=()=>({version:1,revision:0,xp:0,companion:null,items:EMPTY_ITEMS(),gear:{charm:false,armour:false},active:null});
export const stackCount=items=>Object.values(items).reduce((sum,n)=>sum+Math.ceil(n/VAULT_STACK),0);
export function amount(n){return integer(n,1,1000,'Quantity');}
export function add(items,item,n){integer(items[item],0,1000000000,'Stored quantity');integer(items[item]+n,0,1000000000,'Resulting quantity');items[item]+=n;}
export function stats(explorer){const level=Math.min(10,1+Math.floor(explorer.xp/6));return {level,maxHp:110+level*10+(explorer.gear.armour?10:0)+(explorer.companion?.role==='guardian'?20:0),attack:16+level*2+(explorer.gear.charm?2:0)};}
export function stance(run){return ['charge','ambush','exposed'][parseInt(digest(run.seed+':'+run.round).slice(0,8),16)%3];}
export function enemyHp(run){return (run.route==='dangerous'?95:65)*run.party.length+run.room*25;}
export function defaultOrder(p,enemy){if(p.behaviour==='guardian')return 'guard';if(p.behaviour==='scout')return 'scout';if(p.behaviour==='support')return 'recover';return {charge:'guard',ambush:'scout',exposed:'assault'}[enemy];}
/** All ready members act on ONE shared enemy. One server deadline advances one round. */
export function stepDungeon(run){
 if(run.status!=='active')problem(409,'The shared dungeon has ended.');
 const r=structuredClone(run),enemy=stance(r),events=[],live=r.party.filter(p=>p.hp>0);let guard=null,exposure=false,total=0;
 for(const p of live){
  let order=r.orders[p.memberId]||'auto';if(order==='auto')order=defaultOrder(p,enemy);
  if(p.hp<p.maxHp/2&&p.tonics>0){p.hp=Math.min(p.maxHp,p.hp+35);p.tonics--;events.push(p.name+' used an approved tonic.');}
  if(order==='recover'){
   const ally=live.reduce((a,b)=>a.hp/a.maxHp<b.hp/b.maxHp?a:b);ally.hp=Math.min(ally.maxHp,ally.hp+(p.role==='support'?22:12));total+=Math.ceil(p.attack/3);events.push(p.name+' recovered '+ally.name+'.');
  }else{
   const matched=({charge:'guard',ambush:'scout',exposed:'assault'})[enemy]===order;
   total+=Math.round(p.attack*(matched?1.4:order==='guard'?.65:1));
   if(order==='guard'&&(!guard||p.hp>guard.hp))guard=p;
   if(order==='scout')exposure=true;
   events.push(p.name+': '+order+(matched?' counter':'')+'.');
  }
 }
 if(exposure)total+=live.length*2;
 r.enemyHp=Math.max(0,r.enemyHp-total);
 if(r.enemyHp>0&&live.length){
  const target=guard||live[r.round%live.length],incoming=(r.route==='dangerous'?23:15)+r.room*3;
  target.hp=Math.max(0,target.hp-Math.max(1,Math.round(incoming*(guard?.45:1))));
  events.push(target.name+' absorbed the shared enemy attack'+(guard?' while guarding allies.':'.'));
 }
 r.round++;r.nextAt+=ROUND_MS;r.orders={};r.revision++;
 if(!r.party.some(p=>p.hp>0))r.status='lost';
 else if(r.enemyHp===0){r.cleared++;r.room++;if(r.room===3)r.status='won';else{r.enemyHp=enemyHp(r);events.push('Checkpoint reached. Next shared room.');}}
 if(r.status==='active'&&r.round>=MAX_ROUNDS)r.status='lost';
 r.log=[...r.log,{round:r.round,room:Math.min(3,r.room+1),damage:total,events}].slice(-12);
 return r;
}
export function rewardFor(run){const complete=run.status==='won';return {personal:{ironroot:run.cleared,stone:run.cleared,xp:run.cleared},clan:complete?{credits:run.route==='dangerous'?14:10,ironroot:run.route==='dangerous'?8:6,stone:3}:{credits:0,ironroot:0,stone:0}};}
