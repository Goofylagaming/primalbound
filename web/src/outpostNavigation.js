/** Shared navigation labels and timers; no game-state selectors are loaded here. */
/** The five hubs, in the order the bar shows them. The first place in a hub is where it opens. */
export const HUBS = [
 {id:'world',label:'World', items:[['overview','Trail Map'],['world','Expedition'],['codex','Creature Codex'],['resources','Resource Guide']]},
 {id:'quests',label:'Quests', items:[['journal','Expedition Journal'],['quests','Quest Board'],['contracts','Field Contracts'],['season','Season Zero']]},
 {id:'pack',label:'Pack', items:[['roster','Sanctuary'],['growth','Growth'],['equipment','Armoury'],['talents','Talents'],['hatchery','Hatchery'],['genetics','DNA Lab'],['mutations','Gene Traits'],['forge','Prime Forge']]},
 {id:'town',label:'Town & Home', items:[['outpost','Town'],['camp','Homestead'],['operations','Expedition Operations']]},
 {id:'challenges',label:'Challenges', items:[['dungeons','Dungeons'],['hunts','Titan Hunts'],['training','Training Grounds'],['rift','Ancient Rift']]}
];
export const OUTPOST_NAV = [...HUBS,
 {id:'account',label:'Help & account', items:[['help','Help'],['community','Community'],['profile','Expedition Profile'],['legacy','Legacy & Saves']]}
];
export const pageTitle=page=>page==='events'?'Event controls':OUTPOST_NAV.flatMap(group=>group.items).find(item=>item[0]===page)?.[1]||'Trail Map';
/** Season Zero is a view of the operations screen, so the page on show can carry either name. */
export const pageOnShow=(tab,view,gate)=>tab==='operations'&&(view==='season'||gate?.('operations'))?'season':tab;
export const hubFor=page=>HUBS.find(hub=>hub.items.some(item=>item[0]===page))||null;
/** A hub opens with its first place. Quests always has Season Zero, so it never locks. */
export function hubEntry(hub,gate){
 const lock=hub.id==='quests'?null:gate?.(hub.items[0][0])||null;
 return {lock,target:lock?hub.items[0][0]:hub.items.find(item=>!gate?.(item[0]))?.[0]};
}
export function formatWait(ms) {
 const seconds=Math.max(0,Math.ceil((Number(ms)||0)/1000));
 if(seconds>=3600)return `${Math.floor(seconds/3600)}h ${Math.floor(seconds%3600/60)}m`;
 if(seconds>=60)return `${Math.floor(seconds/60)}m ${String(seconds%60).padStart(2,'0')}s`;
 return `${seconds}s`;
}
