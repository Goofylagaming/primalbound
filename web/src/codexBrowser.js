/** Read-only window over the canonical filtered species rows. Individual records remain intact. */
export const CODEX_PAGE_SIZE=24;
export function codexBrowser(rows,{page=1,selectedId=null}={}){
 const pages=Math.max(1,Math.ceil(rows.length/CODEX_PAGE_SIZE));
 const current=Math.max(1,Math.min(pages,Number.isSafeInteger(page)?page:1));
 const start=(current-1)*CODEX_PAGE_SIZE,visible=rows.slice(start,start+CODEX_PAGE_SIZE);
 return {rows:visible,page:current,pages,total:rows.length,from:rows.length?start+1:0,to:start+visible.length,
  selected:visible.find(row=>row.species.id===selectedId)||visible[0]||null};
}
