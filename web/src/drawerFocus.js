/** Focus trap for the activity drawer. Loaded only while the drawer is open. */
export function bindDrawerFocus(panel,onClose,previous){
 const overflow=document.body.style.overflow;
 document.body.style.overflow='hidden';
 const buttons=()=>Array.from(panel.current?.querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')||[]).filter(node=>node.getClientRects().length);
 buttons()[0]?.focus();
 const handle=e=>{
  if(e.key==='Escape'){e.preventDefault();e.stopPropagation();onClose();}
  if(e.key==='Tab'){
   const items=buttons(),first=items[0],last=items.at(-1);
   if(!panel.current?.contains(document.activeElement)){e.preventDefault();first?.focus();}
   else if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
   else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
  }
 };
 const contain=e=>{if(!panel.current?.contains(e.target))buttons()[0]?.focus();};
 document.addEventListener('keydown',handle,true);document.addEventListener('focusin',contain);
 return ()=>{
  document.body.style.overflow=overflow;document.removeEventListener('keydown',handle,true);document.removeEventListener('focusin',contain);
  const target=previous?.isConnected&&previous!==document.body?previous:document.querySelector('[aria-label="Open navigation"]');target?.focus?.();
 };
}
