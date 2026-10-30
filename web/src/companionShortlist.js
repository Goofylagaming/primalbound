import {speciesForDino} from './game.js';
import {toggleBreedingFavorite} from './breeding.js';

/** The existing twelve Hatchery favourites are shared; no extra save fields or bonuses. */
export function companionFavourites(save){
 const owned=new Set((save.dinos||[]).filter(d=>d.owned).map(d=>d.id));
 return new Set((Array.isArray(save.hatchery?.favorites)?save.hatchery.favorites:[]).filter(id=>owned.has(id)).slice(0,12));
}
/** Selected mission crew remain visible through searches and shortlist filters. */
export function shortlistCandidates(save,{query='',favouritesOnly=false,selected=[]}={}){
 const favourites=companionFavourites(save),chosen=new Set(selected),term=String(query).trim().toLocaleLowerCase('en-AU');
 return (save.dinos||[]).filter(d=>d.owned).filter(d=>{
  if(chosen.has(d.id))return true;
  const s=speciesForDino(d);
  return (!favouritesOnly||favourites.has(d.id))&&[d.name,s?.name,s?.species].some(n=>String(n||'').toLocaleLowerCase('en-AU').includes(term));
 }).sort((a,b)=>Number(chosen.has(b.id))-Number(chosen.has(a.id))||Number(favourites.has(b.id))-Number(favourites.has(a.id)));
}
export function favouriteCompanionAction({id,readSave,setSave,showMessage=()=>{}}){
 const result=toggleBreedingFavorite(readSave(),id);if(!result.ok){showMessage(result.reason);return result;}
 // Apply the intended membership, rather than toggling twice if state already caught up.
 setSave(previous=>{
  if(!previous.dinos?.some(d=>d.owned&&d.id===id))return previous;
  if(!!previous.hatchery?.favorites?.includes(id)===result.favorite)return previous;
  const latest=toggleBreedingFavorite(previous,id);return latest.ok?latest.save:previous;
 });
 showMessage(result.favorite?'Added to companion favourites.':'Removed from companion favourites.');
 return result;
}
