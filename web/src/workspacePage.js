// A UI-only page keeps selection tied to an individual or item identity.
export const WORKSPACE_PAGE_SIZE=24;
export function workspacePage(rows,{page=1,selectedId=null}={}){
 const pages=Math.max(1,Math.ceil(rows.length/WORKSPACE_PAGE_SIZE));
 const current=Math.max(1,Math.min(pages,Number.isFinite(page)?Math.floor(page):1));
 const offset=(current-1)*WORKSPACE_PAGE_SIZE,items=rows.slice(offset,offset+WORKSPACE_PAGE_SIZE);
 return {items,page:current,pages,total:rows.length,from:rows.length?offset+1:0,to:offset+items.length,selected:items.find(row=>row.id===selectedId)||items[0]||null};
}
