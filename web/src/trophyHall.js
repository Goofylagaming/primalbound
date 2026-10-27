import {trophyCatalog,TROPHY_CATEGORIES} from './trophyCatalog.js';
import {normalizeTrophyHall,trophyDisplayToken,TROPHY_DISPLAY_LIMIT} from './trophyHallState.js';
export const TROPHY_PAGE_SIZE=12;
export function trophyHallView(save,{category='all',status='all',search='',page=1}={}){
 const rows=trophyCatalog(save),owned=new Set(rows.filter(row=>row.earned).map(row=>row.id)),stored=normalizeTrophyHall(save.trophyHall),needle=String(search).trim().toLocaleLowerCase('en-AU');
 const filtered=rows.filter(row=>(category==='all'||row.category===category)&&(status==='all'||row.earned===(status==='earned'))&&(!needle||[row.title,row.requirement,...row.details].join(' ').toLocaleLowerCase('en-AU').includes(needle))).sort((a,b)=>Number(b.earned)-Number(a.earned));
 const pages=Math.max(1,Math.ceil(filtered.length/TROPHY_PAGE_SIZE)),selected=Math.max(1,Math.min(pages,Number.isSafeInteger(page)?page:1));
 return {total:rows.length,earned:owned.size,categories:TROPHY_CATEGORIES.map(c=>({...c,total:rows.filter(r=>r.category===c.id).length,earned:rows.filter(r=>r.category===c.id&&r.earned).length})),catalog:rows,display:stored.display.filter(id=>owned.has(id)).map(id=>rows.find(row=>row.id===id)),token:trophyDisplayToken(stored),rows:filtered.slice((selected-1)*TROPHY_PAGE_SIZE,selected*TROPHY_PAGE_SIZE),matching:filtered.length,page:selected,pages};
}
export function saveTrophyDisplay(save,ids,expected){
 if(!Array.isArray(ids)||ids.length>TROPHY_DISPLAY_LIMIT||new Set(ids).size!==ids.length)return {ok:false,reason:'Choose up to six different earned exhibits.'};
 if(expected!==trophyDisplayToken(save.trophyHall))return {ok:false,reason:'Your saved showcase changed. Review its current arrangement.'};
 const earned=new Set(trophyCatalog(save).filter(row=>row.earned).map(row=>row.id));
 if(ids.some(id=>!earned.has(id)))return {ok:false,reason:'Only earned, currently recorded exhibits can be displayed.'};
 return {ok:true,token:JSON.stringify(ids),save:{...save,trophyHall:{display:[...ids]}}};
}
export function trophyDisplayAction({ids,expected,readSave,setSave}){
 const result=saveTrophyDisplay(readSave(),ids,expected);if(!result.ok)return result;
 setSave(previous=>{const next=saveTrophyDisplay(previous,ids,expected);return next.ok?next.save:previous;});
 return {ok:true,token:result.token};
}
