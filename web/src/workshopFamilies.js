/** Display families only. Unlocks always come from the canonical recipe quote. */
export const WORKSHOP_FAMILIES=['all','supplies','Common','Uncommon','Rare','Epic','Legendary','Ancient'];
export function workshopFamily(row){return row.recipe?.ancientId?'Ancient':row.gear?.rarity||'supplies';}
export function workshopFamilies(rows){
 return WORKSHOP_FAMILIES.filter(id=>id==='all'||rows.some(row=>workshopFamily(row)===id)).map(id=>{
  const members=id==='all'?rows:rows.filter(row=>workshopFamily(row)===id);
  return {id,label:id==='all'?'All recipes':id==='supplies'?'Camp supplies':id+' gear',count:members.length,unlocked:members.filter(row=>row.unlocked).length};
 });
}
