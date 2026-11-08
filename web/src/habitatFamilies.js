export function habitatFamilies(residents){
 const byId=new Map(residents.map(dino=>[dino.id,dino]));
 const links=new Map();
 for(const dino of residents){
  for(const id of [dino.id,...(dino.parents??[])]){
   if(!links.has(id))links.set(id,new Set());
   links.get(id).add(dino.id);
  }
 }
 const seen=new Set();
 const families=[];
 for(const resident of residents){
  if(seen.has(resident.id))continue;
  const queue=[resident.id];
  seen.add(resident.id);
  for(const id of queue){
   const dino=byId.get(id);
   for(const lineageId of [id,...(dino.parents??[])]){
    for(const related of links.get(lineageId)){
     if(seen.has(related))continue;
     seen.add(related);
     queue.push(related);
    }
   }
  }
  const members=new Set(queue);
  families.push(residents.filter(dino=>members.has(dino.id)));
 }
 return families;
}
