import {gearDefinition,itemNumbers} from '../../src/equipmentCatalog.js';
import {equippedGearIds} from '../../src/gearSalvage.js';

export const AUDIT_INVENTORY_POLICIES=['keep-all','keep-best-three'];
/** Audit decisions only. The caller must use the real salvage transaction. */
export function auditSalvageSelection(save,policy='keep-best-three'){
 if(!AUDIT_INVENTORY_POLICIES.includes(policy))throw Error('Unknown audit inventory policy');
 const equipped=equippedGearIds(save.inventory),ordinary=[],groups=new Map();
 for(const [index,item] of save.inventory.items.entries()){
  const def=gearDefinition(item.baseId);
  if(equipped.has(item.uid)||item.locked===true||!def||def.ancientId)continue;
  if(!def.setId){ordinary.push(item);continue;}
  if(policy==='keep-all')continue;
  const key=def.setId+':'+def.slot,stats=itemNumbers(item);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push({item,index,score:stats.attack+stats.hp/5});
 }
 const extras=[];
 for(const items of groups.values()){
  items.sort((a,b)=>b.score-a.score||a.item.baseId.localeCompare(b.item.baseId)||b.item.level-a.item.level||a.item.obtainedAt-b.item.obtainedAt||a.index-b.index);
  extras.push(...items.slice(3).map(row=>row.item));
 }
 return [...ordinary,...extras];
}
