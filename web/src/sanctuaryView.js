import {talentBonuses} from "./legacySystems.js";
import {missionAwayIds} from "./missionState.js";
import {speciesForDino,recruitCost} from './game.js';
import {growthPercent,growthBonuses,effectiveGrowthStats} from './growth.js';
import {geneBonuses} from './breeding.js';
import {hatchlingAttackBonus} from './geneBonuses.js';
import {mutationBonus} from './endgame.js';
import {equipmentStats} from './equipmentCatalog.js';
import {companionFavourites} from './companionShortlist.js';
export const SANCTUARY_PAGE_SIZE=24;
export const SANCTUARY_FILTERS=['All','Favourites','Retired','Owned','On mission','Reserve','Active pack','Recruitable','Expanded roster','Hybrids','Dinosaurs','Fliers','Oceans','Mammals','Deepwilds','Carnivore','Herbivore','Omnivore'];
export const SANCTUARY_SORTS=['Unlock order','Favourites first','Name','Growth','Rarity'];
const ranks={Common:0,Rare:1,Epic:2,Legendary:3};
export function companionCardStats(dino,inventory){
 const base=effectiveGrowthStats(dino),growth=growthBonuses(dino),genes=geneBonuses(dino),mutations=mutationBonus(dino),gear=equipmentStats(dino.id,inventory);
 const hatchlingBonus=hatchlingAttackBonus(dino),talents=talentBonuses(dino);
 return {attack:Math.round(base.atk*growth.attack*genes.attack*mutations.attack*talents.attack*(1+hatchlingBonus))+gear.attack,
  hp:Math.round(base.hp*growth.hp*genes.hp*mutations.hp*talents.hp)+gear.hp};
}
/** Bound rendering to 24 cards. Search includes player-named hatchlings. */
export function sanctuaryView(save,{filter='All',query='',sort='Unlock order',page=1,focusId=null}={}){
 const away=missionAwayIds(save),favourites=companionFavourites(save);
 const term=String(query).trim().toLocaleLowerCase('en-AU');
 const roster=(Array.isArray(save?.dinos)?save.dinos:[]).map(d=>({d,s:speciesForDino(d)})).filter(x=>x.s);
 const filtered=roster.filter(({d,s})=>{
  const matches=filter==='Retired'&&d.owned&&d.retired||filter==='Favourites'&&favourites.has(d.id)||filter==='On mission'&&away.has(d.id)||filter==='Reserve'&&d.owned&&!d.retired&&!away.has(d.id)&&!save.active.includes(d.id)||filter==='All'||filter==='Owned'&&d.owned||filter==='Active pack'&&save.active.includes(d.id)||
   filter==='Recruitable'&&!d.owned&&s.group!=='Hybrids'&&save.stage>=s.unlock||
   filter==='Expanded roster'&&s.id.startsWith('ark-')||s.group===filter||s.diet===filter;
  return matches&&[d.name,s.name,s.species].some(name=>String(name||'').toLocaleLowerCase('en-AU').includes(term));
 });
 filtered.sort((a,b)=>{
  const tie=()=>a.s.unlock-b.s.unlock||a.s.species.localeCompare(b.s.species)||a.d.id.localeCompare(b.d.id);
  if(sort==='Favourites first')return Number(favourites.has(b.d.id))-Number(favourites.has(a.d.id))||tie();
  if(sort==='Name')return (a.d.name||a.s.name).localeCompare(b.d.name||b.s.name)||tie();
  if(sort==='Growth')return growthPercent(b.d)-growthPercent(a.d)||tie();
  if(sort==='Rarity')return (ranks[b.s.rarity]||0)-(ranks[a.s.rarity]||0)||tie();
  return tie();
 });
 const pages=Math.max(1,Math.ceil(filtered.length/SANCTUARY_PAGE_SIZE));
 const focused=focusId===null?-1:filtered.findIndex(row=>row.d.id===focusId),requested=focused>=0?Math.floor(focused/SANCTUARY_PAGE_SIZE)+1:page;
 const selected=Number.isFinite(requested)?Math.max(1,Math.min(pages,Math.floor(requested))):1,start=(selected-1)*SANCTUARY_PAGE_SIZE;
 return {items:filtered.slice(start,start+SANCTUARY_PAGE_SIZE).map(({d,s})=>({dino:d,species:s,cost:recruitCost(s)})),
  total:filtered.length,page:selected,pages,from:filtered.length?start+1:0,to:Math.min(filtered.length,start+SANCTUARY_PAGE_SIZE),
  favourites:favourites.size,owned:roster.filter(({d})=>d.owned).length};
}
