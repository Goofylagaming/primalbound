/** Shared navigation labels and timers; no game-state selectors are loaded here. */
export const OUTPOST_NAV = [
 {label:'Fieldwork', items:[['overview','Trail Map','MapPin'],['outpost','Outpost','LayoutDashboard'],['world','Expedition','Compass'],['operations','Expedition Operations','Compass'],['rift','Ancient Rift','Flame'],['training','Training Grounds','Target'],['camp','Homestead','Pickaxe'],['contracts','Field Contracts','CalendarDays'],['resources','Resource Guide','BookOpen'],['dungeons','Dungeons','Castle'],['hunts','Titan Hunts','Swords']]},
 {label:'Your creatures', items:[['roster','Sanctuary','PawPrint'],['codex','Creature Codex','BookOpen'],['growth','Growth','Sprout'],['equipment','Armoury','Shield'],['hatchery','Hatchery','Egg'],['talents','Talents','Star']]},
 {label:'Research & records', items:[['community','Community','Trophy'],['profile','Expedition Profile','Trophy'],['journal','Expedition Journal','BookOpen'],['mutations','Gene Traits','Dna'],['genetics','DNA Lab','FlaskConical'],['forge','Prime Forge','Flame'],['legacy','Legacy & Saves','BookOpen']]}
];
export const PHONE_BAR=["overview","world","camp","roster","journal"];
export const PRIMARY_NAV=[["overview","Map"],["outpost","Outpost"],["world","Explore"],["camp","Homestead"],["roster","Sanctuary"],["journal","Journey"],["genetics","DNA Lab"],["operations","Operations"]].map(([id,short])=>{
 const [,label,icon]=OUTPOST_NAV.flatMap(group=>group.items).find(item=>item[0]===id);
 return [id,short,label,icon];
});
export function formatWait(ms) {
 const seconds=Math.max(0,Math.ceil((Number(ms)||0)/1000));
 if(seconds>=3600)return `${Math.floor(seconds/3600)}h ${Math.floor(seconds%3600/60)}m`;
 if(seconds>=60)return `${Math.floor(seconds/60)}m ${String(seconds%60).padStart(2,'0')}s`;
 return `${seconds}s`;
}
